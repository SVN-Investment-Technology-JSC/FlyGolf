import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { sha256 } from '../auth/tokens';
import { DbService } from '../database/db.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { Audience } from '../courses/dto/courses.dto';
import { ALL_AUDIENCES } from '../courses/dto/courses.dto';
import type {
  CourseRequestBriefDto,
  CourseRequestStatus,
  FlightAction,
  FlightDetailDto,
  FlightMemberDto,
  FlightPurposeItemDto,
  FlightRulesDto,
  FlightStatus,
  FlightSummaryDto,
  FlightViewerRole,
  MemberStatus,
  TripDto,
  TripNeedsAction,
  TripTab,
} from './dto/flights.dto';

export interface InternalFlightRules extends FlightRulesDto {
  importantChangeMinutes: number;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_JOIN_REQUESTS_PER_DAY = 20;
const MAX_FLIGHTS_PER_DAY = 10;
const ATTENDANCE_EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

interface FlightSummaryRow {
  id: string;
  tee_time: Date;
  audience: Audience;
  capacity: number;
  min_players: number;
  companions_count: number;
  status: FlightStatus;
  below_min_flag: boolean;
  recruit_deadline: Date;
  course_id: string;
  course_name: string;
  area_id: string;
  area_name: string;
  area_city: string;
  host_id: string;
  host_name: string;
  host_avatar: string | null;
  accepted_count: string | number;
  course_request_status: CourseRequestStatus | null;
  viewer_member_status: MemberStatus | null;
}

function resolveViewerRole(hostId: string, viewerId: string, memberStatus: MemberStatus | null): FlightViewerRole {
  if (hostId === viewerId) return 'host';
  if (memberStatus === 'accepted' || memberStatus === 'attended' || memberStatus === 'no_show') return 'member';
  if (memberStatus === 'requested') return 'requested';
  return 'none';
}

function mapFlightSummary(r: FlightSummaryRow, viewerId: string): FlightSummaryDto {
  const acceptedCount = Number(r.accepted_count);
  const openSlots = Math.max(0, r.capacity - acceptedCount - r.companions_count);
  return {
    id: r.id,
    course: {
      id: r.course_id,
      name: r.course_name,
      area: { id: r.area_id, name: r.area_name, city: r.area_city },
    },
    teeTime: toVnIso(r.tee_time)!,
    audience: r.audience,
    capacity: r.capacity,
    minPlayers: r.min_players,
    companionsCount: r.companions_count,
    acceptedCount,
    openSlots,
    status: r.status,
    belowMinimum: r.below_min_flag,
    recruitDeadline: toVnIso(r.recruit_deadline)!,
    host: { id: r.host_id, displayName: r.host_name, avatarUrl: r.host_avatar },
    courseRequestStatus: r.course_request_status,
    viewerRole: resolveViewerRole(r.host_id, viewerId, r.viewer_member_status),
  };
}

@Injectable()
export class FlightsService {
  constructor(
    private readonly db: DbService,
    private readonly notifications: NotificationsService,
  ) {}

  private async getFlightMeta(flightId: string): Promise<{ courseId: string; courseName: string; teeTime: string }> {
    const { rows } = await this.db.pool.query<{ course_id: string; course_name: string; tee_time: Date }>(
      `SELECT f.course_id, c.name AS course_name, f.tee_time
         FROM flights f
         JOIN courses c ON c.id = f.course_id
        WHERE f.id = $1`,
      [flightId],
    );
    return {
      courseId: rows[0]?.course_id ?? '',
      courseName: rows[0]?.course_name ?? '',
      teeTime: rows[0]?.tee_time ? rows[0].tee_time.toISOString() : '',
    };
  }

  private async getCoursePartnerUserIds(courseId: string): Promise<string[]> {
    if (!courseId) return [];
    const { rows } = await this.db.pool.query<{ user_id: string }>(
      `SELECT DISTINCT user_id FROM course_permissions WHERE course_id = $1 AND revoked_at IS NULL`,
      [courseId],
    );
    return rows.map((r) => r.user_id);
  }

  /** GET /v1/flight-purposes: list of enabled play purposes, ordered by sort_order. */
  async listFlightPurposes(): Promise<{ items: FlightPurposeItemDto[] }> {
    const { rows } = await this.db.pool.query<{ code: string; label: string; sort_order: number }>(
      `SELECT code, label, sort_order
         FROM flight_purposes
        WHERE is_active = true
        ORDER BY sort_order ASC, code ASC`,
    );
    return {
      items: rows.map((r) => ({ code: r.code, label: r.label, sortOrder: r.sort_order })),
    };
  }

  /** Read all Flight rules from the system_settings table (not hard-coded). */
  async loadFlightRules(): Promise<InternalFlightRules> {
    const { rows } = await this.db.pool.query<{ key: string; value: unknown }>(
      `SELECT key, value FROM system_settings
        WHERE key IN (
          'flight.min_lead_time_hours',
          'flight.default_recruit_deadline_hours_before',
          'flight.important_change_minutes'
        )`,
    );
    const map = new Map(rows.map((r) => [r.key, Number(r.value)]));
    return {
      minLeadTimeHours: map.get('flight.min_lead_time_hours') ?? 2,
      defaultRecruitDeadlineHoursBefore: map.get('flight.default_recruit_deadline_hours_before') ?? 12,
      importantChangeMinutes: map.get('flight.important_change_minutes') ?? 60,
    };
  }

  /** GET /v1/settings/flight-rules: return the time rules part to the client. */
  async getFlightRules(): Promise<FlightRulesDto> {
    const r = await this.loadFlightRules();
    return {
      minLeadTimeHours: r.minLeadTimeHours,
      defaultRecruitDeadlineHoursBefore: r.defaultRecruitDeadlineHoursBefore,
    };
  }

  // ------------------------------------------------------------ Flight list & detail

