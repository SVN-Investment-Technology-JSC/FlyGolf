import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { DbService } from '../database/db.service';
import {
  AuditEntryDto,
  CreatePartnerClaimInput,
  PARTNER_VERIFICATION_STATUSES,
  PartnerClaimDetailDto,
  PartnerClaimDto,
  PartnerVerificationStatus,
  RejectPartnerClaimInput,
  VerifyPartnerClaimInput,
} from './dto/partner-claims.dto';

interface ClaimRow {
  id: string;
  status: PartnerVerificationStatus;
  position_at_course: string;
  message: string | null;
  verification_note: string | null;
  reject_reason: string | null;
  created_at: Date;
  decided_at: Date | null;
  applicant_id: string;
  applicant_display_name: string;
  applicant_phone: string;
  applicant_email: string | null;
  course_id: string;
  course_name: string;
  course_contact_phone: string | null;
  area_id: string;
  area_name: string;
  area_city: string;
  partner_count: string | number;
  decided_by_id: string | null;
  decided_by_display_name: string | null;
  decided_by_avatar_url: string | null;
}

interface AuditRow {
  at: Date;
  action: string;
  note: string | null;
  actor_id: string | null;
  actor_display_name: string | null;
  actor_avatar_url: string | null;
}

function mapClaim(r: ClaimRow): PartnerClaimDto {
  return {
    id: r.id,
    status: r.status,
    applicant: {
      id: r.applicant_id,
      displayName: r.applicant_display_name,
      phone: r.applicant_phone,
      email: r.applicant_email,
    },
    course: {
      id: r.course_id,
      name: r.course_name,
      area: {
        id: r.area_id,
        name: r.area_name,
        city: r.area_city,
      },
      contactPhone: r.course_contact_phone,
      partnerCount: Number(r.partner_count),
    },
    positionAtCourse: r.position_at_course,
    message: r.message,
    rejectReason: r.reject_reason,
    createdAt: toVnIso(r.created_at)!,
    decidedAt: toVnIso(r.decided_at),
    decidedBy: r.decided_by_id
      ? {
          id: r.decided_by_id,
          displayName: r.decided_by_display_name ?? '',
          avatarUrl: r.decided_by_avatar_url,
        }
      : null,
  };
}

function mapAudit(r: AuditRow): AuditEntryDto {
  return {
    at: toVnIso(r.at)!,
    actor: r.actor_id
      ? {
          id: r.actor_id,
          displayName: r.actor_display_name ?? '',
          avatarUrl: r.actor_avatar_url,
        }
      : null,
    action: r.action,
    note: r.note,
  };
}

const BASE_CLAIM_SELECT = `
  SELECT pc.id,
         pc.status,
         pc.position_at_course,
         pc.message,
         pc.verification_note,
         pc.reject_reason,
         pc.created_at,
         pc.decided_at,
         u.id AS applicant_id,
         u.display_name AS applicant_display_name,
         u.phone AS applicant_phone,
         u.email AS applicant_email,
         c.id AS course_id,
         c.name AS course_name,
         c.contact_phone AS course_contact_phone,
         a.id AS area_id,
         a.name AS area_name,
         a.city AS area_city,
         (
           SELECT count(*)::int
             FROM course_permissions cp
            WHERE cp.course_id = c.id AND cp.revoked_at IS NULL
         ) AS partner_count,
         d.id AS decided_by_id,
         d.display_name AS decided_by_display_name,
         d.avatar_url AS decided_by_avatar_url
    FROM partner_claims pc
    JOIN users u ON u.id = pc.applicant_id
    JOIN courses c ON c.id = pc.course_id
    JOIN areas a ON a.id = c.area_id
    LEFT JOIN users d ON d.id = pc.decided_by
`;

@Injectable()
export class PartnerClaimsService {
  constructor(private readonly db: DbService) {}

