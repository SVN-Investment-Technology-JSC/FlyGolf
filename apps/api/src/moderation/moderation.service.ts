import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { DbService } from '../database/db.service';
import type {
  AdminReportDto,
  BlockedUserDto,
  BlockUserInput,
  CreateReportInput,
  HandleReportInput,
  ReportStatus,
  ReportSummaryDto,
  ReportTargetType,
} from './dto/moderation.dto';

const MAX_REPORTS_PER_DAY = 5;
const REPORT_TARGET_TYPES: readonly ReportTargetType[] = ['user', 'flight'];
const REPORT_STATUSES: readonly ReportStatus[] = ['open', 'handled', 'dismissed'];

interface AdminReportRow {
  id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  status: ReportStatus;
  handled_at: Date | null;
  created_at: Date;
  reporter_id: string;
  reporter_name: string;
  reporter_avatar: string | null;
  handler_id: string | null;
  handler_name: string | null;
  handler_avatar: string | null;
}

function mapAdminReport(r: AdminReportRow): AdminReportDto {
  return {
    id: r.id,
    reporter: {
      id: r.reporter_id,
      displayName: r.reporter_name,
      avatarUrl: r.reporter_avatar,
    },
    targetType: r.target_type,
    targetId: r.target_id,
    reason: r.reason,
    status: r.status,
    handledBy: r.handler_id
      ? {
          id: r.handler_id,
          displayName: r.handler_name!,
          avatarUrl: r.handler_avatar,
        }
      : null,
    handledAt: toVnIso(r.handled_at),
    createdAt: toVnIso(r.created_at)!,
  };
}

@Injectable()
export class ModerationService {
  constructor(private readonly db: DbService) {}

  private async withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  // ------------------------------------------------------------ User blocks (BR-14)

  async listBlocks(
    userId: string,
    query: { page?: string; pageSize?: string },
  ): Promise<{ page: number; pageSize: number; total: number; items: BlockedUserDto[] }> {
    const { page, pageSize, offset } = parsePagination(query);

    const [countRes, rowsRes] = await Promise.all([
      this.db.pool.query<{ total: number }>(
        `SELECT count(*)::int AS total FROM blocks WHERE blocker_id = $1`,
        [userId],
      ),
      this.db.pool.query<{
        user_id: string;
        display_name: string;
        avatar_url: string | null;
        created_at: Date;
      }>(
        `SELECT u.id AS user_id, u.display_name, u.avatar_url, b.created_at
           FROM blocks b
           JOIN users u ON u.id = b.blocked_id
          WHERE b.blocker_id = $1
          ORDER BY b.created_at DESC
          LIMIT $2 OFFSET $3`,
        [userId, pageSize, offset],
      ),
    ]);

    return {
      page,
      pageSize,
      total: countRes.rows[0]?.total ?? 0,
      items: rowsRes.rows.map((r) => ({
        userId: r.user_id,
        displayName: r.display_name,
        avatarUrl: r.avatar_url,
        createdAt: toVnIso(r.created_at)!,
      })),
    };
  }