  async listFlights(
    viewerId: string,
    query: { date?: unknown; courseId?: unknown; hasOpenSlots?: unknown; page?: unknown; pageSize?: unknown },
  ) {
    const { page, pageSize, offset } = parsePagination(query);
    const errors: FieldError[] = [];

    let dateStr: string | null = null;
    if (query.date !== undefined && query.date !== '') {
      if (typeof query.date !== 'string' || !DATE_RE.test(query.date)) {
        errors.push({ field: 'date', code: 'INVALID', message: 'date phải theo định dạng YYYY-MM-DD.' });
      } else {
        dateStr = query.date;
      }
    }

    let courseId: string | null = null;
    if (query.courseId !== undefined && query.courseId !== '') {
      if (!isUuid(query.courseId)) {
        errors.push({ field: 'courseId', code: 'INVALID', message: 'courseId không đúng định dạng UUID.' });
      } else {
        courseId = query.courseId;
      }
    }

    if (errors.length) throw ApiError.validation(errors);
    const onlyOpenSlots = query.hasOpenSlots !== 'false' && query.hasOpenSlots !== false;

    const params: unknown[] = [viewerId];
    const conditions = [
      `f.status IN ('recruiting', 'ready')`,
      `f.audience NOT IN ('full_group', 'team')`,
      `f.recruiting_closed = false`,
      `f.tee_time >= now()`,
      `f.recruit_deadline > now()`,
      `NOT EXISTS (
         SELECT 1 FROM blocks b
          WHERE (b.blocker_id = $1 AND b.blocked_id = f.host_id)
             OR (b.blocker_id = f.host_id AND b.blocked_id = $1)
       )`,
    ];

    if (dateStr) {
      params.push(`${dateStr}T00:00:00+07:00`);
      const idx = params.length;
      conditions.push(`f.tee_time >= $${idx}::timestamptz AND f.tee_time < ($${idx}::timestamptz + interval '1 day')`);
    }
    if (courseId) {
      params.push(courseId);
      conditions.push(`f.course_id = $${params.length}`);
    }
    if (onlyOpenSlots) {
      conditions.push(
        `(f.capacity - f.companions_count - (
            SELECT count(*) FROM flight_members fm
             WHERE fm.flight_id = f.id AND fm.status IN ('accepted', 'attended', 'no_show')
          )) > 0`,
      );
    }

    const where = conditions.join(' AND ');
    const countRes = await this.db.pool.query<{ total: string }>(
      `SELECT count(*) AS total FROM flights f WHERE ${where}`,
      params,
    );
    const total = Number(countRes.rows[0].total);

    params.push(pageSize, offset);
    const limitIdx = params.length - 1;
    const offsetIdx = params.length;

    const { rows } = await this.db.pool.query<FlightSummaryRow>(
      `SELECT f.id, f.tee_time, f.audience, f.capacity, f.min_players, f.companions_count,
              f.status, f.below_min_flag, f.recruit_deadline,
              c.id AS course_id, c.name AS course_name,
              a.id AS area_id, a.name AS area_name, a.city AS area_city,
              h.id AS host_id, h.display_name AS host_name, h.avatar_url AS host_avatar,
              (SELECT count(*) FROM flight_members fm
                WHERE fm.flight_id = f.id AND fm.status IN ('accepted', 'attended', 'no_show')) AS accepted_count,
              (SELECT cr.status FROM course_requests cr
                WHERE cr.flight_id = f.id ORDER BY cr.created_at DESC LIMIT 1) AS course_request_status,
              (SELECT fm.status FROM flight_members fm
                WHERE fm.flight_id = f.id AND fm.user_id = $1
                  AND fm.status IN ('requested', 'accepted', 'attended', 'no_show')
                ORDER BY fm.requested_at DESC LIMIT 1) AS viewer_member_status
         FROM flights f
         JOIN courses c ON c.id = f.course_id
         JOIN areas a ON a.id = c.area_id
         JOIN users h ON h.id = f.host_id
        WHERE ${where}
        ORDER BY f.tee_time ASC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params,
    );

    return { items: rows.map((r) => mapFlightSummary(r, viewerId)), page, pageSize, total };
  }

  async getFlight(flightId: string, viewerId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    const { rows } = await this.db.pool.query<
      FlightSummaryRow & {
        purpose: string;
        description: string | null;
        recruiting_closed: boolean;
        below_min_flag: boolean;
        schedule_version: number;
        row_version: number;
        cancel_reason: string | null;
        cancelled_at: Date | null;
        attendance_recorded_at: Date | null;
        att_id: string | null;
        att_name: string | null;
        att_avatar: string | null;
        created_at: Date;
        updated_at: Date;
        is_blocked: boolean;
      }
    >(
      `SELECT f.id, f.tee_time, f.audience, f.capacity, f.min_players, f.companions_count,
              f.status, f.recruit_deadline, f.purpose, f.description, f.recruiting_closed,
              f.below_min_flag, f.schedule_version, f.row_version,
              f.cancel_reason, f.cancelled_at, f.attendance_recorded_at, f.created_at, f.updated_at,
              c.id AS course_id, c.name AS course_name,
              a.id AS area_id, a.name AS area_name, a.city AS area_city,
              h.id AS host_id, h.display_name AS host_name, h.avatar_url AS host_avatar,
              att.id AS att_id, att.display_name AS att_name, att.avatar_url AS att_avatar,
              (SELECT count(*) FROM flight_members fm
                WHERE fm.flight_id = f.id AND fm.status IN ('accepted', 'attended', 'no_show')) AS accepted_count,
              (SELECT cr.status FROM course_requests cr
                WHERE cr.flight_id = f.id ORDER BY cr.created_at DESC LIMIT 1) AS course_request_status,
              (SELECT fm.status FROM flight_members fm
                WHERE fm.flight_id = f.id AND fm.user_id = $2
                  AND fm.status IN ('requested', 'accepted', 'attended', 'no_show')
                ORDER BY fm.requested_at DESC LIMIT 1) AS viewer_member_status,
              EXISTS (
                SELECT 1 FROM blocks b
                 WHERE (b.blocker_id = $2 AND b.blocked_id = f.host_id)
                    OR (b.blocker_id = f.host_id AND b.blocked_id = $2)
              ) AS is_blocked
         FROM flights f
         JOIN courses c ON c.id = f.course_id
         JOIN areas a ON a.id = c.area_id
         JOIN users h ON h.id = f.host_id
         LEFT JOIN users att ON att.id = f.attendance_recorded_by
        WHERE f.id = $1`,
      [flightId, viewerId],
    );
    const f = rows[0];
    if (!f || f.is_blocked || (f.status === 'draft' && f.host_id !== viewerId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
    }

    const summary = mapFlightSummary(f, viewerId);
    const isHost = summary.viewerRole === 'host';
    const viewerIsOfficialMember = isHost || summary.viewerRole === 'member';

    const [membersRes, reqRes] = await Promise.all([
      this.db.pool.query<{
        id: string;
        user_id: string;
        display_name: string;
        avatar_url: string | null;
        phone: string;
        handicap: string | null;
        status: MemberStatus;
        is_host: boolean;
        requested_at: Date;
        message: string | null;
        confirmed_schedule_version: number | null;
        phone_consented: boolean;
      }>(
        `SELECT fm.id, u.id AS user_id, u.display_name, u.avatar_url, u.phone,
                gp.handicap, fm.status, fm.is_host, fm.requested_at, fm.message,
                fm.confirmed_schedule_version,
                COALESCE((
                  SELECT (con.revoked_at IS NULL)
                    FROM consents con
                   WHERE con.user_id = u.id AND con.type = 'phone_share'
                   ORDER BY con.accepted_at DESC
                   LIMIT 1
                ), false) AS phone_consented
           FROM flight_members fm
           JOIN users u ON u.id = fm.user_id
           LEFT JOIN golfer_profiles gp ON gp.user_id = u.id
          WHERE fm.flight_id = $1
            AND fm.status IN ('requested', 'accepted', 'attended', 'no_show')
          ORDER BY fm.is_host DESC, fm.requested_at ASC`,
        [flightId],
      ),
      this.db.pool.query<{
        id: string;
        status: CourseRequestStatus;
        requested_tee_time: Date;
        proposed_tee_time: Date | null;
        player_count: number;
        partner_note: string | null;
        responded_at: Date | null;
        confirmed_via: 'partner' | 'admin_external' | null;
      }>(
        `SELECT id, status, requested_tee_time, proposed_tee_time, player_count, partner_note, responded_at, confirmed_via
           FROM course_requests
          WHERE flight_id = $1
          ORDER BY created_at DESC
          LIMIT 1`,
        [flightId],
      ),
    ]);

    const viewerRow = membersRes.rows.find((m) => m.user_id === viewerId) ?? null;
    const pendingRequestCount = isHost
      ? membersRes.rows.filter((m) => m.status === 'requested').length
      : 0;

    const visibleMembers: FlightMemberDto[] = membersRes.rows
      .filter((m) => (isHost ? true : m.status !== 'requested'))
      .map((m) => {
        let phone: string | null = null;
        let phoneHiddenReason: 'not_member' | 'not_consented' | null = null;
        if (m.status === 'requested' && m.user_id !== viewerId) {
          // BR-10: share phone numbers only between the Host and approved (accepted) members.
          phoneHiddenReason = 'not_member';
        } else if (!viewerIsOfficialMember) {
          phoneHiddenReason = 'not_member';
        } else if (!m.phone_consented && m.user_id !== viewerId) {
          phoneHiddenReason = 'not_consented';
        } else {
          phone = m.phone;
        }
        const isActiveSchedule =
          f.status === 'recruiting' || f.status === 'ready' || f.status === 'confirmed';
        const needsReconfirm =
          isActiveSchedule &&
          !m.is_host &&
          m.status === 'accepted' &&
          m.confirmed_schedule_version !== f.schedule_version;
        return {
          id: m.id,
          user: { id: m.user_id, displayName: m.display_name, avatarUrl: m.avatar_url },
          handicap: m.handicap === null ? null : Number(m.handicap),
          status: m.status,
          isHost: m.is_host,
          requestedAt: toVnIso(m.requested_at)!,
          message: isHost ? m.message : null,
          phone,
          phoneHiddenReason,
          needsReconfirm,
        };
      });

    const cr = reqRes.rows[0];
    const courseRequest: CourseRequestBriefDto | null = cr
      ? {
          id: cr.id,
          status: cr.status,
          requestedTeeTime: toVnIso(cr.requested_tee_time)!,
          proposedTeeTime: toVnIso(cr.proposed_tee_time),
          playerCount: cr.player_count,
          partnerNote: cr.partner_note,
          respondedAt: toVnIso(cr.responded_at),
          confirmedVia: cr.confirmed_via,
        }
      : null;

    const isActiveSchedule =
      f.status === 'recruiting' || f.status === 'ready' || f.status === 'confirmed';
    const viewerNeedsReconfirm = Boolean(
      viewerRow &&
        isActiveSchedule &&
        !viewerRow.is_host &&
        viewerRow.status === 'accepted' &&
        viewerRow.confirmed_schedule_version !== f.schedule_version,
    );

    const allowedActions = this.computeAllowedActions({
      role: summary.viewerRole,
      status: f.status,
      recruitingClosed: f.recruiting_closed,
      recruitDeadline: f.recruit_deadline,
      teeTime: f.tee_time,
      openSlots: summary.openSlots,
      pendingRequestCount,
      courseRequestStatus: courseRequest?.status ?? null,
      attendanceRecordedAt: f.attendance_recorded_at,
      viewerNeedsReconfirm,
    });

    return {
      ...summary,
      purpose: f.purpose,
      description: f.description,
      rowVersion: f.row_version,
      scheduleVersion: f.schedule_version,
      members: visibleMembers,
      pendingRequestCount,
      courseRequest,
      cancelReason: f.cancel_reason,
      cancelledAt: toVnIso(f.cancelled_at),
      viewer: {
        role: summary.viewerRole,
        memberId: viewerRow?.id ?? null,
        memberStatus: viewerRow?.status ?? null,
        needsReconfirm: viewerNeedsReconfirm,
      },
      allowedActions,
      attendanceRecordedBy: f.att_id ? { id: f.att_id, displayName: f.att_name!, avatarUrl: f.att_avatar } : null,
      attendanceRecordedAt: toVnIso(f.attendance_recorded_at),
      createdAt: toVnIso(f.created_at)!,
      updatedAt: toVnIso(f.updated_at)!,
    };
  }

  private computeAllowedActions(ctx: {
    role: FlightViewerRole;
    status: FlightStatus;
    recruitingClosed: boolean;
    recruitDeadline: Date;
    teeTime: Date;
    openSlots: number;
    pendingRequestCount: number;
    courseRequestStatus: CourseRequestStatus | null;
    attendanceRecordedAt: Date | null;
    viewerNeedsReconfirm: boolean;
  }): FlightAction[] {
    const now = Date.now();
    const actions: FlightAction[] = [];
    const isRecruitingState = ctx.status === 'recruiting' || ctx.status === 'ready';
    const isRecruitingOpen = isRecruitingState && !ctx.recruitingClosed && ctx.recruitDeadline.getTime() > now;
    const hasActiveCourseReq =
      ctx.courseRequestStatus === 'pending' ||
      ctx.courseRequestStatus === 'change_requested' ||
      ctx.courseRequestStatus === 'confirmed';

    if (ctx.role === 'host') {
      if (isRecruitingState) actions.push('edit');
      if (isRecruitingState && !ctx.recruitingClosed) actions.push('close_recruitment');
      if (ctx.status === 'confirmed') actions.push('reopen_recruitment');
      if (ctx.status === 'recruiting' || ctx.status === 'ready' || ctx.status === 'confirmed') {
        actions.push('cancel_flight');
      }
      if (isRecruitingOpen && ctx.openSlots > 0 && ctx.pendingRequestCount > 0) actions.push('accept_member');
      if (isRecruitingState && ctx.pendingRequestCount > 0) actions.push('decline_member');
      if (isRecruitingState && !hasActiveCourseReq) actions.push('send_course_request');
      if (isRecruitingState && ctx.courseRequestStatus === 'change_requested') actions.push('respond_course_proposal');
      if (
        ((ctx.status === 'confirmed' || ctx.status === 'ready') && ctx.teeTime.getTime() <= now) ||
        (ctx.status === 'completed' &&
          ctx.attendanceRecordedAt !== null &&
          now - ctx.attendanceRecordedAt.getTime() <= ATTENDANCE_EDIT_WINDOW_MS)
      ) {
        actions.push('record_attendance');
      }
    } else if (ctx.role === 'member') {
      if (ctx.viewerNeedsReconfirm) {
        actions.push('reconfirm_schedule');
      }
      if (ctx.status === 'recruiting' || ctx.status === 'ready' || ctx.status === 'confirmed') {
        actions.push('withdraw');
      }
    } else if (ctx.role === 'requested') {
      if (isRecruitingState) actions.push('cancel_join_request');
    } else if (ctx.role === 'none') {
      if (isRecruitingOpen && ctx.openSlots > 0) actions.push('request_join');
    }
    return actions;
  }

  // ------------------------------------------------------------ Host Flight lifecycle (Step 3)

  private async getAudienceLimits(
    c: PoolClient,
    courseId: string,
    audience: Audience,
  ): Promise<{ minPlayers: number; maxPlayers: number }> {
    const { rows } = await c.query<{ min_players: number; max_players: number }>(
      `SELECT min_players, max_players
         FROM audience_configs
        WHERE (course_id = $1 OR course_id IS NULL) AND audience = $2
        ORDER BY (course_id IS NULL) ASC
        LIMIT 1`,
      [courseId, audience],
    );
    return rows[0] ? { minPlayers: rows[0].min_players, maxPlayers: rows[0].max_players } : { minPlayers: 2, maxPlayers: 4 };
  }

  async createFlight(
    userId: string,
    body: Record<string, unknown>,
    idempotencyKey?: string,
  ): Promise<FlightDetailDto> {
    const errors: FieldError[] = [];
    const courseId = isUuid(body.courseId) ? body.courseId : null;
    if (!courseId) errors.push({ field: 'courseId', code: 'INVALID', message: 'courseId không đúng định dạng UUID.' });

    const audience =
      typeof body.audience === 'string' && (ALL_AUDIENCES as readonly string[]).includes(body.audience)
        ? (body.audience as Audience)
        : null;
    if (!audience) errors.push({ field: 'audience', code: 'INVALID', message: 'audience phải là single_join, full_group hoặc team.' });

    const teeTime = typeof body.teeTime === 'string' ? new Date(body.teeTime) : new Date(NaN);
    if (Number.isNaN(teeTime.getTime())) {
      errors.push({ field: 'teeTime', code: 'INVALID', message: 'teeTime không đúng định dạng ISO 8601.' });
    }

    const capacity = Number(body.capacity);
    const minPlayers = Number(body.minPlayers);
    const companionsCount = body.companionsCount === undefined ? 0 : Number(body.companionsCount);
    if (!Number.isInteger(capacity) || capacity < 2) {
      errors.push({ field: 'capacity', code: 'MIN', message: 'capacity tối thiểu là 2.' });
    }
    if (!Number.isInteger(minPlayers) || minPlayers < 2) {
      errors.push({ field: 'minPlayers', code: 'MIN', message: 'minPlayers tối thiểu là 2.' });
    }
    if (Number.isInteger(capacity) && Number.isInteger(minPlayers) && minPlayers > capacity) {
      errors.push({ field: 'minPlayers', code: 'MAX', message: 'minPlayers không được lớn hơn capacity.' });
    }
    if (!Number.isInteger(companionsCount) || companionsCount < 0 || (Number.isInteger(capacity) && companionsCount >= capacity)) {
      errors.push({ field: 'companionsCount', code: 'INVALID', message: 'companionsCount phải >= 0 và nhỏ hơn capacity.' });
    }
    if (audience === 'single_join' && Number.isInteger(companionsCount) && companionsCount > 0) {
      errors.push({ field: 'companionsCount', code: 'INVALID', message: 'Chỉ nhóm đủ người (full_group) mới khai báo companionsCount.' });
    }

    const purpose = typeof body.purpose === 'string' ? body.purpose.trim() : '';
    if (!purpose) errors.push({ field: 'purpose', code: 'REQUIRED', message: 'Vui lòng chọn mục đích chơi.' });

    let description: string | null = null;
    if (body.description !== undefined && body.description !== null) {
      if (typeof body.description !== 'string' || body.description.trim().length > 500) {
        errors.push({ field: 'description', code: 'MAX', message: 'Mô tả tối đa 500 ký tự.' });
      } else {
        description = body.description.trim() || null;
      }
    }

    let key: string | null = null;
    if (idempotencyKey !== undefined && idempotencyKey !== '') {
      const k = idempotencyKey.trim();
      if (k.length < 1 || k.length > 64) {
        errors.push({ field: 'Idempotency-Key', code: 'INVALID', message: 'Idempotency-Key từ 1 đến 64 ký tự.' });
      } else {
        key = k;
      }
    }

    if (errors.length) throw ApiError.validation(errors);

    const rules = await this.loadFlightRules();
    const minTeeMs = Date.now() + rules.minLeadTimeHours * 60 * 60 * 1000;
    if (teeTime.getTime() < minTeeMs) {
      throw ApiError.validation([
        { field: 'teeTime', code: 'TOO_SOON', message: `Giờ chơi phải sau hiện tại ít nhất ${rules.minLeadTimeHours} giờ.` },
      ]);
    }

    let recruitDeadline: Date;
    if (body.recruitDeadline !== undefined && body.recruitDeadline !== null && body.recruitDeadline !== '') {
      recruitDeadline = typeof body.recruitDeadline === 'string' ? new Date(body.recruitDeadline) : new Date(NaN);
      if (Number.isNaN(recruitDeadline.getTime()) || recruitDeadline >= teeTime) {
        throw ApiError.validation([
          { field: 'recruitDeadline', code: 'INVALID', message: 'Hạn tuyển phải hợp lệ và trước giờ chơi.' },
        ]);
      }
      if (recruitDeadline.getTime() <= Date.now()) {
        throw ApiError.validation([
          { field: 'recruitDeadline', code: 'TOO_SOON', message: 'Hạn tuyển phải ở tương lai.' },
        ]);
      }
    } else {
      const candidate = teeTime.getTime() - rules.defaultRecruitDeadlineHoursBefore * 60 * 60 * 1000;
      recruitDeadline = new Date(Math.max(candidate, Date.now() + 60 * 1000));
      if (recruitDeadline >= teeTime) recruitDeadline = new Date(teeTime.getTime() - 60 * 1000);
    }

    const requestHash = sha256(
      JSON.stringify({
        courseId,
        audience,
        teeTime: teeTime.toISOString(),
        recruitDeadline: body.recruitDeadline ?? null,
        capacity,
        minPlayers,
        companionsCount,
        purpose,
        description,
      }),
    );

    const c = await this.db.pool.connect();
    let createdId: string;
    try {
      await c.query('BEGIN');

      if (key) {
        await c.query(`DELETE FROM idempotency_keys WHERE user_id = $1 AND key = $2 AND expires_at <= now()`, [userId, key]);
        // Use ON CONFLICT DO NOTHING then SELECT FOR UPDATE to avoid 23505 (500) when 2 requests send the same key at once.
        await c.query(
          `INSERT INTO idempotency_keys (user_id, key, request_hash) VALUES ($1, $2, $3)
           ON CONFLICT (user_id, key) DO NOTHING`,
          [userId, key, requestHash],
        );
        const existing = (
          await c.query<{ request_hash: string; flight_id: string | null }>(
            `SELECT request_hash, flight_id FROM idempotency_keys WHERE user_id = $1 AND key = $2 FOR UPDATE`,
            [userId, key],
          )
        ).rows[0];
        if (existing) {
          if (existing.request_hash !== requestHash) {
            throw ApiError.validation([
              { field: 'Idempotency-Key', code: 'CONFLICT', message: 'Idempotency-Key đã được dùng cho nội dung khác.' },
            ]);
          }
          if (existing.flight_id) {
            await c.query('COMMIT');
            return this.getFlight(existing.flight_id, userId);
          }
        }
      }

      const course = (
        await c.query<{ id: string; status: string; operating_status: string }>(
          `SELECT id, status, operating_status FROM courses WHERE id = $1`,
          [courseId],
        )
      ).rows[0];
      if (!course || course.status !== 'published') {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');
      }
      if (course.operating_status === 'closed') {
        throw new ApiError(409, 'COURSE_UNAVAILABLE', 'Sân hiện đang tạm đóng.');
      }

      const purposeOk = await c.query(`SELECT 1 FROM flight_purposes WHERE code = $1 AND is_active = true`, [purpose]);
      if (purposeOk.rowCount === 0) {
        throw ApiError.validation([{ field: 'purpose', code: 'INVALID', message: 'Mục đích chơi không hợp lệ.' }]);
      }

      const limits = await this.getAudienceLimits(c, courseId!, audience!);
      if (minPlayers < limits.minPlayers || capacity > limits.maxPlayers) {
        throw new ApiError(
          422,
          'OUT_OF_COURSE_LIMITS',
          `Số người phải nằm trong giới hạn ${limits.minPlayers}–${limits.maxPlayers} của sân.`,
          { minPlayers: limits.minPlayers, maxPlayers: limits.maxPlayers },
        );
      }

      const hostRow = (await c.query<{ is_test: boolean }>(`SELECT is_test FROM users WHERE id = $1`, [userId])).rows[0];

      // Daily flight creation spam limit per user (NFR-03).
      const dailyFlightsCount = Number(
        (
          await c.query<{ cnt: string }>(
            `SELECT count(*) AS cnt FROM flights WHERE host_id = $1 AND created_at > now() - interval '1 day'`,
            [userId],
          )
        ).rows[0].cnt,
      );
      if (dailyFlightsCount >= MAX_FLIGHTS_PER_DAY) {
        throw ApiError.rateLimited('Bạn đã tạo quá nhiều Flight trong ngày, vui lòng thử lại sau.');
      }

      // API contract: creating a Flight always goes straight to recruiting.
      const initialStatus: FlightStatus = 'recruiting';

      const inserted = (
        await c.query<{ id: string }>(
          `INSERT INTO flights (
             host_id, course_id, tee_time, audience, capacity, min_players,
             companions_count, purpose, description, recruit_deadline, status, is_test
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           RETURNING id`,
          [
            userId,
            courseId,
            teeTime,
            audience,
            capacity,
            minPlayers,
            companionsCount,
            purpose,
            description,
            recruitDeadline,
            initialStatus,
            hostRow?.is_test ?? false,
          ],
        )
      ).rows[0];
      createdId = inserted.id;

      await c.query(
        `INSERT INTO flight_members (flight_id, user_id, status, is_host, confirmed_schedule_version, decided_at, decided_by)
         VALUES ($1, $2, 'accepted', true, 1, now(), $2)`,
        [createdId, userId],
      );

      if (key) {
        await c.query(`UPDATE idempotency_keys SET flight_id = $3 WHERE user_id = $1 AND key = $2`, [
          userId,
          key,
          createdId,
        ]);
      }

      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.created', 'flight', $1, $2, 'golfer', $3::jsonb, $4)`,
        [
          createdId,
          userId,
          JSON.stringify({
            courseId,
            audience,
            capacity,
            minPlayers,
            teeTime: toVnIso(teeTime),
          }),
          hostRow?.is_test ?? false,
        ],
      );

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    return this.getFlight(createdId, userId);
  }

  async updateFlight(flightId: string, userId: string, body: Record<string, unknown>): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    const patchFields = ['courseId', 'teeTime', 'capacity', 'minPlayers', 'companionsCount', 'recruitDeadline', 'purpose', 'description'];
    if (!patchFields.some((k) => Object.prototype.hasOwnProperty.call(body, k))) {
      throw ApiError.validation([{ field: 'body', code: 'MIN_PROPERTIES', message: 'Cần ít nhất một trường cần cập nhật.' }]);
    }
    if (body.rowVersion === undefined || body.rowVersion === null || !Number.isInteger(Number(body.rowVersion))) {
      throw ApiError.validation([{ field: 'rowVersion', code: 'REQUIRED', message: 'Vui lòng gửi kèm rowVersion hiện tại.' }]);
    }

    const rules = await this.loadFlightRules();

    let notifySchedule: { scheduleVersion: number; userIds: string[] } | null = null;
    let cancelledConfirmedReq: { requestId: string; courseId: string } | null = null;
    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{
          id: string;
          host_id: string;
          course_id: string;
          tee_time: Date;
          audience: Audience;
          capacity: number;
          min_players: number;
          companions_count: number;
          purpose: string;
          description: string | null;
          recruit_deadline: Date;
          status: FlightStatus;
          schedule_version: number;
          row_version: number;
          is_test: boolean;
        }>(`SELECT * FROM flights WHERE id = $1 FOR UPDATE`, [flightId])
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id !== userId) throw ApiError.forbidden('Chỉ Host mới được sửa Flight.');
      if (f.status !== 'recruiting' && f.status !== 'ready') {
        throw new ApiError(409, 'INVALID_STATE', 'Chỉ sửa được Flight đang tuyển hoặc đủ người.', {
          currentStatus: f.status,
        });
      }
      if (Number(body.rowVersion) !== f.row_version) {
        throw new ApiError(409, 'STALE_VERSION', 'Flight đã được thay đổi ở nơi khác, vui lòng tải lại.', {
          currentRowVersion: f.row_version,
        });
      }