  private async withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  private async insertAuditLog(
    client: PoolClient,
    params: {
      actorId: string | null;
      action: string;
      targetType: string;
      targetId: string;
      note?: string | null;
      before?: unknown;
      after?: unknown;
    },
  ): Promise<void> {
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note, before, after)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)`,
      [
        params.actorId,
        params.action,
        params.targetType,
        params.targetId,
        params.note ?? null,
        params.before !== undefined ? JSON.stringify(params.before) : null,
        params.after !== undefined ? JSON.stringify(params.after) : null,
      ],
    );
  }

  private async loadClaimDetail(claimId: string, includeAdminActions: boolean): Promise<PartnerClaimDetailDto> {
    if (!isUuid(claimId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu nhận quyền sân.');
    }

    const { rows } = await this.db.pool.query<ClaimRow>(
      `${BASE_CLAIM_SELECT} WHERE pc.id = $1`,
      [claimId],
    );
    const row = rows[0];
    if (!row) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu nhận quyền sân.');
    }

    const { rows: auditRows } = await this.db.pool.query<AuditRow>(
      `SELECT al.at,
              al.action,
              al.note,
              u.id AS actor_id,
              u.display_name AS actor_display_name,
              u.avatar_url AS actor_avatar_url
         FROM audit_logs al
         LEFT JOIN users u ON u.id = al.actor_id
        WHERE al.target_type = 'partner_claim' AND al.target_id = $1
        ORDER BY al.at ASC,
                 CASE al.action
                   WHEN 'claim_submitted' THEN 0
                   WHEN 'claim_verified' THEN 1
                   WHEN 'claim_rejected' THEN 1
                   WHEN 'course_permission_granted' THEN 2
                   ELSE 3
                 END ASC,
                 al.id ASC`,
      [claimId],
    );

    return {
      ...mapClaim(row),
      verificationNote: row.verification_note,
      rejectReason: row.reject_reason,
      auditLog: auditRows.map(mapAudit),
      allowedActions: includeAdminActions && row.status === 'pending' ? ['verify', 'reject'] : [],
    };
  }

  // ------------------------------------------------------------ Partner claim submission & listing

  async createClaim(userId: string, input: CreatePartnerClaimInput): Promise<PartnerClaimDetailDto> {
    const fields: FieldError[] = [];
    const courseId = typeof input?.courseId === 'string' ? input.courseId.trim() : '';
    const positionAtCourse =
      typeof input?.positionAtCourse === 'string' ? input.positionAtCourse.trim() : '';
    let message: string | null = null;

    if (!isUuid(courseId)) {
      fields.push({ field: 'courseId', code: 'INVALID_UUID', message: 'Mã sân không hợp lệ.' });
    }
    if (!positionAtCourse || positionAtCourse.length > 120) {
      fields.push({
        field: 'positionAtCourse',
        code: 'INVALID_LENGTH',
        message: 'Vai trò tại sân bắt buộc nhập và tối đa 120 ký tự.',
      });
    }
    if (input?.message !== undefined && input?.message !== null) {
      if (typeof input.message !== 'string' || input.message.trim().length > 500) {
        fields.push({
          field: 'message',
          code: 'INVALID_LENGTH',
          message: 'Lời nhắn tối đa 500 ký tự.',
        });
      } else {
        message = input.message.trim() || null;
      }
    }
    if (fields.length) throw ApiError.validation(fields);

    const claimId = await this.withTx(async (client) => {
      const courseRes = await client.query<{ id: string }>(
        `SELECT id FROM courses WHERE id = $1`,
        [courseId],
      );
      if (!courseRes.rows[0]) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân golf.');
      }

      const permRes = await client.query<{ id: string }>(
        `SELECT id
           FROM course_permissions
          WHERE course_id = $1 AND user_id = $2 AND revoked_at IS NULL
          LIMIT 1`,
        [courseId, userId],
      );
      if (permRes.rows[0]) {
        throw new ApiError(409, 'INVALID_STATE', 'Bạn đã có quyền quản lý sân này rồi.');
      }

      let insertedId: string;
      try {
        const insRes = await client.query<{ id: string }>(
          `INSERT INTO partner_claims (applicant_id, course_id, position_at_course, message, status)
           VALUES ($1, $2, $3, $4, 'pending')
           RETURNING id`,
          [userId, courseId, positionAtCourse, message],
        );
        insertedId = insRes.rows[0].id;
      } catch (err: unknown) {
        if ((err as { code?: string })?.code === '23505') {
          throw new ApiError(
            409,
            'ALREADY_REQUESTED',
            'Bạn đã có yêu cầu nhận quyền sân này đang chờ xác minh.',
          );
        }
        throw err;
      }

      await this.insertAuditLog(client, {
        actorId: userId,
        action: 'claim_submitted',
        targetType: 'partner_claim',
        targetId: insertedId,
        note: positionAtCourse,
        after: { status: 'pending', courseId, positionAtCourse, message },
      });

      return insertedId;
    });

    return this.loadClaimDetail(claimId, false);
  }

  async listMyClaims(
    userId: string,
    query: { page?: string; pageSize?: string },
  ): Promise<{ page: number; pageSize: number; total: number; items: PartnerClaimDto[] }> {
    const { page, pageSize, offset } = parsePagination(query);

    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM partner_claims WHERE applicant_id = $1`,
      [userId],
    );
    const total = countRes.rows[0]?.total ?? 0;

    const { rows } = await this.db.pool.query<ClaimRow>(
      `${BASE_CLAIM_SELECT}
       WHERE pc.applicant_id = $1
       ORDER BY pc.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, pageSize, offset],
    );

    return { page, pageSize, total, items: rows.map(mapClaim) };
  }

  // ------------------------------------------------------------ Admin listing, verification & rejection

  async listAdminClaims(query: {
    status?: string;
    q?: string;
    page?: string;
    pageSize?: string;
  }): Promise<{ page: number; pageSize: number; total: number; items: PartnerClaimDto[] }> {
    const { page, pageSize, offset } = parsePagination(query);
    const params: unknown[] = [];
    const where: string[] = [];

    if (query.status !== undefined && query.status !== '') {
      if (!PARTNER_VERIFICATION_STATUSES.includes(query.status as PartnerVerificationStatus)) {
        throw ApiError.validation([
          { field: 'status', code: 'INVALID_ENUM', message: 'Trạng thái lọc không hợp lệ.' },
        ]);
      }
      params.push(query.status);
      where.push(`pc.status = $${params.length}`);
    }

    const q = typeof query.q === 'string' ? query.q.trim() : '';
    if (q) {
      if (q.length > 100) {
        throw ApiError.validation([
          { field: 'q', code: 'INVALID_LENGTH', message: 'Từ khóa tìm kiếm tối đa 100 ký tự.' },
        ]);
      }
      params.push(`%${q}%`);
      const p = `$${params.length}`;
      where.push(`(u.display_name ILIKE ${p} OR u.phone ILIKE ${p} OR c.name ILIKE ${p})`);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total
         FROM partner_claims pc
         JOIN users u ON u.id = pc.applicant_id
         JOIN courses c ON c.id = pc.course_id
       ${whereSql}`,
      params,
    );
    const total = countRes.rows[0]?.total ?? 0;

    params.push(pageSize, offset);
    const { rows } = await this.db.pool.query<ClaimRow>(
      `${BASE_CLAIM_SELECT}
       ${whereSql}
       ORDER BY CASE WHEN pc.status = 'pending' THEN 0 ELSE 1 END, pc.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return { page, pageSize, total, items: rows.map(mapClaim) };
  }

  async getAdminClaim(claimId: string): Promise<PartnerClaimDetailDto> {
    return this.loadClaimDetail(claimId, true);
  }

  async verifyClaim(
    adminUserId: string,
    claimId: string,
    input: VerifyPartnerClaimInput,
  ): Promise<PartnerClaimDetailDto> {
    if (!isUuid(claimId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu nhận quyền sân.');
    }

    let verificationNote: string | null = null;
    if (input?.verificationNote !== undefined && input?.verificationNote !== null) {
      if (typeof input.verificationNote !== 'string' || input.verificationNote.trim().length > 500) {
        throw ApiError.validation([
          {
            field: 'verificationNote',
            code: 'INVALID_LENGTH',
            message: 'Ghi chú xác minh tối đa 500 ký tự.',
          },
        ]);
      }
      verificationNote = input.verificationNote.trim() || null;
    }

    await this.withTx(async (client) => {
      const claimRes = await client.query<{
        id: string;
        applicant_id: string;
        course_id: string;
        status: PartnerVerificationStatus;
      }>(
        `SELECT id, applicant_id, course_id, status
           FROM partner_claims
          WHERE id = $1
          FOR UPDATE`,
        [claimId],
      );
      const claim = claimRes.rows[0];
      if (!claim) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu nhận quyền sân.');
      }
      if (claim.status !== 'pending') {
        throw new ApiError(409, 'INVALID_STATE', 'Yêu cầu nhận quyền này đã được xử lý trước đó.');
      }

      await client.query(
        `UPDATE partner_claims
            SET status = 'verified',
                verification_note = $2,
                decided_by = $3,
                decided_at = now()
          WHERE id = $1`,
        [claimId, verificationNote, adminUserId],
      );

      const existingPerm = await client.query<{ id: string }>(
        `SELECT id
           FROM course_permissions
          WHERE course_id = $1 AND user_id = $2 AND revoked_at IS NULL
          LIMIT 1`,
        [claim.course_id, claim.applicant_id],
      );

      let permissionId = existingPerm.rows[0]?.id;
      if (!permissionId) {
        const permIns = await client.query<{ id: string }>(
          `INSERT INTO course_permissions (course_id, user_id, role, claim_id, granted_by)
           VALUES ($1, $2, 'owner', $3, $4)
           RETURNING id`,
          [claim.course_id, claim.applicant_id, claimId, adminUserId],
        );
        permissionId = permIns.rows[0].id;
      }

      await client.query(
        `UPDATE users
            SET roles = array_append(roles, 'partner')
          WHERE id = $1 AND NOT ('partner' = ANY(roles))`,
        [claim.applicant_id],
      );

      await this.insertAuditLog(client, {
        actorId: adminUserId,
        action: 'claim_verified',
        targetType: 'partner_claim',
        targetId: claimId,
        note: verificationNote,
        before: { status: 'pending' },
        after: { status: 'verified', verificationNote },
      });

      await this.insertAuditLog(client, {
        actorId: adminUserId,
        action: 'course_permission_granted',
        targetType: 'partner_claim',
        targetId: claimId,
        note: 'owner',
        after: {
          permissionId,
          courseId: claim.course_id,
          userId: claim.applicant_id,
          role: 'owner',
        },
      });
    });

    return this.loadClaimDetail(claimId, true);
  }

  async rejectClaim(
    adminUserId: string,
    claimId: string,
    input: RejectPartnerClaimInput,
  ): Promise<PartnerClaimDetailDto> {
    if (!isUuid(claimId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu nhận quyền sân.');
    }

    const reason = typeof input?.reason === 'string' ? input.reason.trim() : '';
    if (!reason || reason.length > 300) {
      throw ApiError.validation([
        {
          field: 'reason',
          code: 'INVALID_LENGTH',
          message: 'Lý do từ chối bắt buộc nhập và tối đa 300 ký tự.',
        },
      ]);
    }

    await this.withTx(async (client) => {
      const claimRes = await client.query<{
        id: string;
        status: PartnerVerificationStatus;
      }>(
        `SELECT id, status
           FROM partner_claims
          WHERE id = $1
          FOR UPDATE`,
        [claimId],
      );
      const claim = claimRes.rows[0];
      if (!claim) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu nhận quyền sân.');
      }
      if (claim.status !== 'pending') {
        throw new ApiError(409, 'INVALID_STATE', 'Yêu cầu nhận quyền này đã được xử lý trước đó.');
      }

      await client.query(
        `UPDATE partner_claims
            SET status = 'rejected',
                reject_reason = $2,
                decided_by = $3,
                decided_at = now()
          WHERE id = $1`,
        [claimId, reason, adminUserId],
      );

      await this.insertAuditLog(client, {
        actorId: adminUserId,
        action: 'claim_rejected',
        targetType: 'partner_claim',
        targetId: claimId,
        note: reason,
        before: { status: 'pending' },
        after: { status: 'rejected', rejectReason: reason },
      });
    });

    return this.loadClaimDetail(claimId, true);
  }
}
