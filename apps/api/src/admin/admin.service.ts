import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, parsePagination, toVnIso } from '../common/time';
import { DbService } from '../database/db.service';

export type CoursePublishStatus = 'draft' | 'published' | 'hidden';
const PUBLISH_STATUSES: readonly CoursePublishStatus[] = ['draft', 'published', 'hidden'];

export interface UserBrief {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

@Injectable()
export class AdminService {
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

  // ------------------------------------------------------------ Admin courses (FR-50)

  async listCourses(query: {
    q?: string;
    status?: string;
    hasPartner?: string;
    areaId?: string;
    page?: string;
    pageSize?: string;
  }) {
    const { page, pageSize, offset } = parsePagination(query);
    const params: unknown[] = [];
    const where: string[] = [];

    if (query.q && query.q.trim()) {
      params.push(`%${query.q.trim()}%`);
      where.push(`f_unaccent(lower(c.name)) LIKE f_unaccent(lower($${params.length}))`);
    }

    if (query.status && query.status.trim()) {
      const statuses = query.status
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!statuses.length || statuses.some((s) => !PUBLISH_STATUSES.includes(s as CoursePublishStatus))) {
        throw ApiError.validation([
          { field: 'status', code: 'INVALID_ENUM', message: 'Trạng thái sân không hợp lệ.' },
        ]);
      }
      params.push(statuses);
      where.push(`c.status = ANY($${params.length})`);
    }

    if (query.areaId && query.areaId.trim()) {
      if (!isUuid(query.areaId.trim())) {
        throw ApiError.validation([
          { field: 'areaId', code: 'INVALID_UUID', message: 'areaId không hợp lệ.' },
        ]);
      }
      params.push(query.areaId.trim());
      where.push(`c.area_id = $${params.length}`);
    }