      const acceptedCount = Number(
        (
          await c.query<{ cnt: string }>(
            `SELECT count(*) AS cnt FROM flight_members WHERE flight_id = $1 AND status = 'accepted'`,
            [flightId],
          )
        ).rows[0].cnt,
      );

      const newCourseId = body.courseId !== undefined ? (isUuid(body.courseId) ? body.courseId : null) : f.course_id;
      if (!newCourseId) throw ApiError.validation([{ field: 'courseId', code: 'INVALID', message: 'courseId không hợp lệ.' }]);

      if (newCourseId !== f.course_id) {
        const crs = (await c.query<{ status: string; operating_status: string }>(`SELECT status, operating_status FROM courses WHERE id = $1`, [newCourseId])).rows[0];
        if (!crs || crs.status !== 'published') throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');
        if (crs.operating_status === 'closed') throw new ApiError(409, 'COURSE_UNAVAILABLE', 'Sân hiện đang tạm đóng.');
      }

      const newTeeTime = body.teeTime !== undefined ? (typeof body.teeTime === 'string' ? new Date(body.teeTime) : new Date(NaN)) : f.tee_time;
      if (Number.isNaN(newTeeTime.getTime())) {
        throw ApiError.validation([{ field: 'teeTime', code: 'INVALID', message: 'teeTime không hợp lệ.' }]);
      }
      if (body.teeTime !== undefined && newTeeTime.getTime() < Date.now() + rules.minLeadTimeHours * 60 * 60 * 1000) {
        throw ApiError.validation([
          { field: 'teeTime', code: 'TOO_SOON', message: `Giờ chơi phải sau hiện tại ít nhất ${rules.minLeadTimeHours} giờ.` },
        ]);
      }