  async blockUser(userId: string, input: BlockUserInput): Promise<BlockedUserDto> {
    const targetId = typeof input?.userId === 'string' ? input.userId.trim() : '';
    if (!isUuid(targetId)) {
      throw ApiError.validation([
        { field: 'userId', code: 'INVALID_UUID', message: 'Mã người dùng không hợp lệ.' },
      ]);
    }
    if (targetId === userId) {
      throw ApiError.validation([
        { field: 'userId', code: 'SELF_BLOCK', message: 'Không thể tự chặn chính mình.' },
      ]);
    }

    return this.withTx(async (client) => {
      const targetRes = await client.query<{
        id: string;
        display_name: string;
        avatar_url: string | null;
        status: string;
        is_test: boolean;
      }>(
        `SELECT id, display_name, avatar_url, status, is_test
           FROM users
          WHERE id = $1`,
        [targetId],
      );
      const target = targetRes.rows[0];
      if (!target || target.status === 'deleted') {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy người dùng.');
      }

      const actorRes = await client.query<{ is_test: boolean }>(
        `SELECT is_test FROM users WHERE id = $1`,
        [userId],
      );
      const isTest = Boolean(actorRes.rows[0]?.is_test || target.is_test);

      const insRes = await client.query<{ created_at: Date }>(
        `INSERT INTO blocks (blocker_id, blocked_id)
         VALUES ($1, $2)
         ON CONFLICT (blocker_id, blocked_id) DO NOTHING
         RETURNING created_at`,
        [userId, targetId],
      );

      let createdAt: Date;
      if (insRes.rows[0]) {
        createdAt = insRes.rows[0].created_at;
        await client.query(
          `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
           VALUES ('user.blocked', 'user', $1, $2, 'golfer', $3::jsonb, $4)`,
          [targetId, userId, JSON.stringify({ blockedUserId: targetId }), isTest],
        );
      } else {
        const existing = await client.query<{ created_at: Date }>(
          `SELECT created_at FROM blocks WHERE blocker_id = $1 AND blocked_id = $2`,
          [userId, targetId],
        );
        createdAt = existing.rows[0].created_at;
      }

      return {
        userId: target.id,
        displayName: target.display_name,
        avatarUrl: target.avatar_url,
        createdAt: toVnIso(createdAt)!,
      };
    });
  }