    if (query.hasPartner === 'true') {
      where.push(
        `EXISTS (SELECT 1 FROM course_permissions cp WHERE cp.course_id = c.id AND cp.revoked_at IS NULL)`,
      );
    } else if (query.hasPartner === 'false') {
      where.push(
        `NOT EXISTS (SELECT 1 FROM course_permissions cp WHERE cp.course_id = c.id AND cp.revoked_at IS NULL)`,
      );
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM courses c ${whereSql}`,
      params,
    );

    params.push(pageSize, offset);
    const { rows } = await this.db.pool.query<{
      id: string;
      name: string;
      status: CoursePublishStatus;
      operating_status: string;
      source: string;
      updated_at: Date;
      area_id: string | null;
      area_name: string | null;
      area_city: string | null;
      partner_count: number;
    }>(
      `SELECT c.id, c.name, c.status, c.operating_status, c.source, c.updated_at,
              a.id AS area_id, a.name AS area_name, a.city AS area_city,
              (SELECT count(*)::int FROM course_permissions cp
                WHERE cp.course_id = c.id AND cp.revoked_at IS NULL) AS partner_count
         FROM courses c
         LEFT JOIN areas a ON a.id = c.area_id
         ${whereSql}
        ORDER BY c.updated_at DESC, c.name ASC
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return {
      page,
      pageSize,
      total: countRes.rows[0]?.total ?? 0,
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        area: r.area_id ? { id: r.area_id, name: r.area_name!, city: r.area_city! } : null,
        status: r.status,
        operatingStatus: r.operating_status,
        hasPartner: r.partner_count > 0,
        partnerCount: r.partner_count,
        source: r.source,
        updatedAt: toVnIso(r.updated_at)!,
      })),
    };
  }

  async getCourse(courseId: string) {
    if (!isUuid(courseId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

    const { rows } = await this.db.pool.query<{
      id: string;
      name: string;
      address: string;
      area_id: string | null;
      area_name: string | null;
      area_city: string | null;
      holes: number | null;
      latitude: string | null;
      longitude: string | null;
      contact_phone: string | null;
      contact_email: string | null;
      status: CoursePublishStatus;
      operating_status: string;
      source: string;
      updated_at: Date;
    }>(
      `SELECT c.id, c.name, c.address, c.area_id, a.name AS area_name, a.city AS area_city,
              c.holes, c.latitude, c.longitude, c.contact_phone, c.contact_email,
              c.status, c.operating_status, c.source, c.updated_at
         FROM courses c
         LEFT JOIN areas a ON a.id = c.area_id
        WHERE c.id = $1`,
      [courseId],
    );
    const c = rows[0];
    if (!c) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

    const [partnersRes, auditRes] = await Promise.all([
      this.db.pool.query<{
        user_id: string;
        display_name: string;
        avatar_url: string | null;
        role: string;
        granted_at: Date;
      }>(
        `SELECT cp.user_id, u.display_name, u.avatar_url, cp.role, cp.granted_at
           FROM course_permissions cp
           JOIN users u ON u.id = cp.user_id
          WHERE cp.course_id = $1 AND cp.revoked_at IS NULL
          ORDER BY cp.granted_at ASC`,
        [courseId],
      ),
      this.db.pool.query<{
        id: string;
        at: Date;
        action: string;
        note: string | null;
        actor_id: string | null;
        actor_name: string | null;
        actor_avatar: string | null;
      }>(
        `SELECT al.id, al.at, al.action, al.note,
                u.id AS actor_id, u.display_name AS actor_name, u.avatar_url AS actor_avatar
           FROM audit_logs al
           LEFT JOIN users u ON u.id = al.actor_id
          WHERE al.target_type = 'course' AND al.target_id = $1
          ORDER BY al.at DESC
          LIMIT 50`,
        [courseId],
      ),
    ]);

    return {
      id: c.id,
      name: c.name,
      address: c.address,
      area: c.area_id ? { id: c.area_id, name: c.area_name!, city: c.area_city! } : null,
      holes: c.holes,
      latitude: c.latitude === null ? null : Number(c.latitude),
      longitude: c.longitude === null ? null : Number(c.longitude),
      contactPhone: c.contact_phone,
      contactEmail: c.contact_email,
      status: c.status,
      operatingStatus: c.operating_status,
      source: c.source,
      updatedAt: toVnIso(c.updated_at)!,
      partners: partnersRes.rows.map((p) => ({
        user: { id: p.user_id, displayName: p.display_name, avatarUrl: p.avatar_url },
        role: p.role,
        grantedAt: toVnIso(p.granted_at)!,
      })),
      auditLog: auditRes.rows.map((al) => ({
        id: al.id,
        at: toVnIso(al.at)!,
        action: al.action,
        note: al.note,
        actor: al.actor_id
          ? { id: al.actor_id, displayName: al.actor_name!, avatarUrl: al.actor_avatar }
          : null,
      })),
    };
  }

  async updateCourse(adminUserId: string, courseId: string, body: Record<string, unknown>) {
    if (!isUuid(courseId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

    const fields: FieldError[] = [];
    const updates: Record<string, unknown> = {};
    let note: string | null = null;

    if (body.note !== undefined && body.note !== null) {
      if (typeof body.note !== 'string' || body.note.trim().length > 500) {
        fields.push({ field: 'note', code: 'INVALID_LENGTH', message: 'Ghi chú tối đa 500 ký tự.' });
      } else {
        note = body.note.trim() || null;
      }
    }

    if (body.status !== undefined) {
      if (typeof body.status !== 'string' || !PUBLISH_STATUSES.includes(body.status as CoursePublishStatus)) {
        fields.push({ field: 'status', code: 'INVALID_ENUM', message: 'Trạng thái sân không hợp lệ.' });
      } else {
        if (body.status === 'hidden' && !note) {
          fields.push({ field: 'note', code: 'REQUIRED', message: 'Bắt buộc nhập lý do (note) khi ẩn sân.' });
        }
        updates.status = body.status;
      }
    }

    if (body.name !== undefined) {
      const v = typeof body.name === 'string' ? body.name.trim() : '';
      if (!v || v.length > 200) {
        fields.push({ field: 'name', code: 'INVALID_LENGTH', message: 'Tên sân bắt buộc và tối đa 200 ký tự.' });
      } else {
        updates.name = v;
      }
    }

    if (body.address !== undefined) {
      const v = typeof body.address === 'string' ? body.address.trim() : '';
      if (!v || v.length > 300) {
        fields.push({ field: 'address', code: 'INVALID_LENGTH', message: 'Địa chỉ bắt buộc và tối đa 300 ký tự.' });
      } else {
        updates.address = v;
      }
    }

    if (body.areaId !== undefined) {
      if (body.areaId === null) {
        updates.area_id = null;
      } else if (!isUuid(body.areaId)) {
        fields.push({ field: 'areaId', code: 'INVALID_UUID', message: 'areaId không hợp lệ.' });
      } else {
        updates.area_id = body.areaId;
      }
    }

    if (body.holes !== undefined) {
      const h = Number(body.holes);
      if (body.holes === null) {
        updates.holes = null;
      } else if (!Number.isInteger(h) || h < 1 || h > 72) {
        fields.push({ field: 'holes', code: 'INVALID', message: 'Số hố phải là số nguyên từ 1 đến 72.' });
      } else {
        updates.holes = h;
      }
    }

    if (body.contactPhone !== undefined) {
      if (body.contactPhone === null || body.contactPhone === '') {
        updates.contact_phone = null;
      } else if (typeof body.contactPhone !== 'string' || body.contactPhone.trim().length > 40) {
        fields.push({ field: 'contactPhone', code: 'INVALID_LENGTH', message: 'Số liên hệ không hợp lệ.' });
      } else {
        updates.contact_phone = body.contactPhone.trim();
      }
    }

    if (body.contactEmail !== undefined) {
      if (body.contactEmail === null || body.contactEmail === '') {
        updates.contact_email = null;
      } else if (typeof body.contactEmail !== 'string' || body.contactEmail.trim().length > 200) {
        fields.push({ field: 'contactEmail', code: 'INVALID_LENGTH', message: 'Email liên hệ không hợp lệ.' });
      } else {
        updates.contact_email = body.contactEmail.trim();
      }
    }

    if (body.latitude !== undefined) {
      if (body.latitude === null) {
        updates.latitude = null;
      } else {
        const lat = Number(body.latitude);
        if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
          fields.push({ field: 'latitude', code: 'INVALID', message: 'Vĩ độ không hợp lệ.' });
        } else {
          updates.latitude = lat;
        }
      }
    }

    if (body.longitude !== undefined) {
      if (body.longitude === null) {
        updates.longitude = null;
      } else {
        const lng = Number(body.longitude);
        if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
          fields.push({ field: 'longitude', code: 'INVALID', message: 'Kinh độ không hợp lệ.' });
        } else {
          updates.longitude = lng;
        }
      }
    }

    if (fields.length) throw ApiError.validation(fields);
    if (Object.keys(updates).length === 0) {
      throw ApiError.validation([
        { field: 'body', code: 'EMPTY', message: 'Cần cung cấp ít nhất một trường để cập nhật.' },
      ]);
    }

    await this.withTx(async (client) => {
      const existingRes = await client.query<{
        id: string;
        name: string;
        address: string;
        area_id: string | null;
        holes: number | null;
        latitude: string | null;
        longitude: string | null;
        contact_phone: string | null;
        contact_email: string | null;
        status: CoursePublishStatus;
      }>(
        `SELECT id, name, address, area_id, holes, latitude, longitude, contact_phone, contact_email, status
           FROM courses
          WHERE id = $1
          FOR UPDATE`,
        [courseId],
      );
      const before = existingRes.rows[0];
      if (!before) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy sân.');

      if (updates.area_id) {
        const areaOk = await client.query(`SELECT 1 FROM areas WHERE id = $1`, [updates.area_id]);
        if (!areaOk.rowCount) {
          throw ApiError.validation([{ field: 'areaId', code: 'NOT_FOUND', message: 'Không tìm thấy khu vực.' }]);
        }
      }

      const nextStatus = (updates.status ?? before.status) as CoursePublishStatus;
      const nextHoles = updates.holes !== undefined ? updates.holes : before.holes;
      const nextLat = updates.latitude !== undefined ? updates.latitude : before.latitude;
      const nextLng = updates.longitude !== undefined ? updates.longitude : before.longitude;
      const nextAreaId = updates.area_id !== undefined ? updates.area_id : before.area_id;

      if (nextStatus === 'published' && (nextHoles === null || nextLat === null || nextLng === null || !nextAreaId)) {
        throw ApiError.validation([
          {
            field: 'status',
            code: 'INCOMPLETE_COURSE',
            message: 'Sân công bố phải có đầy đủ số hố, tọa độ (latitude/longitude) và khu vực (areaId).',
          },
        ]);
      }

      const setClauses: string[] = [];
      const values: unknown[] = [courseId];
      for (const [col, val] of Object.entries(updates)) {
        values.push(val);
        setClauses.push(`${col} = $${values.length}`);
      }

      await client.query(`UPDATE courses SET ${setClauses.join(', ')} WHERE id = $1`, values);

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note, before, after)
         VALUES ($1, 'course.updated', 'course', $2, $3, $4::jsonb, $5::jsonb)`,
        [
          adminUserId,
          courseId,
          note,
          JSON.stringify(before),
          JSON.stringify({ ...before, ...updates }),
        ],
      );
    });

    return this.getCourse(courseId);
  }

  // ------------------------------------------------------------ Admin audit logs (FR-52)

  async listAuditLogs(query: {
    targetType?: string;
    targetId?: string;
    actorId?: string;
    action?: string;
    from?: string;
    to?: string;
    page?: string;
    pageSize?: string;
  }) {
    const { page, pageSize, offset } = parsePagination(query);
    const params: unknown[] = [];
    const where: string[] = [];

    if (query.targetType && query.targetType.trim()) {
      params.push(query.targetType.trim());
      where.push(`al.target_type = $${params.length}`);
    }
    if (query.targetId && query.targetId.trim()) {
      if (!isUuid(query.targetId.trim())) {
        throw ApiError.validation([{ field: 'targetId', code: 'INVALID_UUID', message: 'targetId không hợp lệ.' }]);
      }
      params.push(query.targetId.trim());
      where.push(`al.target_id = $${params.length}`);
    }
    if (query.actorId && query.actorId.trim()) {
      if (!isUuid(query.actorId.trim())) {
        throw ApiError.validation([{ field: 'actorId', code: 'INVALID_UUID', message: 'actorId không hợp lệ.' }]);
      }
      params.push(query.actorId.trim());
      where.push(`al.actor_id = $${params.length}`);
    }
    if (query.action && query.action.trim()) {
      params.push(query.action.trim());
      where.push(`al.action = $${params.length}`);
    }
    if (query.from && query.from.trim()) {
      const d = new Date(query.from.trim());
      if (Number.isNaN(d.getTime())) {
        throw ApiError.validation([{ field: 'from', code: 'INVALID_DATETIME', message: 'from không hợp lệ.' }]);
      }
      params.push(d.toISOString());
      where.push(`al.at >= $${params.length}`);
    }
    if (query.to && query.to.trim()) {
      const d = new Date(query.to.trim());
      if (Number.isNaN(d.getTime())) {
        throw ApiError.validation([{ field: 'to', code: 'INVALID_DATETIME', message: 'to không hợp lệ.' }]);
      }
      params.push(d.toISOString());
      where.push(`al.at <= $${params.length}`);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM audit_logs al ${whereSql}`,
      params,
    );

    params.push(pageSize, offset);
    const { rows } = await this.db.pool.query<{
      id: string;
      at: Date;
      action: string;
      target_type: string;
      target_id: string;
      note: string | null;
      before: Record<string, unknown> | null;
      after: Record<string, unknown> | null;
      actor_id: string | null;
      actor_name: string | null;
      actor_avatar: string | null;
      target_label: string | null;
    }>(
      `SELECT al.id, al.at, al.action, al.target_type, al.target_id, al.note, al.before, al.after,
              u.id AS actor_id, u.display_name AS actor_name, u.avatar_url AS actor_avatar,
              CASE al.target_type
                WHEN 'course' THEN (SELECT c.name FROM courses c WHERE c.id = al.target_id)
                WHEN 'user' THEN (SELECT tu.display_name FROM users tu WHERE tu.id = al.target_id)
                WHEN 'partner_claim' THEN (
                  SELECT c.name FROM partner_claims pc JOIN courses c ON c.id = pc.course_id WHERE pc.id = al.target_id
                )
                WHEN 'course_request' THEN (
                  SELECT c.name FROM course_requests cr JOIN courses c ON c.id = cr.course_id WHERE cr.id = al.target_id
                )
                ELSE NULL
              END AS target_label
         FROM audit_logs al
         LEFT JOIN users u ON u.id = al.actor_id
         ${whereSql}
        ORDER BY al.at DESC, al.id DESC
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return {
      page,
      pageSize,
      total: countRes.rows[0]?.total ?? 0,
      items: rows.map((r) => ({
        id: r.id,
        at: toVnIso(r.at)!,
        actor: r.actor_id
          ? { id: r.actor_id, displayName: r.actor_name!, avatarUrl: r.actor_avatar }
          : null,
        action: r.action,
        targetType: r.target_type,
        targetId: r.target_id,
        targetLabel: r.target_label,
        note: r.note,
        before: r.before,
        after: r.after,
      })),
    };
  }

  // ------------------------------------------------------------ Admin deletion requests (NFR-02)

  async listDeletionRequests(query: { status?: string; page?: string; pageSize?: string }) {
    const { page, pageSize, offset } = parsePagination(query);
    const where: string[] = [];
    let orderBy = `CASE WHEN dr.result IS NULL THEN 0 ELSE 1 END ASC, dr.due_at ASC`;

    if (query.status === 'pending') {
      where.push(`dr.result IS NULL`);
      orderBy = `dr.due_at ASC`;
    } else if (query.status === 'handled') {
      where.push(`dr.result IS NOT NULL`);
      orderBy = `dr.received_at DESC`;
    } else if (query.status !== undefined && query.status !== '') {
      throw ApiError.validation([
        { field: 'status', code: 'INVALID_ENUM', message: 'Trạng thái lọc phải là pending hoặc handled.' },
      ]);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRes = await this.db.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM deletion_requests dr ${whereSql}`,
    );

    const { rows } = await this.db.pool.query<{
      id: string;
      received_at: Date;
      due_at: Date;
      result: 'anonymized' | 'rejected' | null;
      user_id: string;
      user_name: string;
      user_avatar: string | null;
      user_phone: string;
      handler_id: string | null;
      handler_name: string | null;
      handler_avatar: string | null;
    }>(
      `SELECT dr.id, dr.received_at, dr.due_at, dr.result,
              u.id AS user_id, u.display_name AS user_name, u.avatar_url AS user_avatar, u.phone AS user_phone,
              h.id AS handler_id, h.display_name AS handler_name, h.avatar_url AS handler_avatar
         FROM deletion_requests dr
         JOIN users u ON u.id = dr.user_id
         LEFT JOIN users h ON h.id = dr.handled_by
         ${whereSql}
        ORDER BY ${orderBy}
        LIMIT $1 OFFSET $2`,
      [pageSize, offset],
    );

    return {
      page,
      pageSize,
      total: countRes.rows[0]?.total ?? 0,
      items: rows.map((r) => ({
        id: r.id,
        user: {
          id: r.user_id,
          displayName: r.user_name,
          avatarUrl: r.user_avatar,
          phone: r.user_phone,
        },
        receivedAt: toVnIso(r.received_at)!,
        dueAt: toVnIso(r.due_at)!,
        handledBy: r.handler_id
          ? { id: r.handler_id, displayName: r.handler_name!, avatarUrl: r.handler_avatar }
          : null,
        result: r.result,
      })),
    };
  }

  async handleDeletionRequest(
    adminUserId: string,
    requestId: string,
    body: { result?: unknown; note?: unknown },
  ) {
    if (!isUuid(requestId)) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu xoá tài khoản.');

    const fields: FieldError[] = [];
    const resultVal = body?.result;
    if (resultVal !== 'anonymized' && resultVal !== 'rejected') {
      fields.push({
        field: 'result',
        code: 'INVALID_ENUM',
        message: 'Kết quả xử lý phải là anonymized hoặc rejected.',
      });
    }
    let note: string | null = null;
    if (body?.note !== undefined && body?.note !== null) {
      if (typeof body.note !== 'string' || body.note.trim().length > 500) {
        fields.push({ field: 'note', code: 'INVALID_LENGTH', message: 'Ghi chú tối đa 500 ký tự.' });
      } else {
        note = body.note.trim() || null;
      }
    }
    if (fields.length) throw ApiError.validation(fields);

    const outcome = resultVal as 'anonymized' | 'rejected';

    await this.withTx(async (client) => {
      const drRes = await client.query<{
        id: string;
        user_id: string;
        result: string | null;
      }>(
        `SELECT id, user_id, result FROM deletion_requests WHERE id = $1 FOR UPDATE`,
        [requestId],
      );
      const dr = drRes.rows[0];
      if (!dr) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu xoá tài khoản.');
      if (dr.result !== null) {
        throw new ApiError(409, 'INVALID_STATE', 'Yêu cầu xoá tài khoản đã được xử lý.', {
          currentStatus: dr.result,
        });
      }

      await client.query(
        `UPDATE deletion_requests SET handled_by = $2, result = $3 WHERE id = $1`,
        [requestId, adminUserId, outcome],
      );

      if (outcome === 'anonymized') {
        // NFR-02: anonymize PII while preserving historical Flight/Event/Consent records.
        await client.query(
          `UPDATE users
              SET display_name = 'Người dùng đã xóa',
                  avatar_url = NULL,
                  email = NULL,
                  phone = 'deleted:' || id::text,
                  status = 'deleted',
                  totp_secret = NULL,
                  totp_pending_secret = NULL
            WHERE id = $1`,
          [dr.user_id],
        );
        await client.query(
          `UPDATE golfer_profiles
              SET region = NULL, area_id = NULL, handicap = NULL, skill_group = NULL, nationality = NULL
            WHERE user_id = $1`,
          [dr.user_id],
        );
        await client.query(
          `UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
          [dr.user_id],
        );
        await client.query(
          `UPDATE push_devices SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
          [dr.user_id],
        );
      }

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note, before, after)
         VALUES ($1, 'account.deletion_completed', 'user', $2, $3, $4::jsonb, $5::jsonb)`,
        [
          adminUserId,
          dr.user_id,
          note,
          JSON.stringify({ deletionRequestId: requestId, result: null }),
          JSON.stringify({ deletionRequestId: requestId, result: outcome }),
        ],
      );

      await client.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload)
         VALUES ('account.deletion_completed', 'user', $1, $2, 'admin', $3::jsonb)`,
        [dr.user_id, adminUserId, JSON.stringify({ deletionRequestId: requestId, result: outcome })],
      );
    });

    const { rows } = await this.db.pool.query<{
      id: string;
      received_at: Date;
      due_at: Date;
      result: 'anonymized' | 'rejected' | null;
      user_id: string;
      user_name: string;
      user_avatar: string | null;
      user_phone: string;
      handler_id: string | null;
      handler_name: string | null;
      handler_avatar: string | null;
    }>(
      `SELECT dr.id, dr.received_at, dr.due_at, dr.result,
              u.id AS user_id, u.display_name AS user_name, u.avatar_url AS user_avatar, u.phone AS user_phone,
              h.id AS handler_id, h.display_name AS handler_name, h.avatar_url AS handler_avatar
         FROM deletion_requests dr
         JOIN users u ON u.id = dr.user_id
         LEFT JOIN users h ON h.id = dr.handled_by
        WHERE dr.id = $1`,
      [requestId],
    );
    const r = rows[0];
    return {
      id: r.id,
      user: {
        id: r.user_id,
        displayName: r.user_name,
        avatarUrl: r.user_avatar,
        phone: r.user_phone,
      },
      receivedAt: toVnIso(r.received_at)!,
      dueAt: toVnIso(r.due_at)!,
      handledBy: r.handler_id
        ? { id: r.handler_id, displayName: r.handler_name!, avatarUrl: r.handler_avatar }
        : null,
      result: r.result,
    };
  }
}