      const newCapacity = body.capacity !== undefined ? Number(body.capacity) : f.capacity;
      const newMinPlayers = body.minPlayers !== undefined ? Number(body.minPlayers) : f.min_players;
      const newCompanions = body.companionsCount !== undefined ? Number(body.companionsCount) : f.companions_count;

      if (!Number.isInteger(newCapacity) || newCapacity < acceptedCount + newCompanions) {
        throw ApiError.validation([
          { field: 'capacity', code: 'MIN', message: `capacity không được nhỏ hơn số người hiện tại (${acceptedCount + newCompanions}).` },
        ]);
      }
      if (!Number.isInteger(newMinPlayers) || newMinPlayers < 2 || newMinPlayers > newCapacity) {
        throw ApiError.validation([{ field: 'minPlayers', code: 'INVALID', message: 'minPlayers phải từ 2 đến capacity.' }]);
      }
      if (!Number.isInteger(newCompanions) || newCompanions < 0 || newCompanions >= newCapacity) {
        throw ApiError.validation([{ field: 'companionsCount', code: 'INVALID', message: 'companionsCount không hợp lệ.' }]);
      }
      if (f.audience === 'single_join' && newCompanions > 0) {
        throw ApiError.validation([
          { field: 'companionsCount', code: 'INVALID', message: 'Chỉ nhóm đủ người (full_group) mới khai báo companionsCount.' },
        ]);
      }

      const limits = await this.getAudienceLimits(c, newCourseId, f.audience);
      if (newMinPlayers < limits.minPlayers || newCapacity > limits.maxPlayers) {
        throw new ApiError(
          422,
          'OUT_OF_COURSE_LIMITS',
          `Số người phải nằm trong giới hạn ${limits.minPlayers}–${limits.maxPlayers} của sân.`,
        );
      }

      const newPurpose = body.purpose !== undefined ? (typeof body.purpose === 'string' ? body.purpose.trim() : '') : f.purpose;
      if (newPurpose !== f.purpose) {
        const ok = await c.query(`SELECT 1 FROM flight_purposes WHERE code = $1 AND is_active = true`, [newPurpose]);
        if (ok.rowCount === 0) throw ApiError.validation([{ field: 'purpose', code: 'INVALID', message: 'Mục đích chơi không hợp lệ.' }]);
      }

      let newDescription = f.description;
      if (body.description !== undefined) {
        if (body.description === null) newDescription = null;
        else if (typeof body.description === 'string' && body.description.trim().length <= 500) {
          newDescription = body.description.trim() || null;
        } else {
          throw ApiError.validation([{ field: 'description', code: 'MAX', message: 'Mô tả tối đa 500 ký tự.' }]);
        }
      }

      const newDeadline =
        body.recruitDeadline !== undefined
          ? typeof body.recruitDeadline === 'string'
            ? new Date(body.recruitDeadline)
            : new Date(NaN)
          : f.recruit_deadline;
      if (Number.isNaN(newDeadline.getTime()) || newDeadline >= newTeeTime) {
        throw ApiError.validation([{ field: 'recruitDeadline', code: 'INVALID', message: 'Hạn tuyển phải trước giờ chơi.' }]);
      }
      if (body.recruitDeadline !== undefined && newDeadline.getTime() <= Date.now()) {
        throw ApiError.validation([{ field: 'recruitDeadline', code: 'TOO_SOON', message: 'Hạn tuyển phải ở tương lai.' }]);
      }

      const oldVnDate = toVnIso(f.tee_time)!.slice(0, 10);
      const newVnDate = toVnIso(newTeeTime)!.slice(0, 10);
      const diffMinutes = Math.abs(newTeeTime.getTime() - f.tee_time.getTime()) / 60000;
      const isImportantChange =
        newCourseId !== f.course_id || oldVnDate !== newVnDate || diffMinutes > rules.importantChangeMinutes;

      const nextScheduleVersion = isImportantChange ? f.schedule_version + 1 : f.schedule_version;
      let nextStatus: FlightStatus = 'recruiting';
      if (acceptedCount + newCompanions >= newMinPlayers) {
        const hasConfirmedReq = !isImportantChange
          ? await c.query(
              `SELECT 1 FROM course_requests WHERE flight_id = $1 AND status = 'confirmed' LIMIT 1`,
              [flightId],
            )
          : null;
        nextStatus = hasConfirmedReq?.rowCount ? 'confirmed' : 'ready';
      }

      const upd = await c.query(
        `UPDATE flights
            SET course_id = $2, tee_time = $3, capacity = $4, min_players = $5,
                companions_count = $6, purpose = $7, description = $8,
                recruit_deadline = $9, schedule_version = $10, status = $11
          WHERE id = $1 AND row_version = $12`,
        [
          flightId,
          newCourseId,
          newTeeTime,
          newCapacity,
          newMinPlayers,
          newCompanions,
          newPurpose,
          newDescription,
          newDeadline,
          nextScheduleVersion,
          nextStatus,
          f.row_version,
        ],
      );
      if (upd.rowCount !== 1) {
        throw new ApiError(409, 'STALE_VERSION', 'Flight vừa bị cập nhật đồng thời, vui lòng thử lại.');
      }

      if (nextStatus === 'confirmed') {
        const declined = await c.query<{ id: string; user_id: string }>(
          `UPDATE flight_members
              SET status = 'declined', decided_at = now(), decided_by = $2
            WHERE flight_id = $1 AND status = 'requested'
           RETURNING id, user_id`,
          [flightId, userId],
        );
        for (const row of declined.rows) {
          await c.query(
            `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
             VALUES ('flight.member_declined', 'flight', $1, $2, 'golfer', $3, $4)`,
            [flightId, userId, JSON.stringify({ memberId: row.id, userId: row.user_id, reason: 'flight_confirmed' }), f.is_test],
          );
        }
      }