  async unblockUser(userId: string, targetUserId: string): Promise<void> {
    if (!isUuid(targetUserId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy người dùng.');
    }
    await this.db.pool.query(
      `DELETE FROM blocks WHERE blocker_id = $1 AND blocked_id = $2`,
      [userId, targetUserId],
    );
  }

  // ------------------------------------------------------------ Reports (FR-51, NFR-03)

  async createReport(userId: string, input: CreateReportInput): Promise<ReportSummaryDto> {
    const fields: FieldError[] = [];
    const targetType = input?.targetType;
    const targetId = typeof input?.targetId === 'string' ? input.targetId.trim() : '';
    const reason = typeof input?.reason === 'string' ? input.reason.trim() : '';

    if (typeof targetType !== 'string' || !REPORT_TARGET_TYPES.includes(targetType as ReportTargetType)) {
      fields.push({
        field: 'targetType',
        code: 'INVALID_ENUM',
        message: 'Loại đối tượng báo cáo phải là user hoặc flight.',
      });
    }
    if (!isUuid(targetId)) {
      fields.push({
        field: 'targetId',
        code: 'INVALID_UUID',
        message: 'Mã đối tượng báo cáo không hợp lệ.',
      });
    }
    if (!reason || reason.length > 500) {
      fields.push({
        field: 'reason',
        code: 'INVALID_LENGTH',
        message: 'Lý do báo cáo bắt buộc nhập và tối đa 500 ký tự.',
      });
    }
    if (fields.length) throw ApiError.validation(fields);

    const validType = targetType as ReportTargetType;
    if (validType === 'user' && targetId === userId) {
      throw ApiError.validation([
        { field: 'targetId', code: 'SELF_REPORT', message: 'Không thể tự báo cáo chính mình.' },
      ]);
    }

    return this.withTx(async (client) => {
      let targetIsTest = false;
      if (validType === 'user') {
        const uRes = await client.query<{ status: string; is_test: boolean }>(
          `SELECT status, is_test FROM users WHERE id = $1`,
          [targetId],
        );
        if (!uRes.rows[0] || uRes.rows[0].status === 'deleted') {
          throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy người dùng.');
        }
        targetIsTest = uRes.rows[0].is_test;
      } else {
        const fRes = await client.query<{ is_test: boolean }>(
          `SELECT is_test FROM flights WHERE id = $1`,
          [targetId],
        );
        if (!fRes.rows[0]) {
          throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
        }
        targetIsTest = fRes.rows[0].is_test;
      }

      const actorRes = await client.query<{ is_test: boolean }>(
        `SELECT is_test FROM users WHERE id = $1`,
        [userId],
      );
      const isTest = Boolean(actorRes.rows[0]?.is_test || targetIsTest);

      // Daily report spam limit per user (NFR-03).
      const countRes = await client.query<{ cnt: number }>(
        `SELECT count(*)::int AS cnt
           FROM reports
          WHERE reporter_id = $1
            AND created_at > now() - interval '1 day'`,
        [userId],
      );
      if ((countRes.rows[0]?.cnt ?? 0) >= MAX_REPORTS_PER_DAY) {
        throw ApiError.rateLimited('Bạn đã gửi quá nhiều báo cáo trong ngày, vui lòng thử lại sau.');
      }

      const insRes = await client.query<{
        id: string;
        target_type: ReportTargetType;
        target_id: string;
        reason: string;
        status: ReportStatus;
        created_at: Date;
      }>(
        `INSERT INTO reports (reporter_id, target_type, target_id, reason)
         VALUES ($1, $2, $3, $4)
         RETURNING id, target_type, target_id, reason, status, created_at`,
        [userId, validType, targetId, reason],
      );
      const row = insRes.rows[0];

      await client.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('report.created', 'report', $1, $2, 'golfer', $3::jsonb, $4)`,
        [row.id, userId, JSON.stringify({ targetType: validType, targetId, reason }), isTest],
      );

      return {
        id: row.id,
        targetType: row.target_type,
        targetId: row.target_id,
        reason: row.reason,
        status: row.status,
        createdAt: toVnIso(row.created_at)!,
      };
    });
  }

  // ------------------------------------------------------------ Admin moderation queue

  async listAdminReports(query: {
    status?: string;
    targetType?: string;
    page?: string;
    pageSize?: string;
  }): Promise<{ page: number; pageSize: number; total: number; items: AdminReportDto[] }> {
    const { page, pageSize, offset } = parsePagination(query);
    const params: unknown[] = [];
    const where: string[] = [];

    if (query.status !== undefined && query.status !== '') {
      if (!REPORT_STATUSES.includes(query.status as ReportStatus)) {
        throw ApiError.validation([
          { field: 'status', code: 'INVALID_ENUM', message: 'Trạng thái lọc không hợp lệ.' },
        ]);
      }
      params.push(query.status);
      where.push(`r.status = $${params.length}`);
    }

    if (query.targetType !== undefined && query.targetType !== '') {
      if (!REPORT_TARGET_TYPES.includes(query.targetType as ReportTargetType)) {
        throw ApiError.validation([
          { field: 'targetType', code: 'INVALID_ENUM', message: 'Loại đối tượng lọc không hợp lệ.' },
        ]);
      }
      params.push(query.targetType);
      where.push(`r.target_type = $${params.length}`);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM reports r ${whereSql}`,
      params,
    );

    params.push(pageSize, offset);
    const rowsRes = await this.db.pool.query<AdminReportRow>(
      `SELECT r.id, r.target_type, r.target_id, r.reason, r.status, r.handled_at, r.created_at,
              rep.id AS reporter_id, rep.display_name AS reporter_name, rep.avatar_url AS reporter_avatar,
              h.id AS handler_id, h.display_name AS handler_name, h.avatar_url AS handler_avatar
         FROM reports r
         JOIN users rep ON rep.id = r.reporter_id
         LEFT JOIN users h ON h.id = r.handled_by
         ${whereSql}
        ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END ASC, r.created_at ASC
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return {
      page,
      pageSize,
      total: countRes.rows[0]?.total ?? 0,
      items: rowsRes.rows.map(mapAdminReport),
    };
  }

  async handleReport(
    adminUserId: string,
    reportId: string,
    input: HandleReportInput,
  ): Promise<AdminReportDto> {
    if (!isUuid(reportId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy báo cáo.');
    }

    const fields: FieldError[] = [];
    const status = input?.status;
    if (status !== 'handled' && status !== 'dismissed') {
      fields.push({
        field: 'status',
        code: 'INVALID_ENUM',
        message: 'Trạng thái xử lý phải là handled hoặc dismissed.',
      });
    }
    const blockUser = input?.blockUser === true;
    let note: string | null = null;
    if (input?.note !== undefined && input?.note !== null) {
      if (typeof input.note !== 'string' || input.note.trim().length > 500) {
        fields.push({
          field: 'note',
          code: 'INVALID_LENGTH',
          message: 'Ghi chú xử lý tối đa 500 ký tự.',
        });
      } else {
        note = input.note.trim() || null;
      }
    }
    if (fields.length) throw ApiError.validation(fields);

    const nextStatus = status as 'handled' | 'dismissed';

    await this.withTx(async (client) => {
      const rRes = await client.query<{
        id: string;
        target_type: ReportTargetType;
        target_id: string;
        status: ReportStatus;
      }>(
        `SELECT id, target_type, target_id, status
           FROM reports
          WHERE id = $1
          FOR UPDATE`,
        [reportId],
      );
      const report = rRes.rows[0];
      if (!report) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy báo cáo.');
      }
      if (report.status !== 'open') {
        throw new ApiError(409, 'INVALID_STATE', 'Báo cáo này đã được xử lý trước đó.', {
          currentStatus: report.status,
        });
      }

      await client.query(
        `UPDATE reports
            SET status = $2,
                handled_by = $3,
                handled_at = now()
          WHERE id = $1`,
        [reportId, nextStatus, adminUserId],
      );

      let blockedUserId: string | null = null;
      if (nextStatus === 'handled' && blockUser) {
        if (report.target_type === 'user') {
          blockedUserId = report.target_id;
        } else {
          const fRes = await client.query<{ host_id: string }>(
            `SELECT host_id FROM flights WHERE id = $1`,
            [report.target_id],
          );
          blockedUserId = fRes.rows[0]?.host_id ?? null;
        }

        if (blockedUserId) {
          await client.query(
            `UPDATE users
                SET status = 'blocked'
              WHERE id = $1 AND status = 'active'`,
            [blockedUserId],
          );
          await client.query(
            `UPDATE sessions
                SET revoked_at = now()
              WHERE user_id = $1 AND revoked_at IS NULL`,
            [blockedUserId],
          );
        }
      }

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note, before, after)
         VALUES ($1, $2, 'report', $3, $4, $5::jsonb, $6::jsonb)`,
        [
          adminUserId,
          `report.${nextStatus}`,
          reportId,
          note,
          JSON.stringify({ status: 'open' }),
          JSON.stringify({ status: nextStatus, blockedUserId }),
        ],
      );

      await client.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload)
         VALUES ($1, 'report', $2, $3, 'admin', $4::jsonb)`,
        [
          `report.${nextStatus}`,
          reportId,
          adminUserId,
          JSON.stringify({
            targetType: report.target_type,
            targetId: report.target_id,
            blockedUserId,
          }),
        ],
      );
    });

    const res = await this.db.pool.query<AdminReportRow>(
      `SELECT r.id, r.target_type, r.target_id, r.reason, r.status, r.handled_at, r.created_at,
              rep.id AS reporter_id, rep.display_name AS reporter_name, rep.avatar_url AS reporter_avatar,
              h.id AS handler_id, h.display_name AS handler_name, h.avatar_url AS handler_avatar
         FROM reports r
         JOIN users rep ON rep.id = r.reporter_id
         LEFT JOIN users h ON h.id = r.handled_by
        WHERE r.id = $1`,
      [reportId],
    );
    return mapAdminReport(res.rows[0]);
  }
}
