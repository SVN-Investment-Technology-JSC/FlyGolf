import { Injectable } from '@nestjs/common';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { DbService } from '../database/db.service';
import {
  AreaDto,
  Audience,
  AudienceConfigDto,
  CourseDetailDto,
  CourseOperatingStatus,
  CourseSummaryDto,
  DataSource,
  MaintenanceNoticeDto,
  MVP_AUDIENCES,
  OPERATING_STATUSES,
  OpeningHoursDto,
} from './dto/courses.dto';

interface CourseSummaryRow {
  id: string;
  name: string;
  address: string;
  holes: number;
  operating_status: CourseOperatingStatus;
  status_updated_at: Date;
  area_id: string;
  area_name: string;
  area_city: string;
  cover_photo_url: string | null;
  maintenance_active: boolean;
  partner_verified: boolean;
  price_from_vnd: string | number | null;
  price_updated_at: Date | null;
  price_source: DataSource | null;
}

interface CourseDetailRow extends CourseSummaryRow {
  latitude: string | number;
  longitude: string | number;
  contact_phone: string | null;
  status_source: DataSource;
  status_note: string | null;
}

function mapSummary(r: CourseSummaryRow): CourseSummaryDto {
  return {
    id: r.id,
    name: r.name,
    area: { id: r.area_id, name: r.area_name, city: r.area_city },
    address: r.address,
    holes: r.holes,
    coverPhotoUrl: r.cover_photo_url,
    operatingStatus: r.operating_status,
    statusUpdatedAt: toVnIso(r.status_updated_at)!,
    maintenanceActive: r.maintenance_active,
    partnerVerified: r.partner_verified,
    priceFromVnd: r.price_from_vnd === null ? null : Number(r.price_from_vnd),
    priceUpdatedAt: toVnIso(r.price_updated_at),
    priceSource: r.price_source,
  };
}

@Injectable()
export class CoursesService {
  constructor(private readonly db: DbService) {}

  // ------------------------------------------------------------ Danh bạ công khai (đã đăng nhập)

  async listAreas(includeAll = false): Promise<{ items: AreaDto[] }> {
    const sql = includeAll
      ? `SELECT a.id, a.name, a.city, a.sort_order
           FROM areas a
          WHERE a.is_active = true
          ORDER BY a.sort_order ASC, a.name ASC`
      : `SELECT DISTINCT a.id, a.name, a.city, a.sort_order
           FROM areas a
           JOIN courses c ON c.area_id = a.id
          WHERE a.is_active = true AND c.status = 'published'
          ORDER BY a.sort_order ASC, a.name ASC`;
    const { rows } = await this.db.pool.query<AreaDto>(sql);
    return { items: rows.map((r) => ({ id: r.id, name: r.name, city: r.city })) };
  }