      if (isImportantChange) {
        const affected = await c.query<{ id: string; user_id: string }>(
          `UPDATE flight_members SET confirmed_schedule_version = NULL
            WHERE flight_id = $1 AND is_host = false AND status = 'accepted'
           RETURNING id, user_id`,
          [flightId],
        );
        await c.query(
          `UPDATE flight_members SET confirmed_schedule_version = $2
            WHERE flight_id = $1 AND is_host = true`,
          [flightId, nextScheduleVersion],
        );
        const prevConfirmed = await c.query<{ id: string }>(
          `SELECT id FROM course_requests WHERE flight_id = $1 AND status = 'confirmed' LIMIT 1`,
          [flightId],
        );
        if (prevConfirmed.rows[0]) {
          cancelledConfirmedReq = { requestId: prevConfirmed.rows[0].id, courseId: f.course_id };
        }
        await c.query(
          `UPDATE course_requests
              SET status = 'cancelled',
                  revoked_by = CASE WHEN status = 'confirmed' THEN $2 ELSE revoked_by END,
                  revoked_at = CASE WHEN status = 'confirmed' THEN now() ELSE revoked_at END,
                  revoke_reason = CASE WHEN status = 'confirmed' THEN $3 ELSE revoke_reason END
            WHERE flight_id = $1 AND status IN ('pending', 'change_requested', 'confirmed')`,
          [flightId, userId, 'Host đổi lịch Flight'],
        );
        await c.query(
          `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
           VALUES ('flight.schedule_changed', 'flight', $1, $2, 'golfer', $3, $4)`,
          [
            flightId,
            userId,
            JSON.stringify({
              scheduleVersion: nextScheduleVersion,
              affectedUserIds: affected.rows.map((r) => r.user_id),
            }),
            f.is_test,
          ],
        );
        notifySchedule = {
          scheduleVersion: nextScheduleVersion,
          userIds: affected.rows.map((r) => r.user_id).filter((id): id is string => Boolean(id)),
        };
      }

      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.updated', 'flight', $1, $2, 'golfer', $3, $4)`,
        [flightId, userId, JSON.stringify({ importantChange: isImportantChange }), f.is_test],
      );

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    if ((notifySchedule && notifySchedule.userIds.length) || cancelledConfirmedReq) {
      const meta = await this.getFlightMeta(flightId);
      if (notifySchedule && notifySchedule.userIds.length) {
        await this.notifications.dispatchMany(notifySchedule.userIds, {
          type: 'flight_schedule_changed',
          payload: {
            flightId,
            courseName: meta.courseName,
            teeTime: meta.teeTime,
            scheduleVersion: notifySchedule.scheduleVersion,
          },
          channels: ['in_app', 'push', 'email'],
          dedupeKeyPrefix: `flight_schedule:${flightId}:v${notifySchedule.scheduleVersion}`,
        });
      }
      if (cancelledConfirmedReq) {
        const reqInfo = cancelledConfirmedReq as { requestId: string; courseId: string };
        const partnerIds = await this.getCoursePartnerUserIds(reqInfo.courseId);
        if (partnerIds.length) {
          await this.notifications.dispatchMany(partnerIds, {
            type: 'course_request_cancelled_by_host',
            payload: {
              requestId: reqInfo.requestId,
              flightId,
              courseId: reqInfo.courseId,
              courseName: meta.courseName,
              teeTime: meta.teeTime,
            },
            channels: ['in_app', 'email'],
            dedupeKeyPrefix: `cr_host_cancelled:${reqInfo.requestId}`,
          });
        }
      }
    }

