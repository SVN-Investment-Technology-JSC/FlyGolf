import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { DbService } from '../database/db.service';
import type { Audience } from '../courses/dto/courses.dto';
import type { CourseRequestStatus, FlightDetailDto, FlightStatus } from '../flights/dto/flights.dto';
import { FlightsService } from '../flights/flights.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  AdminExternalConfirmInput,
  COURSE_REQUEST_STATUSES,
  PartnerCourseRequestDto,
  ProposeCourseTimeInput,
  RejectCourseRequestInput,
  RevokeCourseRequestInput,
  SendCourseRequestInput,
} from './dto/course-requests.dto';

interface PartnerRequestRow {
  id: string;
  status: CourseRequestStatus;
  requested_tee_time: Date;
  proposed_tee_time: Date | null;
  player_count: number;
  note: string | null;
  partner_note: string | null;
  reject_reason: string | null;
  confirmed_via: 'partner' | 'admin_external' | null;
  created_at: Date;
  responded_at: Date | null;
  course_id: string;
  course_name: string;
  area_id: string;
  area_name: string;
  area_city: string;
  flight_id: string;
  flight_audience: Audience;
  flight_capacity: number;
  flight_min_players: number;
  flight_accepted_count: string | number;
  flight_status: FlightStatus;
  host_id: string;
  host_display_name: string;
  host_avatar_url: string | null;
  host_phone: string | null;
  host_phone_consent_at: Date | null;
  responded_by_id: string | null;
  responded_by_display_name: string | null;
  responded_by_avatar_url: string | null;
}

function mapPartnerRequest(r: PartnerRequestRow): PartnerCourseRequestDto {
  return {
    id: r.id,
    status: r.status,
    course: {
      id: r.course_id,
      name: r.course_name,
      area: {
        id: r.area_id,
        name: r.area_name,
        city: r.area_city,
      },
    },
    flight: {
      id: r.flight_id,
      audience: r.flight_audience,
      capacity: r.flight_capacity,
      minPlayers: r.flight_min_players,
      acceptedCount: Number(r.flight_accepted_count),
      status: r.flight_status,
    },
    host: {
      id: r.host_id,
      displayName: r.host_display_name,
      avatarUrl: r.host_avatar_url,
      phone: r.host_phone_consent_at ? r.host_phone : null,
    },
    requestedTeeTime: toVnIso(r.requested_tee_time)!,
    proposedTeeTime: toVnIso(r.proposed_tee_time),
    playerCount: r.player_count,
    note: r.note,
    partnerNote: r.partner_note,
    rejectReason: r.reject_reason,
    confirmedVia: r.confirmed_via,
    createdAt: toVnIso(r.created_at)!,
    respondedAt: toVnIso(r.responded_at),
    respondedBy: r.responded_by_id
      ? {
          id: r.responded_by_id,
          displayName: r.responded_by_display_name ?? '',
          avatarUrl: r.responded_by_avatar_url,
        }
      : null,
  };
}

const BASE_REQUEST_SELECT = `
  SELECT cr.id,
         cr.status,
         cr.requested_tee_time,
         cr.proposed_tee_time,
         cr.player_count,
         cr.note,
         cr.partner_note,
         cr.reject_reason,
         cr.confirmed_via,
         cr.created_at,
         cr.responded_at,
         cr.host_phone_consent_at,
         c.id AS course_id,
         c.name AS course_name,
         a.id AS area_id,
         a.name AS area_name,
         a.city AS area_city,
         f.id AS flight_id,
         f.audience AS flight_audience,
         f.capacity AS flight_capacity,
         f.min_players AS flight_min_players,
         (
           SELECT count(*)::int
             FROM flight_members fm
            WHERE fm.flight_id = f.id AND fm.status IN ('accepted', 'attended', 'no_show')
         ) AS flight_accepted_count,
         f.status AS flight_status,
         h.id AS host_id,
         h.display_name AS host_display_name,
         h.avatar_url AS host_avatar_url,
         h.phone AS host_phone,
         rb.id AS responded_by_id,
         rb.display_name AS responded_by_display_name,
         rb.avatar_url AS responded_by_avatar_url
    FROM course_requests cr
    JOIN courses c ON c.id = cr.course_id
    JOIN areas a ON a.id = c.area_id
    JOIN flights f ON f.id = cr.flight_id
    JOIN users h ON h.id = f.host_id
    LEFT JOIN users rb ON rb.id = cr.responded_by
`;

@Injectable()
export class CourseRequestsService {
  constructor(
    private readonly db: DbService,
    private readonly flights: FlightsService,
    private readonly notifications: NotificationsService,
  ) {}

  private async getFlightRecipientIds(flightId: string, includeHost = true): Promise<string[]> {
    const { rows } = await this.db.pool.query<{ user_id: string | null }>(
      `SELECT user_id
         FROM flight_members
        WHERE flight_id = $1
          AND status = 'accepted'
          AND ($2::boolean OR is_host = false)
          AND user_id IS NOT NULL`,
      [flightId, includeHost],
    );
    return rows.map((r) => r.user_id).filter((id): id is string => Boolean(id));
  }

