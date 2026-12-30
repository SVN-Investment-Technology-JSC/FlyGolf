import { Injectable } from '@nestjs/common';
import { normalizePhone } from '../auth/auth.service';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { DbService } from '../database/db.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  ALL_AUDIENCES,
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
  constructor(
    private readonly db: DbService,
    private readonly notifications: NotificationsService,
  ) {}

  // ------------------------------------------------------------ Public directory (logged in)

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

  // ------------------------------------------------------------ Per-course permissions & Partner actions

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

  async updateContact(
    courseId: string,
    actorId: string,
    body: { contactPhone?: unknown; contactEmail?: unknown },
  ): Promise<{ courseId: string; contactPhone: string | null; contactEmail: string | null }> {
    const hasPhone = Object.prototype.hasOwnProperty.call(body, 'contactPhone');
    const hasEmail = Object.prototype.hasOwnProperty.call(body, 'contactEmail');
    if (!hasPhone && !hasEmail) {
      throw ApiError.validation([
        { field: 'body', code: 'MIN_PROPERTIES', message: 'Cần ít nhất contactPhone hoặc contactEmail để cập nhật.' },
      ]);
    }

    const errors: FieldError[] = [];
    let nextPhone: string | null | undefined;
    if (hasPhone) {
      if (body.contactPhone === null || body.contactPhone === '') {
        nextPhone = null;
      } else {
        const normalized = normalizePhone(body.contactPhone);
        if (!normalized) {
          errors.push({ field: 'contactPhone', code: 'INVALID', message: 'Số điện thoại liên hệ không hợp lệ.' });
        } else {
          nextPhone = normalized;
        }
      }
    }

    let nextEmail: string | null | undefined;
    if (hasEmail) {
      if (body.contactEmail === null || body.contactEmail === '') {
        nextEmail = null;
      } else if (typeof body.contactEmail === 'string') {
        const trimmed = body.contactEmail.trim().toLowerCase();
        if (trimmed.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          errors.push({ field: 'contactEmail', code: 'INVALID', message: 'Email liên hệ không đúng định dạng.' });
        } else {
          nextEmail = trimmed;
        }
      } else {
        errors.push({ field: 'contactEmail', code: 'INVALID', message: 'Email liên hệ không đúng định dạng.' });
      }
    }

    if (errors.length) throw ApiError.validation(errors);

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const prev = (
        await c.query<{ contact_phone: string | null; contact_email: string | null }>(
          `SELECT contact_phone, contact_email FROM courses WHERE id = $1 FOR UPDATE`,
          [courseId],
        )
      ).rows[0];
      if (!prev) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

      const updated = (
        await c.query<{ contact_phone: string | null; contact_email: string | null }>(
          `UPDATE courses
              SET contact_phone = CASE WHEN $2 THEN $3 ELSE contact_phone END,
                  contact_email = CASE WHEN $4 THEN $5 ELSE contact_email END,
                  updated_by = $6
            WHERE id = $1
            RETURNING contact_phone, contact_email`,
          [courseId, hasPhone, nextPhone ?? null, hasEmail, nextEmail ?? null, actorId],
        )
      ).rows[0];

      await c.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, before, after)
         VALUES ($1, 'course.contact_updated', 'course', $2, $3, $4)`,
        [
          actorId,
          courseId,
          JSON.stringify({ contactPhone: prev.contact_phone, contactEmail: prev.contact_email }),
          JSON.stringify({ contactPhone: updated.contact_phone, contactEmail: updated.contact_email }),
        ],
      );

      await c.query('COMMIT');
      return {
        courseId,
        contactPhone: updated.contact_phone,
        contactEmail: updated.contact_email,
      };
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  private validateTimeWindowList(raw: unknown, fieldName: 'openingHours' | 'intakeWindows', errors: FieldError[]): OpeningHoursDto[] {
    if (!Array.isArray(raw)) {
      errors.push({ field: fieldName, code: 'INVALID', message: `${fieldName} phải là danh sách.` });
      return [];
    }
    if (raw.length > 20) {
      errors.push({ field: fieldName, code: 'MAX_ITEMS', message: `${fieldName} tối đa 20 khung giờ.` });
      return [];
    }
    const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
    const parsed: OpeningHoursDto[] = [];
    raw.forEach((item, idx) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const prefix = `${fieldName}[${idx}]`;

      const weekdaysRaw = obj.weekdays;
      let weekdays: number[] = [];
      if (!Array.isArray(weekdaysRaw) || weekdaysRaw.length === 0) {
        errors.push({ field: `${prefix}.weekdays`, code: 'INVALID', message: 'Phải chọn ít nhất 1 ngày trong tuần (1..7).' });
      } else {
        const validNums = weekdaysRaw.every((d) => typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= 7);
        const unique = new Set(weekdaysRaw);
        if (!validNums || unique.size !== weekdaysRaw.length) {
          errors.push({ field: `${prefix}.weekdays`, code: 'INVALID', message: 'Thứ trong tuần phải là số nguyên 1..7 và không trùng.' });
        } else {
          weekdays = [...(weekdaysRaw as number[])].sort((a, b) => a - b);
        }
      }

      const opensAt = typeof obj.opensAt === 'string' ? obj.opensAt.trim() : '';
      const closesAt = typeof obj.closesAt === 'string' ? obj.closesAt.trim() : '';
      const validOpen = timeRe.test(opensAt);
      const validClose = timeRe.test(closesAt);
      if (!validOpen) {
        errors.push({ field: `${prefix}.opensAt`, code: 'INVALID', message: 'Giờ mở phải có định dạng HH:mm.' });
      }
      if (!validClose) {
        errors.push({ field: `${prefix}.closesAt`, code: 'INVALID', message: 'Giờ đóng phải có định dạng HH:mm.' });
      }
      if (validOpen && validClose && opensAt >= closesAt) {
        errors.push({ field: `${prefix}.closesAt`, code: 'INVALID_RANGE', message: 'Giờ đóng phải sau giờ mở.' });
      }

      parsed.push({ weekdays, opensAt, closesAt });
    });
    return parsed;
  }

  async replaceTimeWindows(
    courseId: string,
    actorId: string,
    body: { openingHours?: unknown; intakeWindows?: unknown },
  ): Promise<{ courseId: string; openingHours: OpeningHoursDto[]; intakeWindows: OpeningHoursDto[] }> {
    const errors: FieldError[] = [];
    const openingHours = this.validateTimeWindowList(body.openingHours, 'openingHours', errors);
    const intakeWindows = this.validateTimeWindowList(body.intakeWindows, 'intakeWindows', errors);
    if (errors.length) throw ApiError.validation(errors);

    const c = await this.db.pool.connect();
    try {
      await c.query('BEGIN');
      const courseRes = await c.query<{ id: string }>(`SELECT id FROM courses WHERE id = $1 FOR UPDATE`, [courseId]);
      if (!courseRes.rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

      const prevRes = await c.query<{ kind: 'opening' | 'intake'; weekdays: number[]; opens_at: string; closes_at: string }>(
        `SELECT kind, weekdays, to_char(opens_at, 'HH24:MI') AS opens_at, to_char(closes_at, 'HH24:MI') AS closes_at
           FROM course_time_windows
          WHERE course_id = $1
          ORDER BY kind ASC, opens_at ASC`,
        [courseId],
      );
      const prevOpening = prevRes.rows.filter((r) => r.kind === 'opening').map((r) => ({
        weekdays: r.weekdays.map(Number),
        opensAt: r.opens_at,
        closesAt: r.closes_at,
      }));
      const prevIntake = prevRes.rows.filter((r) => r.kind === 'intake').map((r) => ({
        weekdays: r.weekdays.map(Number),
        opensAt: r.opens_at,
        closesAt: r.closes_at,
      }));

      await c.query(`DELETE FROM course_time_windows WHERE course_id = $1`, [courseId]);

      for (const w of openingHours) {
        await c.query(
          `INSERT INTO course_time_windows (course_id, kind, weekdays, opens_at, closes_at)
           VALUES ($1, 'opening', $2::smallint[], $3::time, $4::time)`,
          [courseId, w.weekdays, w.opensAt, w.closesAt],
        );
      }
      for (const w of intakeWindows) {
        await c.query(
          `INSERT INTO course_time_windows (course_id, kind, weekdays, opens_at, closes_at)
           VALUES ($1, 'intake', $2::smallint[], $3::time, $4::time)`,
          [courseId, w.weekdays, w.opensAt, w.closesAt],
        );
      }

      await c.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, before, after)
         VALUES ($1, 'course.time_windows_updated', 'course', $2, $3, $4)`,
        [
          actorId,
          courseId,
          JSON.stringify({ openingHours: prevOpening, intakeWindows: prevIntake }),
          JSON.stringify({ openingHours, intakeWindows }),
        ],
      );

      await c.query('COMMIT');
      return { courseId, openingHours, intakeWindows };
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
    if (!(ALL_AUDIENCES as readonly string[]).includes(audienceRaw)) {
      throw ApiError.validation([
        { field: 'audience', code: 'INVALID', message: 'audience phải là single_join, full_group hoặc team.' },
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

  // ------------------------------------------------------------ T30: Maintenance impact & reschedule proposals

  async listAffectedFlightsForNotice(courseId: string, noticeId: string) {
    if (!isUuid(noticeId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo bảo trì.');

    const nRes = await this.db.pool.query<{
      id: string;
      title: string;
      message: string;
      starts_at: Date;
      ends_at: Date | null;
    }>(
      `SELECT id, title, message, starts_at, ends_at
         FROM course_notices
        WHERE id = $1 AND course_id = $2`,
      [noticeId, courseId],
    );
    const notice = nRes.rows[0];
    if (!notice) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo bảo trì.');

    const { rows } = await this.db.pool.query<{
      id: string;
      tee_time: Date;
      status: string;
      audience: Audience;
      companions_count: number;
      accepted_count: number;
      host_id: string;
      host_name: string;
      host_avatar: string | null;
      course_request_id: string | null;
      course_request_status: string | null;
    }>(
      `SELECT f.id, f.tee_time, f.status, f.audience, f.companions_count,
              (SELECT count(*)::int FROM flight_members fm WHERE fm.flight_id = f.id AND fm.status = 'accepted') AS accepted_count,
              h.id AS host_id, h.display_name AS host_name, h.avatar_url AS host_avatar,
              cr.id AS course_request_id, cr.status AS course_request_status
         FROM flights f
         JOIN users h ON h.id = f.host_id
         LEFT JOIN LATERAL (
           SELECT id, status FROM course_requests cr2
            WHERE cr2.flight_id = f.id AND cr2.status IN ('pending', 'confirmed', 'change_requested')
            ORDER BY cr2.created_at DESC
            LIMIT 1
         ) cr ON true
        WHERE f.course_id = $1
          AND f.status IN ('recruiting', 'ready', 'confirmed')
          AND f.tee_time >= $2
          AND ($3::timestamptz IS NULL OR f.tee_time <= $3::timestamptz)
        ORDER BY f.tee_time ASC`,
      [courseId, notice.starts_at, notice.ends_at],
    );

    return {
      notice: {
        id: notice.id,
        title: notice.title,
        message: notice.message,
        startsAt: toVnIso(notice.starts_at)!,
        endsAt: toVnIso(notice.ends_at),
      },
      items: rows.map((r) => ({
        flightId: r.id,
        teeTime: toVnIso(r.tee_time)!,
        status: r.status,
        audience: r.audience,
        playerCount: r.accepted_count + r.companions_count,
        host: { id: r.host_id, displayName: r.host_name, avatarUrl: r.host_avatar },
        courseRequestId: r.course_request_id,
        courseRequestStatus: r.course_request_status,
      })),
    };
  }

  async proposeMaintenanceReschedule(
    courseId: string,
    noticeId: string,
    partnerUserId: string,
    body: Record<string, unknown>,
  ) {
    if (!isUuid(noticeId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo bảo trì.');

    const fields: FieldError[] = [];
    const flightId = typeof body.flightId === 'string' ? body.flightId.trim() : '';
    const proposedRaw = typeof body.proposedTeeTime === 'string' ? body.proposedTeeTime.trim() : '';
    const proposedDate = proposedRaw ? new Date(proposedRaw) : null;
    if (!isUuid(flightId)) {
      fields.push({ field: 'flightId', code: 'INVALID_UUID', message: 'flightId không hợp lệ.' });
    }
    if (!proposedDate || Number.isNaN(proposedDate.getTime()) || proposedDate.getTime() <= Date.now()) {
      fields.push({
        field: 'proposedTeeTime',
        code: 'INVALID_DATETIME',
        message: 'Giờ đề xuất phải là thời điểm hợp lệ trong tương lai.',
      });
    }
    let note: string | null = null;
    if (body.note !== undefined && body.note !== null) {
      if (typeof body.note !== 'string' || body.note.trim().length > 300) {
        fields.push({ field: 'note', code: 'INVALID_LENGTH', message: 'Ghi chú tối đa 300 ký tự.' });
      } else {
        note = body.note.trim() || null;
      }
    }
    if (fields.length) throw ApiError.validation(fields);

    const client = await this.db.pool.connect();
    let notifyPayload: {
      hostId: string;
      requestId: string;
      courseName: string;
      oldTeeTime: string;
      proposedTeeTime: string;
      flightStatus: string;
    } | null = null;

    try {
      await client.query('BEGIN');
      const nRes = await client.query<{
        id: string;
        starts_at: Date;
        ends_at: Date | null;
        course_name: string;
      }>(
        `SELECT n.id, n.starts_at, n.ends_at, c.name AS course_name
           FROM course_notices n
           JOIN courses c ON c.id = n.course_id
          WHERE n.id = $1 AND n.course_id = $2`,
        [noticeId, courseId],
      );
      const notice = nRes.rows[0];
      if (!notice) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy thông báo bảo trì.');

      const propMs = proposedDate!.getTime();
      const insideWindow =
        propMs >= notice.starts_at.getTime() &&
        (notice.ends_at === null || propMs <= notice.ends_at.getTime());
      if (insideWindow) {
        throw ApiError.validation([
          {
            field: 'proposedTeeTime',
            code: 'IN_MAINTENANCE_WINDOW',
            message: 'Giờ đề xuất phải nằm ngoài khoảng thời gian bảo trì.',
          },
        ]);
      }

      const fRes = await client.query<{
        id: string;
        host_id: string;
        status: string;
        tee_time: Date;
        min_players: number;
        companions_count: number;
        is_test: boolean;
      }>(
        `SELECT id, host_id, status, tee_time, min_players, companions_count, is_test
           FROM flights
          WHERE id = $1 AND course_id = $2
          FOR UPDATE`,
        [flightId, courseId],
      );
      const f = fRes.rows[0];
      if (!f) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy Flight tại sân này.');
      if (f.status !== 'recruiting' && f.status !== 'ready' && f.status !== 'confirmed') {
        throw new ApiError(409, 'INVALID_STATE', 'Không thể đề xuất đổi giờ ở trạng thái hiện tại.', {
          currentStatus: f.status,
        });
      }

      const flightInWindow =
        f.tee_time.getTime() >= notice.starts_at.getTime() &&
        (notice.ends_at === null || f.tee_time.getTime() <= notice.ends_at.getTime());
      if (!flightInWindow) {
        throw new ApiError(409, 'INVALID_STATE', 'Flight không nằm trong khoảng thời gian bảo trì.');
      }

      const crRes = await client.query<{ id: string; status: string }>(
        `SELECT id, status FROM course_requests
          WHERE flight_id = $1 AND status IN ('pending', 'confirmed', 'change_requested')
          ORDER BY created_at DESC
          LIMIT 1
          FOR UPDATE`,
        [flightId],
      );
      const cr = crRes.rows[0];
      if (!cr) {
        throw new ApiError(
          409,
          'INVALID_STATE',
          'Flight chưa có yêu cầu sân đang hoạt động để đề xuất đổi giờ.',
        );
      }

      await client.query(
        `UPDATE course_requests
            SET status = 'change_requested',
                proposed_tee_time = $2,
                partner_note = $3,
                maintenance_notice_id = $4,
                responded_by = $5,
                responded_at = now()
          WHERE id = $1`,
        [cr.id, proposedDate!.toISOString(), note, noticeId, partnerUserId],
      );

      let nextFlightStatus = f.status;
      if (f.status === 'confirmed') {
        const accCnt = Number(
          (
            await client.query<{ cnt: string }>(
              `SELECT count(*) AS cnt FROM flight_members WHERE flight_id = $1 AND status = 'accepted'`,
              [flightId],
            )
          ).rows[0].cnt,
        );
        nextFlightStatus = accCnt + f.companions_count >= f.min_players ? 'ready' : 'recruiting';
        await client.query(
          `UPDATE flights SET status = $2, below_min_flag = false WHERE id = $1`,
          [flightId, nextFlightStatus],
        );
      }

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note, before, after)
         VALUES ($1, 'course.maintenance_reschedule_proposed', 'course_request', $2, $3, $4::jsonb, $5::jsonb)`,
        [
          partnerUserId,
          cr.id,
          note,
          JSON.stringify({ status: cr.status, flightStatus: f.status }),
          JSON.stringify({
            status: 'change_requested',
            noticeId,
            proposedTeeTime: proposedDate!.toISOString(),
            flightStatus: nextFlightStatus,
          }),
        ],
      );

      await client.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload, is_test)
         VALUES ('course_request.change_requested', 'course_request', $1, $2, 'partner', $3::jsonb, $4)`,
        [
          cr.id,
          partnerUserId,
          JSON.stringify({
            flightId,
            reason: 'maintenance',
            noticeId,
            proposedTeeTime: proposedDate!.toISOString(),
          }),
          f.is_test,
        ],
      );

      await client.query('COMMIT');
      notifyPayload = {
        hostId: f.host_id,
        requestId: cr.id,
        courseName: notice.course_name,
        oldTeeTime: toVnIso(f.tee_time)!,
        proposedTeeTime: toVnIso(proposedDate!)!,
        flightStatus: nextFlightStatus,
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }

    if (notifyPayload) {
      await this.notifications.dispatch({
        userId: notifyPayload.hostId,
        type: 'course_request_proposed_time',
        payload: {
          requestId: notifyPayload.requestId,
          flightId,
          courseName: notifyPayload.courseName,
          teeTime: notifyPayload.oldTeeTime,
          proposedTeeTime: notifyPayload.proposedTeeTime,
          reason: 'maintenance',
          noticeId,
        },
        channels: ['in_app', 'push', 'email'],
        dedupeKeyPrefix: `maint_reschedule:${noticeId}:${flightId}`,
      });
    }

    return {
      requestId: notifyPayload!.requestId,
      flightId,
      status: 'change_requested',
      proposedTeeTime: notifyPayload!.proposedTeeTime,
      flightStatus: notifyPayload!.flightStatus,
    };
  }
}