  async listCourses(query: { q?: unknown; areaId?: unknown; page?: unknown; pageSize?: unknown }) {
    const { page, pageSize, offset } = parsePagination(query);
    const errors: FieldError[] = [];

    let qStr: string | null = null;
    if (query.q !== undefined && query.q !== '') {
      if (typeof query.q !== 'string' || query.q.trim().length > 100) {
        errors.push({ field: 'q', code: 'INVALID', message: 'Từ khóa tìm kiếm tối đa 100 ký tự.' });
      } else {
        qStr = query.q.trim();
      }
    }

    let areaId: string | null = null;
    if (query.areaId !== undefined && query.areaId !== '') {
      if (!isUuid(query.areaId)) {
        errors.push({ field: 'areaId', code: 'INVALID', message: 'areaId không đúng định dạng UUID.' });
      } else {
        areaId = query.areaId;
      }
    }

    if (errors.length) throw ApiError.validation(errors);

    const conditions = [`c.status = 'published'`];
    const params: unknown[] = [];
    if (qStr) {
      params.push(`%${qStr}%`);
      conditions.push(`lower(f_unaccent(c.name)) LIKE lower(f_unaccent($${params.length}))`);
    }
    if (areaId) {
      params.push(areaId);
      conditions.push(`c.area_id = $${params.length}`);
    }

    const where = conditions.join(' AND ');
    const countRes = await this.db.pool.query<{ total: string }>(
      `SELECT count(*) AS total FROM courses c WHERE ${where}`,
      params,
    );
    const total = Number(countRes.rows[0].total);

    params.push(pageSize, offset);
    const limitIdx = params.length - 1;
    const offsetIdx = params.length;

    const { rows } = await this.db.pool.query<CourseSummaryRow>(
      `SELECT c.id, c.name, c.address, c.holes, c.operating_status, c.status_updated_at,
              a.id AS area_id, a.name AS area_name, a.city AS area_city,
              (SELECT cp.url FROM course_photos cp WHERE cp.course_id = c.id ORDER BY cp.sort_order ASC LIMIT 1) AS cover_photo_url,
              EXISTS (
                SELECT 1 FROM course_notices cn
                 WHERE cn.course_id = c.id
                   AND (cn.ends_at IS NULL OR cn.ends_at >= now())
                   AND cn.starts_at <= now() + interval '7 days'
              ) AS maintenance_active,
              EXISTS (
                SELECT 1 FROM course_permissions perm
                 WHERE perm.course_id = c.id AND perm.revoked_at IS NULL
              ) AS partner_verified,
              lp.reference_price_per_person_vnd AS price_from_vnd,
              lp.updated_at AS price_updated_at,
              lp.source AS price_source
         FROM courses c
         JOIN areas a ON a.id = c.area_id
         LEFT JOIN LATERAL (
           SELECT ac.reference_price_per_person_vnd, ac.updated_at, ac.source
             FROM audience_configs ac
            WHERE ac.course_id = c.id
              AND ac.audience = ANY($${params.length + 1}::text[])
              AND ac.reference_price_per_person_vnd IS NOT NULL
            ORDER BY ac.reference_price_per_person_vnd ASC
            LIMIT 1
         ) lp ON true
        WHERE ${where}
        ORDER BY c.name ASC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, MVP_AUDIENCES],
    );

    return { items: rows.map(mapSummary), page, pageSize, total };
  }

  async getCourse(courseId: string): Promise<CourseDetailDto> {
    if (!isUuid(courseId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

    const { rows } = await this.db.pool.query<CourseDetailRow>(
      `SELECT c.id, c.name, c.address, c.holes, c.latitude, c.longitude, c.contact_phone,
              c.operating_status, c.status_updated_at, c.status_source, c.status_note,
              a.id AS area_id, a.name AS area_name, a.city AS area_city,
              (SELECT cp.url FROM course_photos cp WHERE cp.course_id = c.id ORDER BY cp.sort_order ASC LIMIT 1) AS cover_photo_url,
              EXISTS (
                SELECT 1 FROM course_notices cn
                 WHERE cn.course_id = c.id
                   AND (cn.ends_at IS NULL OR cn.ends_at >= now())
                   AND cn.starts_at <= now() + interval '7 days'
              ) AS maintenance_active,
              EXISTS (
                SELECT 1 FROM course_permissions perm
                 WHERE perm.course_id = c.id AND perm.revoked_at IS NULL
              ) AS partner_verified,
              lp.reference_price_per_person_vnd AS price_from_vnd,
              lp.updated_at AS price_updated_at,
              lp.source AS price_source
         FROM courses c
         JOIN areas a ON a.id = c.area_id
         LEFT JOIN LATERAL (
           SELECT ac.reference_price_per_person_vnd, ac.updated_at, ac.source
             FROM audience_configs ac
            WHERE ac.course_id = c.id
              AND ac.audience = ANY($2::text[])
              AND ac.reference_price_per_person_vnd IS NOT NULL
            ORDER BY ac.reference_price_per_person_vnd ASC
            LIMIT 1
         ) lp ON true
        WHERE c.id = $1 AND c.status = 'published'`,
      [courseId, MVP_AUDIENCES],
    );
    const course = rows[0];
    if (!course) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

    const [photosRes, windowsRes, noticesRes, configsRes] = await Promise.all([
      this.db.pool.query<{ url: string }>(
        `SELECT url FROM course_photos WHERE course_id = $1 ORDER BY sort_order ASC`,
        [courseId],
      ),
      this.db.pool.query<{ kind: 'opening' | 'intake'; weekdays: number[]; opens_at: string; closes_at: string }>(
        `SELECT kind, weekdays, to_char(opens_at, 'HH24:MI') AS opens_at, to_char(closes_at, 'HH24:MI') AS closes_at
           FROM course_time_windows WHERE course_id = $1 ORDER BY kind ASC, opens_at ASC`,
        [courseId],
      ),
      this.db.pool.query<{ id: string; title: string; message: string; starts_at: Date; ends_at: Date | null }>(
        `SELECT id, title, message, starts_at, ends_at
           FROM course_notices
          WHERE course_id = $1 AND (ends_at IS NULL OR ends_at >= now())
          ORDER BY starts_at ASC`,
        [courseId],
      ),
      this.db.pool.query<{
        audience: Audience;
        min_players: number;
        max_players: number;
        eligibility_text: string | null;
        reference_price_per_person_vnd: string | number | null;
        cancellation_policy_text: string | null;
        updated_at: Date;
        source: DataSource;
      }>(
        `SELECT DISTINCT ON (audience)
                audience, min_players, max_players, eligibility_text,
                reference_price_per_person_vnd, cancellation_policy_text, updated_at, source
           FROM audience_configs
          WHERE (course_id = $1 OR course_id IS NULL) AND audience = ANY($2::text[])
          ORDER BY audience ASC, (course_id IS NULL) ASC`,
        [courseId, MVP_AUDIENCES],
      ),
    ]);

    const openingHours: OpeningHoursDto[] = [];
    const intakeWindows: OpeningHoursDto[] = [];
    for (const w of windowsRes.rows) {
      const item: OpeningHoursDto = {
        weekdays: w.weekdays.map(Number),
        opensAt: w.opens_at,
        closesAt: w.closes_at,
      };
      if (w.kind === 'opening') openingHours.push(item);
      else intakeWindows.push(item);
    }

    const maintenanceNotices: MaintenanceNoticeDto[] = noticesRes.rows.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      startsAt: toVnIso(n.starts_at)!,
      endsAt: toVnIso(n.ends_at),
    }));

    const audienceConfigs: AudienceConfigDto[] = configsRes.rows.map((c) => ({
      audience: c.audience,
      minPlayers: c.min_players,
      maxPlayers: c.max_players,
      eligibilityText: c.eligibility_text,
      referencePricePerPersonVnd:
        c.reference_price_per_person_vnd === null ? null : Number(c.reference_price_per_person_vnd),
      cancellationPolicyText: c.cancellation_policy_text,
      updatedAt: toVnIso(c.updated_at)!,
      source: c.source,
    }));

    return {
      ...mapSummary(course),
      photos: photosRes.rows.map((p) => p.url),
      latitude: Number(course.latitude),
      longitude: Number(course.longitude),
      contactPhone: course.contact_phone,
      openingHours,
      intakeWindows,
      statusSource: course.status_source,
      statusNote: course.status_note,
      maintenanceNotices,
      audienceConfigs,
    };
  }

  // ------------------------------------------------------------ Quyền theo sân & thao tác của Đối tác

  async hasCoursePermission(userId: string, courseId: string): Promise<boolean> {
    if (!isUuid(courseId)) return false;
    const { rowCount } = await this.db.pool.query(
      `SELECT 1 FROM course_permissions WHERE course_id = $1 AND user_id = $2 AND revoked_at IS NULL LIMIT 1`,
      [courseId, userId],
    );
    return (rowCount ?? 0) > 0;
  }

  async listPartnerCourses(userId: string) {
    const { rows } = await this.db.pool.query<{
      id: string;
      name: string;
      address: string;
      status: string;
      operating_status: CourseOperatingStatus;
      status_updated_at: Date;
      status_source: DataSource;
      status_note: string | null;
      permission_role: 'owner' | 'staff';
      granted_at: Date;
    }>(
      `SELECT c.id, c.name, c.address, c.status, c.operating_status, c.status_updated_at,
              c.status_source, c.status_note, p.role AS permission_role, p.granted_at
         FROM course_permissions p
         JOIN courses c ON c.id = p.course_id
        WHERE p.user_id = $1 AND p.revoked_at IS NULL
        ORDER BY c.name ASC`,
      [userId],
    );
    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        address: r.address,
        publishStatus: r.status,
        operatingStatus: r.operating_status,
        statusUpdatedAt: toVnIso(r.status_updated_at)!,
        statusSource: r.status_source,
        statusNote: r.status_note,
        permissionRole: r.permission_role,
        grantedAt: toVnIso(r.granted_at)!,
      })),
    };
  }

  async updateOperatingStatus(
    courseId: string,
    actorId: string,
    body: { operatingStatus?: unknown; statusNote?: unknown },
  ) {
    const errors: FieldError[] = [];
    if (
      typeof body.operatingStatus !== 'string' ||
      !(OPERATING_STATUSES as readonly string[]).includes(body.operatingStatus)
    ) {
      errors.push({
        field: 'operatingStatus',
        code: 'INVALID',
        message: 'operatingStatus phải là active, limited hoặc closed.',
      });
    }
    let note: string | null = null;
    if (body.statusNote !== undefined && body.statusNote !== null) {
      if (typeof body.statusNote !== 'string' || body.statusNote.trim().length > 500) {
        errors.push({ field: 'statusNote', code: 'INVALID', message: 'Ghi chú tối đa 500 ký tự.' });
      } else {
        note = body.statusNote.trim() || null;
      }
    }
    if (errors.length) throw ApiError.validation(errors);

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const prev = (
        await c.query<{ operating_status: string; status_note: string | null }>(
          `SELECT operating_status, status_note FROM courses WHERE id = $1 FOR UPDATE`,
          [courseId],
        )
      ).rows[0];
      if (!prev) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

      const updated = (
        await c.query<{ operating_status: CourseOperatingStatus; status_updated_at: Date; status_source: DataSource; status_note: string | null }>(
          `UPDATE courses
              SET operating_status = $2, status_note = $3, status_updated_at = now(),
                  status_source = 'partner', updated_by = $4
            WHERE id = $1
            RETURNING operating_status, status_updated_at, status_source, status_note`,
          [courseId, body.operatingStatus, note, actorId],
        )
      ).rows[0];

      await c.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, before, after)
         VALUES ($1, 'course.status_updated', 'course', $2, $3, $4)`,
        [
          actorId,
          courseId,
          JSON.stringify({ operatingStatus: prev.operating_status, statusNote: prev.status_note }),
          JSON.stringify({ operatingStatus: updated.operating_status, statusNote: updated.status_note }),
        ],
      );
      await c.query('COMMIT');
      return {
        courseId,
        operatingStatus: updated.operating_status,
        statusUpdatedAt: toVnIso(updated.status_updated_at)!,
        statusSource: updated.status_source,
        statusNote: updated.status_note,
      };
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  async createNotice(
    courseId: string,
    actorId: string,
    body: { title?: unknown; message?: unknown; startsAt?: unknown; endsAt?: unknown },
  ): Promise<MaintenanceNoticeDto> {
    const errors: FieldError[] = [];
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!title || title.length > 150) {
      errors.push({ field: 'title', code: 'INVALID', message: 'Tiêu đề thông báo bắt buộc, tối đa 150 ký tự.' });
    }
    if (!message || message.length > 1000) {
      errors.push({ field: 'message', code: 'INVALID', message: 'Nội dung thông báo bắt buộc, tối đa 1000 ký tự.' });
    }

    const startsAt = typeof body.startsAt === 'string' ? new Date(body.startsAt) : new Date(NaN);
    if (Number.isNaN(startsAt.getTime())) {
      errors.push({ field: 'startsAt', code: 'INVALID', message: 'startsAt không đúng định dạng ISO 8601.' });
    }
    let endsAt: Date | null = null;
    if (body.endsAt !== undefined && body.endsAt !== null && body.endsAt !== '') {
      endsAt = typeof body.endsAt === 'string' ? new Date(body.endsAt) : new Date(NaN);
      if (Number.isNaN(endsAt.getTime())) {
        errors.push({ field: 'endsAt', code: 'INVALID', message: 'endsAt không đúng định dạng ISO 8601.' });
      } else if (!Number.isNaN(startsAt.getTime()) && endsAt < startsAt) {
        errors.push({ field: 'endsAt', code: 'INVALID', message: 'endsAt không được trước startsAt.' });
      }
    }
    if (errors.length) throw ApiError.validation(errors);

    const { rows } = await this.db.pool.query<{ id: string; title: string; message: string; starts_at: Date; ends_at: Date | null }>(
      `INSERT INTO course_notices (course_id, title, message, starts_at, ends_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, message, starts_at, ends_at`,
      [courseId, title, message, startsAt, endsAt],
    );
    const n = rows[0];
    await this.db.pool.query(
      `INSERT INTO audit_logs (actor_id, action, target_type, target_id, after)
       VALUES ($1, 'course.notice_created', 'course_notice', $2, $3)`,
      [actorId, n.id, JSON.stringify({ courseId, title: n.title })],
    );
    return {
      id: n.id,
      title: n.title,
      message: n.message,
      startsAt: toVnIso(n.starts_at)!,
      endsAt: toVnIso(n.ends_at),
    };
  }