  private async getCoursePartnerUserIds(courseId: string): Promise<string[]> {
    const { rows } = await this.db.pool.query<{ user_id: string }>(
      `SELECT DISTINCT user_id
         FROM course_permissions
        WHERE course_id = $1 AND revoked_at IS NULL`,
      [courseId],
    );
    return rows.map((r) => r.user_id);
  }

  private async getFlightMeta(flightId: string): Promise<{ courseName: string; teeTime: string }> {
    const { rows } = await this.db.pool.query<{ course_name: string; tee_time: Date }>(
      `SELECT c.name AS course_name, f.tee_time
         FROM flights f
         JOIN courses c ON c.id = f.course_id
        WHERE f.id = $1`,
      [flightId],
    );
    return {
      courseName: rows[0]?.course_name ?? '',
      teeTime: rows[0]?.tee_time ? rows[0].tee_time.toISOString() : '',
    };
  }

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
      actorId: string;
      action: string;
      targetId: string;
      note?: string | null;
      before?: unknown;
      after?: unknown;
    },
  ): Promise<void> {
    await client.query(
      `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note, before, after)
       VALUES ($1, $2, 'course_request', $3, $4, $5::jsonb, $6::jsonb)`,
      [
        params.actorId,
        params.action,
        params.targetId,
        params.note ?? null,
        params.before !== undefined ? JSON.stringify(params.before) : null,
        params.after !== undefined ? JSON.stringify(params.after) : null,
      ],
    );
  }

  private async getOccupiedCount(client: PoolClient, flightId: string, companionsCount: number): Promise<number> {
    const { rows } = await client.query<{ cnt: number }>(
      `SELECT count(*)::int AS cnt
         FROM flight_members
        WHERE flight_id = $1 AND status IN ('accepted', 'attended', 'no_show')`,
      [flightId],
    );
    return (rows[0]?.cnt ?? 0) + companionsCount;
  }

  private async getPartnerRequestById(requestId: string): Promise<PartnerCourseRequestDto> {
    const { rows } = await this.db.pool.query<PartnerRequestRow>(
      `${BASE_REQUEST_SELECT} WHERE cr.id = $1`,
      [requestId],
    );
    if (!rows[0]) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu sân.');
    }
    return mapPartnerRequest(rows[0]);
  }

  private async lockPartnerRequest(
    client: PoolClient,
    userId: string,
    requestId: string,
    expectedStatus: CourseRequestStatus,
  ): Promise<{ id: string; flight_id: string; course_id: string; status: CourseRequestStatus }> {
    if (!isUuid(requestId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu sân.');
    }
    const { rows } = await client.query<{
      id: string;
      flight_id: string;
      course_id: string;
      status: CourseRequestStatus;
    }>(
      `SELECT id, flight_id, course_id, status
         FROM course_requests
        WHERE id = $1
        FOR UPDATE`,
      [requestId],
    );
    const cr = rows[0];
    if (!cr) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu sân.');
    }
    const perm = await client.query<{ id: string }>(
      `SELECT id
         FROM course_permissions
        WHERE course_id = $1 AND user_id = $2 AND revoked_at IS NULL
        LIMIT 1`,
      [cr.course_id, userId],
    );
    if (!perm.rows[0]) {
      throw ApiError.forbidden('Bạn không có quyền quản lý sân này.');
    }
    if (cr.status !== expectedStatus) {
      throw new ApiError(409, 'INVALID_STATE', 'Trạng thái yêu cầu sân hiện tại không cho phép thao tác này.');
    }
    return cr;
  }

  private async insertEvent(
    client: PoolClient,
    params: {
      type: string;
      entityType: 'course_request' | 'flight';
      entityId: string;
      actorId: string;
      actorRole: string;
      payload: Record<string, unknown>;
      flightId: string;
    },
  ): Promise<void> {
    const fRes = await client.query<{ is_test: boolean }>(
      `SELECT is_test FROM flights WHERE id = $1`,
      [params.flightId],
    );
    const isTest = fRes.rows[0]?.is_test ?? false;
    await client.query(
      `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
      [
        params.type,
        params.entityType,
        params.entityId,
        params.actorId,
        params.actorRole,
        JSON.stringify(params.payload),
        isTest,
      ],
    );
  }

  private async assertFlightConfirmable(client: PoolClient, flightId: string): Promise<void> {
    const fRes = await client.query<{ status: FlightStatus; tee_time: Date }>(
      `SELECT status, tee_time FROM flights WHERE id = $1 FOR UPDATE`,
      [flightId],
    );
    const f = fRes.rows[0];
    if (!f) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
    }
    if (f.status === 'completed' || f.status === 'cancelled' || f.tee_time.getTime() <= Date.now()) {
      throw new ApiError(
        409,
        'INVALID_STATE',
        'Flight đã hoàn thành, đã hủy hoặc đã qua giờ chơi, không thể xác nhận yêu cầu sân.',
        { currentStatus: f.status },
      );
    }
  }

  private async confirmFlightIfReady(
    client: PoolClient,
    flightId: string,
    actorId: string,
    actorRole: string,
    requestId: string,
  ): Promise<FlightStatus> {
    const fRes = await client.query<{
      id: string;
      status: FlightStatus;
      min_players: number;
      companions_count: number;
      schedule_version: number;
      is_test: boolean;
    }>(
      `SELECT id, status, min_players, companions_count, schedule_version, is_test
         FROM flights
        WHERE id = $1
        FOR UPDATE`,
      [flightId],
    );
    const f = fRes.rows[0];
    const occupied = await this.getOccupiedCount(client, flightId, f.companions_count);
    let nextStatus = f.status;
    if ((f.status === 'recruiting' || f.status === 'ready') && occupied >= f.min_players) {
      nextStatus = 'confirmed';
      await client.query(`UPDATE flights SET status = 'confirmed' WHERE id = $1`, [flightId]);
      await client.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.confirmed', 'flight', $1, $2, $3, $4::jsonb, $5)`,
        [
          flightId,
          actorId,
          actorRole,
          JSON.stringify({
            flightId,
            requestId,
            scheduleVersion: f.schedule_version,
            confirmedMemberCount: occupied,
            minPlayers: f.min_players,
          }),
          f.is_test,
        ],
      );
    }
    return nextStatus;
  }

  // ------------------------------------------------------------ Host endpoints

  async sendCourseRequest(
    flightId: string,
    userId: string,
    input: SendCourseRequestInput,
  ): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
    }
    const fields: FieldError[] = [];
    if (input?.hostPhoneConsent !== true) {
      fields.push({
        field: 'hostPhoneConsent',
        code: 'REQUIRED',
        message: 'Host phải đồng ý chia sẻ số điện thoại cho sân để gửi yêu cầu.',
      });
    }
    let note: string | null = null;
    if (input?.note !== undefined && input?.note !== null) {
      if (typeof input.note !== 'string' || input.note.trim().length > 300) {
        fields.push({
          field: 'note',
          code: 'INVALID_LENGTH',
          message: 'Ghi chú cho sân tối đa 300 ký tự.',
        });
      } else {
        note = input.note.trim() || null;
      }
    }
    let slots: string[] | null = null;
    if (input?.slots !== undefined && input?.slots !== null) {
      if (!Array.isArray(input.slots) || input.slots.length < 1 || input.slots.length > 6) {
        fields.push({
          field: 'slots',
          code: 'INVALID_LENGTH',
          message: 'Danh sách khung giờ (slots) phải từ 1 đến 6 giờ.',
        });
      } else {
        const parsed: string[] = [];
        for (const item of input.slots) {
          const d = typeof item === 'string' ? new Date(item.trim()) : null;
          if (!d || Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) {
            fields.push({
              field: 'slots',
              code: 'INVALID_DATETIME',
              message: 'Mỗi khung giờ trong slots phải là thời điểm hợp lệ trong tương lai.',
            });
            break;
          }
          parsed.push(d.toISOString());
        }
        if (parsed.length === input.slots.length) slots = parsed;
      }
    }
    if (fields.length) throw ApiError.validation(fields);

    let sentInfo: { requestId: string; courseId: string; courseName: string; teeTime: string; playerCount: number } | null = null;
    await this.withTx(async (client) => {
      const fRes = await client.query<{
        id: string;
        host_id: string;
        course_id: string;
        course_name: string;
        status: FlightStatus;
        tee_time: Date;
        schedule_version: number;
        companions_count: number;
        operating_status: string;
      }>(
        `SELECT f.id, f.host_id, f.course_id, c.name AS course_name, f.status, f.tee_time, f.schedule_version, f.companions_count,
                c.operating_status
           FROM flights f
           JOIN courses c ON c.id = f.course_id
          WHERE f.id = $1
          FOR UPDATE OF f`,
        [flightId],
      );
      const f = fRes.rows[0];
      if (!f) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      }
      if (f.host_id !== userId) {
        throw ApiError.forbidden('Chỉ Host của Flight mới được gửi yêu cầu sân.');
      }
      if (f.status !== 'recruiting' && f.status !== 'ready') {
        throw new ApiError(409, 'INVALID_STATE', 'Chỉ có thể gửi yêu cầu sân khi Flight đang tuyển hoặc sẵn sàng.');
      }
      if (f.operating_status === 'closed') {
        throw new ApiError(409, 'COURSE_UNAVAILABLE', 'Sân đang tạm đóng, không thể gửi yêu cầu.');
      }

      const playerCount = await this.getOccupiedCount(client, flightId, f.companions_count);
      let reqId: string;
      try {
        const ins = await client.query<{ id: string }>(
          `INSERT INTO course_requests (
             flight_id, course_id, schedule_version, requested_tee_time, player_count,
             note, slots, status, host_phone_consent_at, reply_due_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 'pending', now(), now() + interval '24 hours')
           RETURNING id`,
          [flightId, f.course_id, f.schedule_version, f.tee_time, playerCount, note, slots ? JSON.stringify(slots) : null],
        );
        reqId = ins.rows[0].id;
      } catch (err: unknown) {
        if ((err as { code?: string })?.code === '23505') {
          throw new ApiError(409, 'INVALID_STATE', 'Flight đã có yêu cầu sân đang hoạt động.');
        }
        throw err;
      }

      await this.insertEvent(client, {
        type: 'course_request.sent',
        entityType: 'course_request',
        entityId: reqId,
        actorId: userId,
        actorRole: 'golfer',
        payload: { flightId, courseId: f.course_id, playerCount },
        flightId,
      });
      sentInfo = {
        requestId: reqId,
        courseId: f.course_id,
        courseName: f.course_name,
        teeTime: f.tee_time.toISOString(),
        playerCount,
      };
    });

    if (sentInfo) {
      const info = sentInfo as {
        requestId: string;
        courseId: string;
        courseName: string;
        teeTime: string;
        playerCount: number;
      };
      const partnerIds = await this.getCoursePartnerUserIds(info.courseId);
      if (partnerIds.length) {
        await this.notifications.dispatchMany(partnerIds, {
          type: 'course_request_new',
          payload: info,
          channels: ['in_app', 'email'],
          dedupeKeyPrefix: `cr_new:${info.requestId}`,
        });
      }
    }

    return this.flights.getFlight(flightId, userId);
  }

  async acceptProposal(flightId: string, userId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
    }

    let acceptedProposalInfo: { requestId: string; flightStatus: FlightStatus; proposedTeeTime: string } | null = null;
    await this.withTx(async (client) => {
      const fRes = await client.query<{
        id: string;
        host_id: string;
        course_id: string;
        status: FlightStatus;
        min_players: number;
        companions_count: number;
        schedule_version: number;
      }>(
        `SELECT id, host_id, course_id, status, min_players, companions_count, schedule_version
           FROM flights
          WHERE id = $1
          FOR UPDATE`,
        [flightId],
      );
      const f = fRes.rows[0];
      if (!f) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      }
      if (f.host_id !== userId) {
        throw ApiError.forbidden('Chỉ Host của Flight mới được xác nhận giờ sân đề xuất.');
      }
      if (f.status !== 'recruiting' && f.status !== 'ready') {
        throw new ApiError(409, 'INVALID_STATE', 'Trạng thái Flight không hợp lệ để nhận giờ đề xuất.');
      }

      const crRes = await client.query<{ id: string; proposed_tee_time: Date }>(
        `SELECT id, proposed_tee_time
           FROM course_requests
          WHERE flight_id = $1 AND status = 'change_requested'
          FOR UPDATE`,
        [flightId],
      );
      const cr = crRes.rows[0];
      if (!cr) {
        throw new ApiError(409, 'INVALID_STATE', 'Không có đề xuất đổi giờ nào từ sân đang chờ phản hồi.');
      }

      const occupied = await this.getOccupiedCount(client, flightId, f.companions_count);
      const nextFlightStatus: FlightStatus = occupied >= f.min_players ? 'confirmed' : f.status;
      const nextScheduleVersion = f.schedule_version + 1;

      await client.query(
        `UPDATE flights
            SET tee_time = $2,
                status = $3,
                schedule_version = $4,
                row_version = row_version + 1
          WHERE id = $1`,
        [flightId, cr.proposed_tee_time, nextFlightStatus, nextScheduleVersion],
      );

      await client.query(
        `UPDATE course_requests
            SET status = 'confirmed',
                confirmed_via = 'partner',
                schedule_version = $2
          WHERE id = $1`,
        [cr.id, nextScheduleVersion],
      );

      await this.insertAuditLog(client, {
        actorId: userId,
        action: 'course_request_proposal_accepted',
        targetId: cr.id,
        before: { status: 'change_requested' },
        after: { status: 'confirmed', teeTime: cr.proposed_tee_time, flightStatus: nextFlightStatus },
      });

      await this.insertEvent(client, {
        type: 'course_request.proposal_accepted',
        entityType: 'course_request',
        entityId: cr.id,
        actorId: userId,
        actorRole: 'golfer',
        payload: { flightId, courseId: f.course_id, flightStatus: nextFlightStatus },
        flightId,
      });
      acceptedProposalInfo = {
        requestId: cr.id,
        flightStatus: nextFlightStatus,
        proposedTeeTime: cr.proposed_tee_time.toISOString(),
      };
    });

    if (acceptedProposalInfo) {
      const info = acceptedProposalInfo as { requestId: string; flightStatus: FlightStatus; proposedTeeTime: string };
      const [memberIds, meta] = await Promise.all([
        this.getFlightRecipientIds(flightId, false),
        this.getFlightMeta(flightId),
      ]);
      if (memberIds.length) {
        await this.notifications.dispatchMany(memberIds, {
          type: 'course_request_proposal_accepted',
          payload: { flightId, courseName: meta.courseName, teeTime: meta.teeTime, ...info },
          channels: ['in_app', 'push', 'email'],
          dedupeKeyPrefix: `cr_proposal_accepted:${info.requestId}`,
        });
      }
    }

    return this.flights.getFlight(flightId, userId);
  }

  async declineProposal(flightId: string, userId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
    }

    await this.withTx(async (client) => {
      const fRes = await client.query<{ id: string; host_id: string }>(
        `SELECT id, host_id FROM flights WHERE id = $1 FOR UPDATE`,
        [flightId],
      );
      const f = fRes.rows[0];
      if (!f) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      }
      if (f.host_id !== userId) {
        throw ApiError.forbidden('Chỉ Host của Flight mới được từ chối giờ sân đề xuất.');
      }

      const crRes = await client.query<{ id: string }>(
        `UPDATE course_requests
            SET status = 'cancelled'
          WHERE flight_id = $1 AND status = 'change_requested'
          RETURNING id`,
        [flightId],
      );
      const cr = crRes.rows[0];
      if (!cr) {
        throw new ApiError(409, 'INVALID_STATE', 'Không có đề xuất đổi giờ nào từ sân đang chờ phản hồi.');
      }

      await this.insertAuditLog(client, {
        actorId: userId,
        action: 'course_request_proposal_declined',
        targetId: cr.id,
        before: { status: 'change_requested' },
        after: { status: 'cancelled' },
      });
    });

    return this.flights.getFlight(flightId, userId);
  }

  // ------------------------------------------------------------ Partner endpoints

  async listPartnerRequests(
    userId: string,
    query: { courseId?: string; status?: string; page?: string; pageSize?: string },
  ): Promise<{ page: number; pageSize: number; total: number; items: PartnerCourseRequestDto[] }> {
    const { page, pageSize, offset } = parsePagination(query);
    const params: unknown[] = [userId];
    const where: string[] = [
      `EXISTS (
         SELECT 1 FROM course_permissions cp
          WHERE cp.course_id = cr.course_id AND cp.user_id = $1 AND cp.revoked_at IS NULL
       )`,
    ];

    if (query.courseId !== undefined && query.courseId !== '') {
      if (!isUuid(query.courseId)) {
        throw ApiError.validation([
          { field: 'courseId', code: 'INVALID_UUID', message: 'Mã sân không hợp lệ.' },
        ]);
      }
      const perm = await this.db.pool.query<{ id: string }>(
        `SELECT id FROM course_permissions WHERE course_id = $1 AND user_id = $2 AND revoked_at IS NULL LIMIT 1`,
        [query.courseId, userId],
      );
      if (!perm.rows[0]) {
        throw ApiError.forbidden('Bạn không có quyền xem yêu cầu của sân này.');
      }
      params.push(query.courseId);
      where.push(`cr.course_id = $${params.length}`);
    }

    if (query.status !== undefined && query.status !== '') {
      const statuses = query.status
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!statuses.length || statuses.some((s) => !COURSE_REQUEST_STATUSES.includes(s as CourseRequestStatus))) {
        throw ApiError.validation([
          { field: 'status', code: 'INVALID_ENUM', message: 'Trạng thái lọc không hợp lệ.' },
        ]);
      }
      params.push(statuses);
      where.push(`cr.status = ANY($${params.length})`);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM course_requests cr ${whereSql}`,
      params,
    );
    const total = countRes.rows[0]?.total ?? 0;

    params.push(pageSize, offset);
    const { rows } = await this.db.pool.query<PartnerRequestRow>(
      `${BASE_REQUEST_SELECT}
       ${whereSql}
       ORDER BY CASE WHEN cr.status = 'pending' THEN 0 ELSE 1 END ASC,
                CASE WHEN cr.status = 'pending' THEN cr.created_at END ASC,
                cr.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return { page, pageSize, total, items: rows.map(mapPartnerRequest) };
  }

  async confirmRequest(userId: string, requestId: string): Promise<PartnerCourseRequestDto> {
    let confirmedInfo: { flightId: string; flightStatus: FlightStatus } | null = null;
    await this.withTx(async (client) => {
      const cr = await this.lockPartnerRequest(client, userId, requestId, 'pending');
      await this.assertFlightConfirmable(client, cr.flight_id);
      await client.query(
        `UPDATE course_requests
            SET status = 'confirmed',
                confirmed_via = 'partner',
                responded_by = $2,
                responded_at = now()
          WHERE id = $1`,
        [requestId, userId],
      );
      const flightStatus = await this.confirmFlightIfReady(client, cr.flight_id, userId, 'partner', requestId);
      await this.insertAuditLog(client, {
        actorId: userId,
        action: 'course_request_confirmed',
        targetId: requestId,
        before: { status: 'pending' },
        after: { status: 'confirmed', confirmedVia: 'partner', flightStatus },
      });
      await this.insertEvent(client, {
        type: 'course_request.confirmed',
        entityType: 'course_request',
        entityId: requestId,
        actorId: userId,
        actorRole: 'partner',
        payload: { flightId: cr.flight_id, source: 'partner', flightStatus },
        flightId: cr.flight_id,
      });
      confirmedInfo = { flightId: cr.flight_id, flightStatus };
    });

    if (confirmedInfo) {
      const info = confirmedInfo as { flightId: string; flightStatus: FlightStatus };
      const [recipientIds, meta] = await Promise.all([
        this.getFlightRecipientIds(info.flightId, true),
        this.getFlightMeta(info.flightId),
      ]);
      if (recipientIds.length) {
        await this.notifications.dispatchMany(recipientIds, {
          type: 'course_request_confirmed',
          payload: {
            requestId,
            flightId: info.flightId,
            courseName: meta.courseName,
            teeTime: meta.teeTime,
            flightStatus: info.flightStatus,
            confirmedVia: 'partner',
          },
          channels: ['in_app', 'push', 'email'],
          dedupeKeyPrefix: `cr_confirmed:${requestId}`,
        });
      }
    }

    return this.getPartnerRequestById(requestId);
  }

  async rejectRequest(
    userId: string,
    requestId: string,
    input: RejectCourseRequestInput,
  ): Promise<PartnerCourseRequestDto> {
    const reason = typeof input?.reason === 'string' ? input.reason.trim() : '';
    if (!reason || reason.length > 300) {
      throw ApiError.validation([
        { field: 'reason', code: 'INVALID_LENGTH', message: 'Lý do từ chối bắt buộc nhập và tối đa 300 ký tự.' },
      ]);
    }

    let rejectedFlightId: string | null = null;
    await this.withTx(async (client) => {
      const cr = await this.lockPartnerRequest(client, userId, requestId, 'pending');
      await client.query(
        `UPDATE course_requests
            SET status = 'rejected',
                reject_reason = $2,
                responded_by = $3,
                responded_at = now()
          WHERE id = $1`,
        [requestId, reason, userId],
      );
      await this.insertAuditLog(client, {
        actorId: userId,
        action: 'course_request_rejected',
        targetId: requestId,
        note: reason,
        before: { status: 'pending' },
        after: { status: 'rejected', rejectReason: reason },
      });
      await this.insertEvent(client, {
        type: 'course_request.rejected',
        entityType: 'course_request',
        entityId: requestId,
        actorId: userId,
        actorRole: 'partner',
        payload: { flightId: cr.flight_id, reason },
        flightId: cr.flight_id,
      });
      rejectedFlightId = cr.flight_id;
    });

    const result = await this.getPartnerRequestById(requestId);
    if (rejectedFlightId) {
      await this.notifications.dispatch({
        userId: result.host.id,
        type: 'course_request_rejected',
        payload: {
          requestId,
          flightId: rejectedFlightId,
          courseName: result.course.name,
          teeTime: result.requestedTeeTime,
          reason,
        },
        channels: ['in_app', 'push', 'email'],
        dedupeKeyPrefix: `cr_rejected:${requestId}:${result.host.id}`,
      });
    }
    return result;
  }

  async proposeTime(
    userId: string,
    requestId: string,
    input: ProposeCourseTimeInput,
  ): Promise<PartnerCourseRequestDto> {
    const fields: FieldError[] = [];
    const proposedRaw = typeof input?.proposedTeeTime === 'string' ? input.proposedTeeTime.trim() : '';
    const proposedDate = proposedRaw ? new Date(proposedRaw) : null;
    if (!proposedDate || Number.isNaN(proposedDate.getTime()) || proposedDate.getTime() <= Date.now()) {
      fields.push({
        field: 'proposedTeeTime',
        code: 'INVALID_DATETIME',
        message: 'Giờ đề xuất phải là thời điểm hợp lệ trong tương lai.',
      });
    }
    let partnerNote: string | null = null;
    if (input?.partnerNote !== undefined && input?.partnerNote !== null) {
      if (typeof input.partnerNote !== 'string' || input.partnerNote.trim().length > 300) {
        fields.push({
          field: 'partnerNote',
          code: 'INVALID_LENGTH',
          message: 'Ghi chú đối tác tối đa 300 ký tự.',
        });
      } else {
        partnerNote = input.partnerNote.trim() || null;
      }
    }
    if (fields.length) throw ApiError.validation(fields);

    let proposedFlightId: string | null = null;
    await this.withTx(async (client) => {
      const cr = await this.lockPartnerRequest(client, userId, requestId, 'pending');
      await client.query(
        `UPDATE course_requests
            SET status = 'change_requested',
                proposed_tee_time = $2,
                partner_note = $3,
                responded_by = $4,
                responded_at = now()
          WHERE id = $1`,
        [requestId, proposedDate!.toISOString(), partnerNote, userId],
      );
      await this.insertAuditLog(client, {
        actorId: userId,
        action: 'course_request_proposed_time',
        targetId: requestId,
        note: partnerNote,
        before: { status: 'pending' },
        after: { status: 'change_requested', proposedTeeTime: proposedDate!.toISOString(), partnerNote },
      });
      await this.insertEvent(client, {
        type: 'course_request.change_requested',
        entityType: 'course_request',
        entityId: requestId,
        actorId: userId,
        actorRole: 'partner',
        payload: { flightId: cr.flight_id, proposedTeeTime: proposedDate!.toISOString() },
        flightId: cr.flight_id,
      });
      proposedFlightId = cr.flight_id;
    });

    const result = await this.getPartnerRequestById(requestId);
    if (proposedFlightId) {
      await this.notifications.dispatch({
        userId: result.host.id,
        type: 'course_request_proposed_time',
        payload: {
          requestId,
          flightId: proposedFlightId,
          courseName: result.course.name,
          teeTime: result.requestedTeeTime,
          proposedTeeTime: proposedDate!.toISOString(),
          partnerNote,
        },
        channels: ['in_app', 'push', 'email'],
        dedupeKeyPrefix: `cr_proposed:${requestId}:${result.host.id}`,
      });
    }
    return result;
  }

  async revokeConfirmation(
    userId: string,
    requestId: string,
    input: RevokeCourseRequestInput,
  ): Promise<PartnerCourseRequestDto> {
    const reason = typeof input?.reason === 'string' ? input.reason.trim() : '';
    if (!reason || reason.length > 300) {
      throw ApiError.validation([
        { field: 'reason', code: 'INVALID_LENGTH', message: 'Lý do thu hồi bắt buộc nhập và tối đa 300 ký tự.' },
      ]);
    }

    let revokedInfo: { flightId: string; flightStatus: FlightStatus } | null = null;
    await this.withTx(async (client) => {
      const cr = await this.lockPartnerRequest(client, userId, requestId, 'confirmed');
      await client.query(
        `UPDATE course_requests
            SET status = 'cancelled',
                revoked_by = $2,
                revoked_at = now(),
                revoke_reason = $3
          WHERE id = $1`,
        [requestId, userId, reason],
      );

      const fRes = await client.query<{
        id: string;
        status: FlightStatus;
        min_players: number;
        companions_count: number;
      }>(
        `SELECT id, status, min_players, companions_count
           FROM flights
          WHERE id = $1
          FOR UPDATE`,
        [cr.flight_id],
      );
      const f = fRes.rows[0];
      let nextFlightStatus = f.status;
      if (f.status === 'confirmed') {
        const occupied = await this.getOccupiedCount(client, cr.flight_id, f.companions_count);
        nextFlightStatus = occupied >= f.min_players ? 'ready' : 'recruiting';
        await client.query(
          `UPDATE flights SET status = $2, below_min_flag = false WHERE id = $1`,
          [cr.flight_id, nextFlightStatus],
        );
      }

      await this.insertAuditLog(client, {
        actorId: userId,
        action: 'course_request_revoked',
        targetId: requestId,
        note: reason,
        before: { status: 'confirmed' },
        after: { status: 'cancelled', revokeReason: reason, flightStatus: nextFlightStatus },
      });
      await this.insertEvent(client, {
        type: 'course_request.revoked',
        entityType: 'course_request',
        entityId: requestId,
        actorId: userId,
        actorRole: 'partner',
        payload: { flightId: cr.flight_id, reason, flightStatus: nextFlightStatus },
        flightId: cr.flight_id,
      });
      revokedInfo = { flightId: cr.flight_id, flightStatus: nextFlightStatus };
    });

    if (revokedInfo) {
      const info = revokedInfo as { flightId: string; flightStatus: FlightStatus };
      const [recipientIds, meta] = await Promise.all([
        this.getFlightRecipientIds(info.flightId, true),
        this.getFlightMeta(info.flightId),
      ]);
      if (recipientIds.length) {
        await this.notifications.dispatchMany(recipientIds, {
          type: 'course_request_revoked',
          payload: {
            requestId,
            flightId: info.flightId,
            courseName: meta.courseName,
            teeTime: meta.teeTime,
            reason,
            flightStatus: info.flightStatus,
          },
          channels: ['in_app', 'push', 'email'],
          dedupeKeyPrefix: `cr_revoked:${requestId}`,
        });
      }
    }

    return this.getPartnerRequestById(requestId);
  }

  // ------------------------------------------------------------ Admin external confirmation (FR-41)

  async listAdminRequests(query: {
    status?: string;
    hasPartner?: string;
    page?: string;
    pageSize?: string;
  }): Promise<{ page: number; pageSize: number; total: number; items: PartnerCourseRequestDto[] }> {
    const { page, pageSize, offset } = parsePagination(query);
    const params: unknown[] = [];
    const where: string[] = [];

    if (query.status !== undefined && query.status !== '') {
      const statuses = query.status
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!statuses.length || statuses.some((s) => !COURSE_REQUEST_STATUSES.includes(s as CourseRequestStatus))) {
        throw ApiError.validation([
          { field: 'status', code: 'INVALID_ENUM', message: 'Trạng thái lọc không hợp lệ.' },
        ]);
      }
      params.push(statuses);
      where.push(`cr.status = ANY($${params.length})`);
    }

    if (query.hasPartner === 'false') {
      where.push(
        `NOT EXISTS (
           SELECT 1 FROM course_permissions cp
            WHERE cp.course_id = cr.course_id AND cp.revoked_at IS NULL
         )`,
      );
    } else if (query.hasPartner === 'true') {
      where.push(
        `EXISTS (
           SELECT 1 FROM course_permissions cp
            WHERE cp.course_id = cr.course_id AND cp.revoked_at IS NULL
         )`,
      );
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM course_requests cr ${whereSql}`,
      params,
    );
    const total = countRes.rows[0]?.total ?? 0;

    params.push(pageSize, offset);
    const { rows } = await this.db.pool.query<PartnerRequestRow>(
      `${BASE_REQUEST_SELECT}
       ${whereSql}
       ORDER BY CASE WHEN cr.status = 'pending' THEN 0 ELSE 1 END ASC, cr.created_at ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return { page, pageSize, total, items: rows.map(mapPartnerRequest) };
  }

  async adminExternalConfirm(
    adminUserId: string,
    requestId: string,
    input: AdminExternalConfirmInput,
  ): Promise<PartnerCourseRequestDto> {
    if (!isUuid(requestId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu sân.');
    }
    let note: string | null = null;
    if (input?.note !== undefined && input?.note !== null) {
      if (typeof input.note !== 'string' || input.note.trim().length > 300) {
        throw ApiError.validation([
          { field: 'note', code: 'INVALID_LENGTH', message: 'Ghi chú xác nhận ngoài tối đa 300 ký tự.' },
        ]);
      }
      note = input.note.trim() || null;
    }

    let extInfo: { flightId: string; flightStatus: FlightStatus } | null = null;
    await this.withTx(async (client) => {
      const crRes = await client.query<{
        id: string;
        flight_id: string;
        course_id: string;
        status: CourseRequestStatus;
      }>(
        `SELECT id, flight_id, course_id, status
           FROM course_requests
          WHERE id = $1
          FOR UPDATE`,
        [requestId],
      );
      const cr = crRes.rows[0];
      if (!cr) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu sân.');
      }
      if (cr.status !== 'pending') {
        throw new ApiError(409, 'INVALID_STATE', 'Chỉ có thể ghi nhận xác nhận ngoài cho yêu cầu đang chờ.');
      }
      await this.assertFlightConfirmable(client, cr.flight_id);

      const partnerRes = await client.query<{ id: string }>(
        `SELECT id FROM course_permissions WHERE course_id = $1 AND revoked_at IS NULL LIMIT 1`,
        [cr.course_id],
      );
      if (partnerRes.rows[0]) {
        throw new ApiError(409, 'INVALID_STATE', 'Sân đã có đối tác xác nhận trên Portal.');
      }

      await client.query(
        `UPDATE course_requests
            SET status = 'confirmed',
                confirmed_via = 'admin_external',
                partner_note = $2,
                responded_by = $3,
                responded_at = now()
          WHERE id = $1`,
        [requestId, note, adminUserId],
      );

      const flightStatus = await this.confirmFlightIfReady(client, cr.flight_id, adminUserId, 'admin', requestId);
      await this.insertAuditLog(client, {
        actorId: adminUserId,
        action: 'course_request_external_confirmed',
        targetId: requestId,
        note,
        before: { status: 'pending' },
        after: { status: 'confirmed', confirmedVia: 'admin_external', flightStatus },
      });
      await this.insertEvent(client, {
        type: 'course_request.confirmed',
        entityType: 'course_request',
        entityId: requestId,
        actorId: adminUserId,
        actorRole: 'admin',
        payload: { flightId: cr.flight_id, source: 'admin_external', flightStatus },
        flightId: cr.flight_id,
      });
      extInfo = { flightId: cr.flight_id, flightStatus };
    });

    if (extInfo) {
      const info = extInfo as { flightId: string; flightStatus: FlightStatus };
      const [recipientIds, meta] = await Promise.all([
        this.getFlightRecipientIds(info.flightId, true),
        this.getFlightMeta(info.flightId),
      ]);
      if (recipientIds.length) {
        await this.notifications.dispatchMany(recipientIds, {
          type: 'course_request_confirmed',
          payload: {
            requestId,
            flightId: info.flightId,
            courseName: meta.courseName,
            teeTime: meta.teeTime,
            flightStatus: info.flightStatus,
            confirmedVia: 'admin_external',
          },
          channels: ['in_app', 'push', 'email'],
          dedupeKeyPrefix: `cr_confirmed:${requestId}`,
        });
      }
    }

    return this.getPartnerRequestById(requestId);
  }
}