    return this.getFlight(flightId, userId);
  }

  async closeRecruitment(flightId: string, userId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{ host_id: string; status: FlightStatus; recruiting_closed: boolean; is_test: boolean }>(
          `SELECT host_id, status, recruiting_closed, is_test FROM flights WHERE id = $1 FOR UPDATE`,
          [flightId],
        )
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id !== userId) throw ApiError.forbidden('Chỉ Host mới được đóng tuyển.');
      if (f.status !== 'recruiting' && f.status !== 'ready') {
        throw new ApiError(409, 'INVALID_STATE', 'Không thể đóng tuyển ở trạng thái hiện tại.', {
          currentStatus: f.status,
        });
      }

      if (!f.recruiting_closed) {
        await c.query(`UPDATE flights SET recruiting_closed = true WHERE id = $1`, [flightId]);
        const declined = await c.query<{ id: string; user_id: string }>(
          `UPDATE flight_members
              SET status = 'declined', decided_at = now(), decided_by = $2
            WHERE flight_id = $1 AND status = 'requested'
           RETURNING id, user_id`,
          [flightId, userId],
        );
        for (const row of declined.rows) {
          await c.query(
            `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
             VALUES ('flight.member_declined', 'flight', $1, $2, 'golfer', $3, $4)`,
            [flightId, userId, JSON.stringify({ memberId: row.id, userId: row.user_id, reason: 'close_recruitment' }), f.is_test],
          );
        }
        await c.query(
          `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, is_test)
           VALUES ('flight.recruitment_closed', 'flight', $1, $2, 'golfer', $3)`,
          [flightId, userId, f.is_test],
        );
      }

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    return this.getFlight(flightId, userId);
  }

  /** Change request #2: Host reopens recruitment when the Flight is confirmed -> recruiting, releasing the course request. */
  async reopenRecruitment(flightId: string, userId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{ host_id: string; status: FlightStatus; is_test: boolean }>(
          `SELECT host_id, status, is_test FROM flights WHERE id = $1 FOR UPDATE`,
          [flightId],
        )
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id !== userId) throw ApiError.forbidden('Chỉ Host mới được mở tuyển lại.');
      if (f.status !== 'confirmed') {
        throw new ApiError(409, 'INVALID_STATE', 'Chỉ mở tuyển lại được khi Flight đang ở trạng thái sân đã xác nhận.', {
          currentStatus: f.status,
        });
      }

      await c.query(
        `UPDATE flights SET status = 'recruiting', below_min_flag = false, recruiting_closed = false WHERE id = $1`,
        [flightId],
      );
      await c.query(
        `UPDATE course_requests
            SET status = 'cancelled',
                revoked_by = $2,
                revoked_at = now(),
                revoke_reason = 'Host mở tuyển lại'
          WHERE flight_id = $1 AND status = 'confirmed'`,
        [flightId, userId],
      );
      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, is_test)
         VALUES ('flight.reopened', 'flight', $1, $2, 'golfer', $3)`,
        [flightId, userId, f.is_test],
      );

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    return this.getFlight(flightId, userId);
  }

  async cancelFlight(flightId: string, userId: string, body: Record<string, unknown>): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (!reason || reason.length > 300) {
      throw ApiError.validation([{ field: 'reason', code: 'REQUIRED', message: 'Vui lòng nhập lý do hủy (tối đa 300 ký tự).' }]);
    }

    let cancelledNotifyIds: string[] = [];
    let cancelledConfirmedReq: { requestId: string; courseId: string } | null = null;
    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{ host_id: string; course_id: string; status: FlightStatus; is_test: boolean }>(
          `SELECT host_id, course_id, status, is_test FROM flights WHERE id = $1 FOR UPDATE`,
          [flightId],
        )
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id !== userId) throw ApiError.forbidden('Chỉ Host mới được hủy Flight.');

      if (f.status === 'cancelled') {
        await c.query('COMMIT');
        return this.getFlight(flightId, userId);
      }
      if (f.status !== 'recruiting' && f.status !== 'ready' && f.status !== 'confirmed') {
        throw new ApiError(409, 'INVALID_STATE', 'Không thể hủy Flight ở trạng thái hiện tại.', {
          currentStatus: f.status,
        });
      }

      const acceptedMembers = await c.query<{ user_id: string | null }>(
        `SELECT user_id FROM flight_members WHERE flight_id = $1 AND is_host = false AND status = 'accepted'`,
        [flightId],
      );
      await c.query(
        `UPDATE flights
            SET status = 'cancelled', below_min_flag = false, cancel_reason = $2,
                cancelled_by = $3, cancelled_at = now()
          WHERE id = $1`,
        [flightId, reason, userId],
      );
      const declined = await c.query<{ id: string; user_id: string }>(
        `UPDATE flight_members
            SET status = 'declined', decided_at = now(), decided_by = $2
          WHERE flight_id = $1 AND status = 'requested'
         RETURNING id, user_id`,
        [flightId, userId],
      );
      cancelledNotifyIds = [
        ...acceptedMembers.rows.map((r) => r.user_id),
        ...declined.rows.map((r) => r.user_id),
      ].filter((id): id is string => Boolean(id));
      for (const row of declined.rows) {
        await c.query(
          `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
           VALUES ('flight.member_declined', 'flight', $1, $2, 'golfer', $3, $4)`,
          [flightId, userId, JSON.stringify({ memberId: row.id, userId: row.user_id, reason: 'flight_cancelled' }), f.is_test],
        );
      }
      const prevConfirmed = await c.query<{ id: string }>(
        `SELECT id FROM course_requests WHERE flight_id = $1 AND status = 'confirmed' LIMIT 1`,
        [flightId],
      );
      if (prevConfirmed.rows[0]) {
        cancelledConfirmedReq = { requestId: prevConfirmed.rows[0].id, courseId: f.course_id };
      }
      await c.query(
        `UPDATE course_requests
            SET status = 'cancelled',
                revoked_by = CASE WHEN status = 'confirmed' THEN $2 ELSE revoked_by END,
                revoked_at = CASE WHEN status = 'confirmed' THEN now() ELSE revoked_at END,
                revoke_reason = CASE WHEN status = 'confirmed' THEN $3 ELSE revoke_reason END
          WHERE flight_id = $1 AND status IN ('pending', 'change_requested', 'confirmed')`,
        [flightId, userId, reason],
      );
      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.cancelled', 'flight', $1, $2, 'golfer', $3::jsonb, $4)`,
        [flightId, userId, JSON.stringify({ reason, cancelledBy: userId, cancelledByRole: 'host' }), f.is_test],
      );

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    if (cancelledNotifyIds.length || cancelledConfirmedReq) {
      const meta = await this.getFlightMeta(flightId);
      if (cancelledNotifyIds.length) {
        await this.notifications.dispatchMany(cancelledNotifyIds, {
          type: 'flight_cancelled',
          payload: { flightId, courseName: meta.courseName, teeTime: meta.teeTime, reason },
          channels: ['in_app', 'push', 'email'],
          dedupeKeyPrefix: `flight_cancelled:${flightId}`,
        });
      }
      if (cancelledConfirmedReq) {
        const reqInfo = cancelledConfirmedReq as { requestId: string; courseId: string };
        const partnerIds = await this.getCoursePartnerUserIds(reqInfo.courseId);
        if (partnerIds.length) {
          await this.notifications.dispatchMany(partnerIds, {
            type: 'course_request_cancelled_by_host',
            payload: {
              requestId: reqInfo.requestId,
              flightId,
              courseId: reqInfo.courseId,
              courseName: meta.courseName,
              teeTime: meta.teeTime,
              reason,
            },
            channels: ['in_app', 'email'],
            dedupeKeyPrefix: `cr_host_cancelled:${reqInfo.requestId}`,
          });
        }
      }
    }

    return this.getFlight(flightId, userId);
  }

  // ------------------------------------------------------------ Members & atomic last-slot approval (Step 4)

  async requestJoin(flightId: string, userId: string, body: Record<string, unknown>): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    let message: string | null = null;
    if (body.message !== undefined && body.message !== null) {
      if (typeof body.message !== 'string' || body.message.trim().length > 300) {
        throw ApiError.validation([{ field: 'message', code: 'MAX', message: 'Lời nhắn tối đa 300 ký tự.' }]);
      }
      message = body.message.trim() || null;
    }

    let joinNotify: { hostId: string; memberId: string } | null = null;
    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{
          id: string;
          host_id: string;
          audience: Audience;
          capacity: number;
          companions_count: number;
          status: FlightStatus;
          recruiting_closed: boolean;
          recruit_deadline: Date;
          is_test: boolean;
        }>(`SELECT id, host_id, audience, capacity, companions_count, status, recruiting_closed, recruit_deadline, is_test FROM flights WHERE id = $1 FOR UPDATE`, [
          flightId,
        ])
      ).rows[0];

      if (!f || f.status === 'draft') throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

      const blocked = await c.query(
        `SELECT 1 FROM blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1) LIMIT 1`,
        [userId, f.host_id],
      );
      if (blocked.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

      if (f.host_id === userId) {
        throw new ApiError(409, 'HOST_CANNOT_JOIN', 'Host không thể tự xin vào Flight của mình.');
      }

      // Error order per conventions section 6: check RECRUITMENT_CLOSED before FLIGHT_FULL.
      const recruitmentClosed =
        f.audience === 'full_group' ||
        f.audience === 'team' ||
        (f.status !== 'recruiting' && f.status !== 'ready') ||
        f.recruiting_closed ||
        f.recruit_deadline.getTime() <= Date.now();
      if (recruitmentClosed) {
        throw new ApiError(409, 'RECRUITMENT_CLOSED', 'Flight đã đóng tuyển, không mở tuyển công khai hoặc quá hạn tuyển.');
      }

      const dailyCount = Number(
        (
          await c.query<{ cnt: string }>(
            `SELECT count(*) AS cnt FROM flight_members WHERE user_id = $1 AND requested_at > now() - interval '1 day'`,
            [userId],
          )
        ).rows[0].cnt,
      );
      if (dailyCount >= MAX_JOIN_REQUESTS_PER_DAY) {
        throw ApiError.rateLimited('Bạn đã gửi quá nhiều yêu cầu xin vào trong ngày, vui lòng thử lại sau.');
      }

      const acceptedCount = Number(
        (
          await c.query<{ cnt: string }>(
            `SELECT count(*) AS cnt FROM flight_members WHERE flight_id = $1 AND status = 'accepted'`,
            [flightId],
          )
        ).rows[0].cnt,
      );
      if (acceptedCount + f.companions_count >= f.capacity) {
        throw new ApiError(409, 'FLIGHT_FULL', 'Flight đã đủ người.');
      }

      let newMemberId: string;
      try {
        const insMem = await c.query<{ id: string }>(
          `INSERT INTO flight_members (flight_id, user_id, status, is_host, message)
           VALUES ($1, $2, 'requested', false, $3)
           RETURNING id`,
          [flightId, userId, message],
        );
        newMemberId = insMem.rows[0].id;
      } catch (err: unknown) {
        if ((err as { code?: string })?.code === '23505') {
          throw new ApiError(409, 'ALREADY_REQUESTED', 'Bạn đã gửi yêu cầu hoặc đã là thành viên của Flight này.');
        }
        throw err;
      }

      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.member_requested', 'flight', $1, $2, 'golfer', $3::jsonb, $4)`,
        [flightId, userId, JSON.stringify({ memberId: newMemberId, userId }), f.is_test],
      );
      joinNotify = { hostId: f.host_id, memberId: newMemberId };
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    if (joinNotify) {
      const info = joinNotify as { hostId: string; memberId: string };
      const meta = await this.getFlightMeta(flightId);
      await this.notifications.dispatch({
        userId: info.hostId,
        type: 'member_requested',
        payload: { flightId, memberId: info.memberId, courseName: meta.courseName, teeTime: meta.teeTime },
        channels: ['in_app', 'push'],
        dedupeKeyPrefix: `member_requested:${flightId}:${info.memberId}`,
      });
    }

    return this.getFlight(flightId, userId);
  }

  async cancelJoinRequest(flightId: string, userId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const fRow = (await c.query<{ is_test: boolean }>(`SELECT is_test FROM flights WHERE id = $1`, [flightId])).rows[0];
      if (!fRow) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

      const m = (
        await c.query<{ id: string }>(
          `SELECT id FROM flight_members WHERE flight_id = $1 AND user_id = $2 AND status = 'requested' FOR UPDATE`,
          [flightId, userId],
        )
      ).rows[0];
      if (!m) {
        throw new ApiError(409, 'INVALID_STATE', 'Không có yêu cầu xin vào đang chờ để hủy.');
      }

      await c.query(`UPDATE flight_members SET status = 'withdrawn' WHERE id = $1`, [m.id]);
      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.join_request_cancelled', 'flight', $1, $2, 'golfer', $3, $4)`,
        [flightId, userId, JSON.stringify({ memberId: m.id }), fRow.is_test],
      );
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    return this.getFlight(flightId, userId);
  }

  /**
   * Host approves a member — atomic in the DB (BR-04, NFR-08):
   * SELECT ... FROM flights WHERE id = $1 FOR UPDATE locks the Flight row before counting accepted,
   * so when several approve requests hit the last slot at once, exactly 1 person is approved.
   */
  async acceptMember(flightId: string, memberId: string, hostId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId) || !isUuid(memberId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu.');

    let acceptedUserId: string | null = null;
    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{
          id: string;
          host_id: string;
          capacity: number;
          min_players: number;
          companions_count: number;
          status: FlightStatus;
          recruiting_closed: boolean;
          recruit_deadline: Date;
          schedule_version: number;
          is_test: boolean;
        }>(
          `SELECT id, host_id, capacity, min_players, companions_count, status,
                  recruiting_closed, recruit_deadline, schedule_version, is_test
             FROM flights WHERE id = $1 FOR UPDATE`,
          [flightId],
        )
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id !== hostId) throw ApiError.forbidden('Chỉ Host mới được duyệt thành viên.');

      const m = (
        await c.query<{ id: string; user_id: string | null; status: MemberStatus }>(
          `SELECT id, user_id, status FROM flight_members WHERE id = $1 AND flight_id = $2 FOR UPDATE`,
          [memberId, flightId],
        )
      ).rows[0];
      if (!m) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thành viên.');

      // Idempotent by status (conventions section 10)
      if (m.status === 'accepted') {
        await c.query('COMMIT');
        return this.getFlight(flightId, hostId);
      }
      if (m.status !== 'requested') {
        throw new ApiError(409, 'INVALID_STATE', 'Yêu cầu này không còn ở trạng thái chờ duyệt.', {
          currentStatus: m.status,
        });
      }

      if (
        (f.status !== 'recruiting' && f.status !== 'ready') ||
        f.recruiting_closed ||
        f.recruit_deadline.getTime() <= Date.now()
      ) {
        throw new ApiError(409, 'RECRUITMENT_CLOSED', 'Flight đã đóng tuyển hoặc quá hạn tuyển.');
      }

      const acceptedCount = Number(
        (
          await c.query<{ cnt: string }>(
            `SELECT count(*) AS cnt FROM flight_members WHERE flight_id = $1 AND status = 'accepted'`,
            [flightId],
          )
        ).rows[0].cnt,
      );
      if (acceptedCount + f.companions_count >= f.capacity) {
        throw new ApiError(409, 'FLIGHT_FULL', 'Flight đã đủ người.');
      }

      await c.query(
        `UPDATE flight_members
            SET status = 'accepted', confirmed_schedule_version = $2, decided_at = now(), decided_by = $3
          WHERE id = $1`,
        [memberId, f.schedule_version, hostId],
      );

      let flightStatusAfter: FlightStatus = f.status;
      const newTotal = acceptedCount + 1 + f.companions_count;
      if (f.status === 'recruiting' && newTotal >= f.min_players) {
        const hasConfirmedReq = await c.query(
          `SELECT 1 FROM course_requests WHERE flight_id = $1 AND status = 'confirmed' LIMIT 1`,
          [flightId],
        );
        const nextStatus: FlightStatus = hasConfirmedReq.rowCount ? 'confirmed' : 'ready';
        flightStatusAfter = nextStatus;
        await c.query(`UPDATE flights SET status = $2 WHERE id = $1`, [flightId, nextStatus]);
        await c.query(
          `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
           VALUES ($1, 'flight', $2, $3, 'golfer', $4::jsonb, $5)`,
          [
            nextStatus === 'confirmed' ? 'flight.confirmed' : 'flight.ready',
            flightId,
            hostId,
            JSON.stringify({ acceptedCount: acceptedCount + 1, companionsCount: f.companions_count, minPlayers: f.min_players }),
            f.is_test,
          ],
        );
        if (nextStatus === 'confirmed') {
          const declined = await c.query<{ id: string; user_id: string }>(
            `UPDATE flight_members
                SET status = 'declined', decided_at = now(), decided_by = $2
              WHERE flight_id = $1 AND status = 'requested'
             RETURNING id, user_id`,
            [flightId, hostId],
          );
          for (const row of declined.rows) {
            await c.query(
              `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
               VALUES ('flight.member_declined', 'flight', $1, $2, 'golfer', $3, $4)`,
              [flightId, hostId, JSON.stringify({ memberId: row.id, userId: row.user_id, reason: 'flight_confirmed' }), f.is_test],
            );
          }
        }
      }

      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.member_accepted', 'flight', $1, $2, 'golfer', $3, $4)`,
        [
          flightId,
          hostId,
          JSON.stringify({
            memberId,
            userId: m.user_id,
            acceptedCount: acceptedCount + 1,
            capacity: f.capacity,
            flightStatusAfter,
          }),
          f.is_test,
        ],
      );
      acceptedUserId = m.user_id;

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    if (acceptedUserId) {
      const meta = await this.getFlightMeta(flightId);
      await this.notifications.dispatch({
        userId: acceptedUserId,
        type: 'member_accepted',
        payload: { flightId, memberId, courseName: meta.courseName, teeTime: meta.teeTime },
        channels: ['in_app', 'push', 'email'],
        dedupeKeyPrefix: `member_accepted:${flightId}:${memberId}`,
      });
    }

    return this.getFlight(flightId, hostId);
  }

  async declineMember(flightId: string, memberId: string, hostId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId) || !isUuid(memberId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu.');

    let declinedUserId: string | null = null;
    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{ host_id: string; is_test: boolean }>(
          `SELECT host_id, is_test FROM flights WHERE id = $1 FOR UPDATE`,
          [flightId],
        )
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id !== hostId) throw ApiError.forbidden('Chỉ Host mới được từ chối yêu cầu.');

      const m = (
        await c.query<{ id: string; user_id: string | null; status: MemberStatus }>(
          `SELECT id, user_id, status FROM flight_members WHERE id = $1 AND flight_id = $2 FOR UPDATE`,
          [memberId, flightId],
        )
      ).rows[0];
      if (!m) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thành viên.');

      if (m.status === 'declined') {
        await c.query('COMMIT');
        return this.getFlight(flightId, hostId);
      }
      if (m.status !== 'requested') {
        throw new ApiError(409, 'INVALID_STATE', 'Chỉ từ chối được yêu cầu đang chờ duyệt.', {
          currentStatus: m.status,
        });
      }

      await c.query(
        `UPDATE flight_members SET status = 'declined', decided_at = now(), decided_by = $2 WHERE id = $1`,
        [memberId, hostId],
      );
      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.member_declined', 'flight', $1, $2, 'golfer', $3, $4)`,
        [flightId, hostId, JSON.stringify({ memberId }), f.is_test],
      );
      declinedUserId = m.user_id;

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    if (declinedUserId) {
      const meta = await this.getFlightMeta(flightId);
      await this.notifications.dispatch({
        userId: declinedUserId,
        type: 'member_declined',
        payload: { flightId, memberId, courseName: meta.courseName, teeTime: meta.teeTime },
        channels: ['in_app', 'push'],
        dedupeKeyPrefix: `member_declined:${flightId}:${memberId}`,
      });
    }

    return this.getFlight(flightId, hostId);
  }

  async withdrawFromFlight(flightId: string, userId: string, body: Record<string, unknown>): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    let reason: string | null = null;
    if (body.reason !== undefined && body.reason !== null) {
      if (typeof body.reason !== 'string' || body.reason.trim().length > 300) {
        throw ApiError.validation([{ field: 'reason', code: 'MAX', message: 'Lý do rút tối đa 300 ký tự.' }]);
      }
      reason = body.reason.trim() || null;
    }

    let withdrawNotify: { hostId: string; memberId: string; belowMin: boolean } | null = null;
    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{
          host_id: string;
          min_players: number;
          companions_count: number;
          status: FlightStatus;
          is_test: boolean;
        }>(`SELECT host_id, min_players, companions_count, status, is_test FROM flights WHERE id = $1 FOR UPDATE`, [
          flightId,
        ])
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id === userId) {
        throw new ApiError(409, 'INVALID_STATE', 'Host không thể rút khỏi Flight, vui lòng hủy Flight.');
      }
      if (f.status !== 'recruiting' && f.status !== 'ready' && f.status !== 'confirmed') {
        throw new ApiError(409, 'INVALID_STATE', 'Không thể rút ở trạng thái hiện tại.', { currentStatus: f.status });
      }

      const m = (
        await c.query<{ id: string }>(
          `SELECT id FROM flight_members WHERE flight_id = $1 AND user_id = $2 AND status = 'accepted' FOR UPDATE`,
          [flightId, userId],
        )
      ).rows[0];
      if (!m) {
        throw new ApiError(409, 'INVALID_STATE', 'Bạn không phải thành viên đã duyệt của Flight này.');
      }

      await c.query(`UPDATE flight_members SET status = 'withdrawn', withdraw_reason = $2 WHERE id = $1`, [
        m.id,
        reason,
      ]);

      const remainingAccepted = Number(
        (
          await c.query<{ cnt: string }>(
            `SELECT count(*) AS cnt FROM flight_members WHERE flight_id = $1 AND status = 'accepted'`,
            [flightId],
          )
        ).rows[0].cnt,
      );
      const remainingTotal = remainingAccepted + f.companions_count;

      if (remainingTotal < f.min_players) {
        if (f.status === 'ready') {
          await c.query(`UPDATE flights SET status = 'recruiting' WHERE id = $1`, [flightId]);
        } else if (f.status === 'confirmed') {
          // PO decided 04/12/2026 (schema-mapping.md): keep confirmed + set below_min_flag so the Host decides.
          await c.query(`UPDATE flights SET below_min_flag = true WHERE id = $1`, [flightId]);
          await c.query(
            `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
             VALUES ('flight.below_minimum', 'flight', $1, $2, 'golfer', $3, $4)`,
            [flightId, userId, JSON.stringify({ remainingTotal, minPlayers: f.min_players }), f.is_test],
          );
        }
      }

      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('flight.member_withdrawn', 'flight', $1, $2, 'golfer', $3::jsonb, $4)`,
        [flightId, userId, JSON.stringify({ memberId: m.id, reason: reason ?? null }), f.is_test],
      );
      withdrawNotify = {
        hostId: f.host_id,
        memberId: m.id,
        belowMin: remainingTotal < f.min_players,
      };

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    if (withdrawNotify) {
      const info = withdrawNotify as { hostId: string; memberId: string; belowMin: boolean };
      const meta = await this.getFlightMeta(flightId);
      await this.notifications.dispatch({
        userId: info.hostId,
        type: 'member_withdrawn',
        payload: {
          flightId,
          memberId: info.memberId,
          belowMin: info.belowMin,
          courseName: meta.courseName,
          teeTime: meta.teeTime,
        },
        channels: ['in_app', 'push', 'email'],
        dedupeKeyPrefix: `member_withdrawn:${flightId}:${info.memberId}`,
      });
    }

    return this.getFlight(flightId, userId);
  }

  async recordAttendance(
    flightId: string,
    userId: string,
    body: Record<string, unknown>,
  ): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    const rawItems = Array.isArray(body.items) ? body.items : null;
    if (!rawItems || rawItems.length === 0) {
      throw ApiError.validation([
        { field: 'items', code: 'REQUIRED', message: 'Danh sách điểm danh không được để trống.' },
      ]);
    }

    const parsedItems: Array<{ memberId: string; status: 'attended' | 'no_show' }> = [];
    const seenIds = new Set<string>();
    const fieldErrors: FieldError[] = [];

    for (let i = 0; i < rawItems.length; i++) {
      const raw = rawItems[i] as Record<string, unknown> | null;
      const memberId = typeof raw?.memberId === 'string' ? raw.memberId.trim() : '';
      const status = raw?.status;
      if (!isUuid(memberId)) {
        fieldErrors.push({
          field: `items[${i}].memberId`,
          code: 'INVALID_UUID',
          message: 'memberId không hợp lệ.',
        });
      } else if (seenIds.has(memberId)) {
        fieldErrors.push({
          field: `items[${i}].memberId`,
          code: 'DUPLICATE',
          message: 'Trùng memberId trong danh sách điểm danh.',
        });
      } else {
        seenIds.add(memberId);
      }

      if (status !== 'attended' && status !== 'no_show') {
        fieldErrors.push({
          field: `items[${i}].status`,
          code: 'INVALID_ENUM',
          message: 'Trạng thái phải là attended hoặc no_show.',
        });
      }

      if (isUuid(memberId) && (status === 'attended' || status === 'no_show')) {
        parsedItems.push({ memberId, status });
      }
    }
    if (fieldErrors.length) throw ApiError.validation(fieldErrors);

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{
          id: string;
          host_id: string;
          status: FlightStatus;
          tee_time: Date;
          attendance_recorded_at: Date | null;
          is_test: boolean;
        }>(
          `SELECT id, host_id, status, tee_time, attendance_recorded_at, is_test
             FROM flights
            WHERE id = $1
            FOR UPDATE`,
          [flightId],
        )
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

      const blocked = await c.query(
        `SELECT 1 FROM blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1) LIMIT 1`,
        [userId, f.host_id],
      );
      if (blocked.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');
      if (f.host_id !== userId) {
        throw new ApiError(403, 'FORBIDDEN', 'Chỉ Host mới được ghi nhận đã chơi.');
      }

      if (f.status !== 'confirmed' && f.status !== 'ready' && f.status !== 'completed') {
        throw new ApiError(409, 'INVALID_STATE', 'Chỉ Flight đủ người hoặc đã xác nhận mới được ghi nhận đã chơi.', {
          currentStatus: f.status,
        });
      }
      if (f.tee_time.getTime() > Date.now()) {
        throw new ApiError(409, 'INVALID_STATE', 'Chưa tới giờ chơi, chưa thể ghi nhận đã chơi.', {
          currentStatus: f.status,
        });
      }
      if (
        f.status === 'completed' &&
        f.attendance_recorded_at !== null &&
        Date.now() - f.attendance_recorded_at.getTime() > ATTENDANCE_EDIT_WINDOW_MS
      ) {
        throw new ApiError(409, 'INVALID_STATE', 'Đã quá thời hạn 7 ngày để sửa ghi nhận đã chơi.', {
          currentStatus: f.status,
        });
      }

      const eligibleRes = await c.query<{ id: string; user_id: string | null }>(
        `SELECT id, user_id
           FROM flight_members
          WHERE flight_id = $1 AND status IN ('accepted', 'attended', 'no_show')`,
        [flightId],
      );
      const eligibleIds = new Set(eligibleRes.rows.map((r) => r.id));

      if (parsedItems.length !== eligibleIds.size || parsedItems.some((i) => !eligibleIds.has(i.memberId))) {
        throw ApiError.validation([
          {
            field: 'items',
            code: 'MISMATCH_MEMBERS',
            message: 'Danh sách phải gồm đủ tất cả thành viên đã được duyệt (kể cả Host).',
          },
        ]);
      }

      const isFirstRecord = f.status !== 'completed';
      let attendedCount = 0;
      let noShowCount = 0;
      for (const item of parsedItems) {
        if (item.status === 'attended') attendedCount++;
        else noShowCount++;

        await c.query(
          `UPDATE flight_members
              SET status = $2,
                  attendance_by = $3,
                  attendance_at = COALESCE(attendance_at, now())
            WHERE id = $1`,
          [item.memberId, item.status, userId],
        );

        if (isFirstRecord) {
          await c.query(
            `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
             VALUES ($1, 'flight', $2, $3, 'golfer', $4::jsonb, $5)`,
            [
              item.status === 'attended' ? 'member.attended' : 'member.no_show',
              flightId,
              userId,
              JSON.stringify({
                flightId,
                memberId: item.memberId,
                recordedBy: userId,
                recordedByRole: 'host',
              }),
              f.is_test,
            ],
          );
        }
      }

      const nobodyPlayed = attendedCount === 0;
      await c.query(
        `UPDATE flights
            SET status = 'completed',
                nobody_played_flag = $2,
                attendance_recorded_by = COALESCE(attendance_recorded_by, $3),
                attendance_recorded_at = COALESCE(attendance_recorded_at, now())
          WHERE id = $1`,
        [flightId, nobodyPlayed, userId],
      );

      if (isFirstRecord) {
        const cancelledReqs = await c.query<{ id: string }>(
          `UPDATE course_requests
              SET status = 'cancelled'
            WHERE flight_id = $1 AND status IN ('pending', 'change_requested')
            RETURNING id`,
          [flightId],
        );
        for (const reqRow of cancelledReqs.rows) {
          await c.query(
            `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
             VALUES ('course_request.cancelled', 'course_request', $1, $2, 'golfer', $3::jsonb, $4)`,
            [reqRow.id, userId, JSON.stringify({ flightId, reason: 'flight_completed' }), f.is_test],
          );
        }
      }

      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ($1, 'flight', $2, $3, 'golfer', $4::jsonb, $5)`,
        [
          isFirstRecord ? 'flight.completed' : 'flight.attendance_updated',
          flightId,
          userId,
          JSON.stringify({
            flightId,
            attendedCount,
            noShowCount,
            nobodyPlayed,
            completedBy: userId,
          }),
          f.is_test,
        ],
      );

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    return this.getFlight(flightId, userId);
  }

  // ------------------------------------------------------------ Schedule reconfirmation (BR-08, A11)

  async reconfirmSchedule(flightId: string, userId: string): Promise<FlightDetailDto> {
    if (!isUuid(flightId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const f = (
        await c.query<{
          id: string;
          host_id: string;
          status: FlightStatus;
          schedule_version: number;
          is_test: boolean;
        }>(
          `SELECT id, host_id, status, schedule_version, is_test
             FROM flights
            WHERE id = $1
            FOR UPDATE`,
          [flightId],
        )
      ).rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

      const blocked = await c.query(
        `SELECT 1 FROM blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1) LIMIT 1`,
        [userId, f.host_id],
      );
      if (blocked.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight.');

      if (f.status !== 'recruiting' && f.status !== 'ready' && f.status !== 'confirmed') {
        throw new ApiError(409, 'INVALID_STATE', 'Không thể xác nhận lại lịch ở trạng thái hiện tại.', {
          currentStatus: f.status,
        });
      }

      const m = (
        await c.query<{ id: string; is_host: boolean; status: MemberStatus; confirmed_schedule_version: number | null }>(
          `SELECT id, is_host, status, confirmed_schedule_version
             FROM flight_members
            WHERE flight_id = $1 AND user_id = $2 AND status = 'accepted'
            FOR UPDATE`,
          [flightId, userId],
        )
      ).rows[0];
      if (!m || m.is_host || m.confirmed_schedule_version === f.schedule_version) {
        throw new ApiError(409, 'INVALID_STATE', 'Bạn không có thay đổi lịch nào cần xác nhận lại.', {
          currentStatus: f.status,
        });
      }

      await c.query(
        `UPDATE flight_members
            SET confirmed_schedule_version = $2
          WHERE id = $1`,
        [m.id, f.schedule_version],
      );

      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('member.reconfirmed', 'flight', $1, $2, 'golfer', $3::jsonb, $4)`,
        [flightId, userId, JSON.stringify({ memberId: m.id, scheduleVersion: f.schedule_version }), f.is_test],
      );

      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }

    return this.getFlight(flightId, userId);
  }

  // ------------------------------------------------------------ My Trips (S6, GET /v1/me/trips)

  async listMyTrips(
    userId: string,
    query: { tab?: string; page?: string; pageSize?: string },
  ): Promise<{ page: number; pageSize: number; total: number; needsActionCount: number; items: TripDto[] }> {
    const tab = query.tab as TripTab | undefined;
    if (tab !== 'upcoming' && tab !== 'played' && tab !== 'cancelled') {
      throw ApiError.validation([
        { field: 'tab', code: 'INVALID_ENUM', message: 'Tham số tab phải là upcoming, played hoặc cancelled.' },
      ]);
    }
    const { page, pageSize, offset } = parsePagination(query);

    let tabWhere: string;
    let orderBy: string;
    if (tab === 'upcoming') {
      tabWhere = `f.status <> 'cancelled' AND f.status <> 'completed' AND f.tee_time > now()
                  AND fm.member_status IN ('accepted', 'requested')`;
      orderBy = `f.tee_time ASC, f.id ASC`;
    } else if (tab === 'played') {
      tabWhere = `f.status <> 'cancelled' AND (f.status = 'completed' OR f.tee_time <= now())
                  AND fm.member_status IN ('accepted', 'attended', 'no_show')`;
      orderBy = `f.tee_time DESC, f.id DESC`;
    } else {
      tabWhere = `(f.status = 'cancelled' OR fm.member_status IN ('withdrawn', 'declined')
                  OR (fm.member_status = 'requested' AND f.tee_time <= now()))`;
      orderBy = `f.tee_time DESC, f.id DESC`;
    }

    const latestMemberCte = `
      WITH my_latest AS (
        SELECT DISTINCT ON (flight_id)
               flight_id, id AS member_id, status AS member_status, is_host, confirmed_schedule_version, requested_at
          FROM flight_members
         WHERE user_id = $1
         ORDER BY flight_id,
                  CASE status
                    WHEN 'accepted' THEN 0
                    WHEN 'attended' THEN 1
                    WHEN 'no_show' THEN 2
                    WHEN 'requested' THEN 3
                    WHEN 'withdrawn' THEN 4
                    WHEN 'declined' THEN 5
                  END ASC,
                  requested_at DESC
      )
    `;

    const [countRes, needsRes, rowsRes] = await Promise.all([
      this.db.pool.query<{ total: number }>(
        `${latestMemberCte}
         SELECT count(*)::int AS total
           FROM my_latest fm
           JOIN flights f ON f.id = fm.flight_id
          WHERE ${tabWhere}`,
        [userId],
      ),
      this.db.pool.query<{ cnt: number }>(
        `${latestMemberCte}
         SELECT count(*)::int AS cnt
           FROM my_latest fm
           JOIN flights f ON f.id = fm.flight_id
           LEFT JOIN LATERAL (
             SELECT status FROM course_requests cr
              WHERE cr.flight_id = f.id
              ORDER BY cr.created_at DESC
              LIMIT 1
           ) cr ON true
          WHERE (
            (fm.is_host AND cr.status = 'change_requested' AND f.status IN ('recruiting', 'ready', 'confirmed'))
            OR (NOT fm.is_host AND fm.member_status = 'accepted'
                AND f.status IN ('recruiting', 'ready', 'confirmed')
                AND fm.confirmed_schedule_version IS DISTINCT FROM f.schedule_version)
            OR (fm.is_host AND f.status IN ('confirmed', 'ready')
                AND f.tee_time <= now() AND f.attendance_recorded_at IS NULL)
          )`,
        [userId],
      ),
      this.db.pool.query<
        FlightSummaryRow & {
          cancel_reason: string | null;
          attendance_recorded_at: Date | null;
          att_id: string | null;
          att_name: string | null;
          att_avatar: string | null;
          my_member_status: MemberStatus;
          my_is_host: boolean;
          my_confirmed_schedule_version: number | null;
          schedule_version: number;
        }
      >(
        `${latestMemberCte}
         SELECT f.id, f.tee_time, f.audience, f.capacity, f.min_players, f.companions_count,
                f.status, f.below_min_flag, f.recruit_deadline, f.cancel_reason, f.attendance_recorded_at,
                f.schedule_version,
                c.id AS course_id, c.name AS course_name,
                a.id AS area_id, a.name AS area_name, a.city AS area_city,
                h.id AS host_id, h.display_name AS host_name, h.avatar_url AS host_avatar,
                att.id AS att_id, att.display_name AS att_name, att.avatar_url AS att_avatar,
                (SELECT count(*) FROM flight_members m2 WHERE m2.flight_id = f.id AND m2.status = 'accepted') AS accepted_count,
                cr.status AS course_request_status,
                fm.member_status AS viewer_member_status,
                fm.member_status AS my_member_status,
                fm.is_host AS my_is_host,
                fm.confirmed_schedule_version AS my_confirmed_schedule_version
           FROM my_latest fm
           JOIN flights f ON f.id = fm.flight_id
           JOIN courses c ON c.id = f.course_id
           JOIN areas a ON a.id = c.area_id
           JOIN users h ON h.id = f.host_id
           LEFT JOIN users att ON att.id = f.attendance_recorded_by
           LEFT JOIN LATERAL (
             SELECT status FROM course_requests cr2
              WHERE cr2.flight_id = f.id
              ORDER BY cr2.created_at DESC
              LIMIT 1
           ) cr ON true
          WHERE ${tabWhere}
          ORDER BY ${orderBy}
          LIMIT $2 OFFSET $3`,
        [userId, pageSize, offset],
      ),
    ]);

    const nowMs = Date.now();
    const items: TripDto[] = rowsRes.rows.map((r) => {
      const summary = mapFlightSummary(r, userId);
      const isActive = r.status === 'recruiting' || r.status === 'ready' || r.status === 'confirmed';
      let needsAction: TripNeedsAction | null = null;
      if (r.my_is_host && isActive && r.course_request_status === 'change_requested') {
        needsAction = 'course_change_proposed';
      } else if (
        !r.my_is_host &&
        isActive &&
        r.my_member_status === 'accepted' &&
        r.my_confirmed_schedule_version !== r.schedule_version
      ) {
        needsAction = 'reconfirm_change';
      } else if (
        r.my_is_host &&
        (r.status === 'confirmed' || r.status === 'ready') &&
        r.tee_time.getTime() <= nowMs &&
        r.attendance_recorded_at === null
      ) {
        needsAction = 'record_attendance';
      }

      return {
        flight: {
          ...summary,
          cancelReason: r.cancel_reason,
          attendanceRecordedBy: r.att_id
            ? { id: r.att_id, displayName: r.att_name!, avatarUrl: r.att_avatar }
            : null,
          attendanceRecordedAt: toVnIso(r.attendance_recorded_at),
        },
        myRole: r.my_is_host ? 'host' : 'member',
        myMemberStatus: r.my_member_status,
        needsAction,
      };
    });

    return {
      page,
      pageSize,
      total: countRes.rows[0]?.total ?? 0,
      needsActionCount: needsRes.rows[0]?.cnt ?? 0,
      items,
    };
  }
}