  async deleteNotice(courseId: string, noticeId: string, actorId: string): Promise<void> {
    if (!isUuid(noticeId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo.');
    const { rows } = await this.db.pool.query<{ id: string; title: string }>(
      `DELETE FROM course_notices WHERE id = $1 AND course_id = $2 RETURNING id, title`,
      [noticeId, courseId],
    );
    if (!rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo.');
    await this.db.pool.query(
      `INSERT INTO audit_logs (actor_id, action, target_type, target_id, before)
       VALUES ($1, 'course.notice_deleted', 'course_notice', $2, $3)`,
      [actorId, noticeId, JSON.stringify({ courseId, title: rows[0].title })],
    );
  }

  async upsertAudienceConfig(
    courseId: string,
    audienceRaw: string,
    actorId: string,
    body: {
      minPlayers?: unknown;
      maxPlayers?: unknown;
      eligibilityText?: unknown;
      referencePricePerPersonVnd?: unknown;
      cancellationPolicyText?: unknown;
    },
  ): Promise<AudienceConfigDto> {
    if (!(MVP_AUDIENCES as readonly string[]).includes(audienceRaw)) {
      throw ApiError.validation([
        { field: 'audience', code: 'INVALID', message: 'audience phải là single_join hoặc full_group.' },
      ]);
    }
    const audience = audienceRaw as Audience;
    const errors: FieldError[] = [];

    const minPlayers = Number(body.minPlayers);
    const maxPlayers = Number(body.maxPlayers);
    if (!Number.isInteger(minPlayers) || minPlayers < 1) {
      errors.push({ field: 'minPlayers', code: 'INVALID', message: 'minPlayers phải là số nguyên >= 1.' });
    }
    if (!Number.isInteger(maxPlayers) || maxPlayers < 1) {
      errors.push({ field: 'maxPlayers', code: 'INVALID', message: 'maxPlayers phải là số nguyên >= 1.' });
    }
    if (Number.isInteger(minPlayers) && Number.isInteger(maxPlayers) && minPlayers > maxPlayers) {
      errors.push({ field: 'maxPlayers', code: 'INVALID', message: 'maxPlayers phải >= minPlayers.' });
    }

    let price: number | null = null;
    if (body.referencePricePerPersonVnd !== undefined && body.referencePricePerPersonVnd !== null) {
      price = Number(body.referencePricePerPersonVnd);
      if (!Number.isInteger(price) || price < 0) {
        errors.push({
          field: 'referencePricePerPersonVnd',
          code: 'INVALID',
          message: 'Giá tham khảo phải là số nguyên VNĐ >= 0.',
        });
      }
    }

    const eligibilityText =
      typeof body.eligibilityText === 'string' ? body.eligibilityText.trim() || null : null;
    const cancellationPolicyText =
      typeof body.cancellationPolicyText === 'string' ? body.cancellationPolicyText.trim() || null : null;

    if (errors.length) throw ApiError.validation(errors);

    const { rows } = await this.db.pool.query<{
      audience: Audience;
      min_players: number;
      max_players: number;
      eligibility_text: string | null;
      reference_price_per_person_vnd: string | number | null;
      cancellation_policy_text: string | null;
      updated_at: Date;
      source: DataSource;
    }>(
      `INSERT INTO audience_configs (
         course_id, audience, min_players, max_players, eligibility_text,
         reference_price_per_person_vnd, cancellation_policy_text, source, updated_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'partner', $8)
       ON CONFLICT (course_id, audience) WHERE course_id IS NOT NULL
       DO UPDATE SET
         min_players = EXCLUDED.min_players,
         max_players = EXCLUDED.max_players,
         eligibility_text = EXCLUDED.eligibility_text,
         reference_price_per_person_vnd = EXCLUDED.reference_price_per_person_vnd,
         cancellation_policy_text = EXCLUDED.cancellation_policy_text,
         source = 'partner',
         version = audience_configs.version + 1,
         updated_by = EXCLUDED.updated_by
       RETURNING audience, min_players, max_players, eligibility_text,
                 reference_price_per_person_vnd, cancellation_policy_text, updated_at, source`,
      [courseId, audience, minPlayers, maxPlayers, eligibilityText, price, cancellationPolicyText, actorId],
    );
    const r = rows[0];
    await this.db.pool.query(
      `INSERT INTO audit_logs (actor_id, action, target_type, target_id, after)
       VALUES ($1, 'course.audience_config_updated', 'course', $2, $3)`,
      [
        actorId,
        courseId,
        JSON.stringify({ audience, minPlayers, maxPlayers, referencePricePerPersonVnd: price }),
      ],
    );

    return {
      audience: r.audience,
      minPlayers: r.min_players,
      maxPlayers: r.max_players,
      eligibilityText: r.eligibility_text,
      referencePricePerPersonVnd:
        r.reference_price_per_person_vnd === null ? null : Number(r.reference_price_per_person_vnd),
      cancellationPolicyText: r.cancellation_policy_text,
      updatedAt: toVnIso(r.updated_at)!,
      source: r.source,
    };
  }
}
