import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { PoolClient } from 'pg';
import { DbService } from '../database/db.service';
import { ApiError, FieldError } from '../common/api-error';
import { isUuid, toVnIso } from '../common/time';
import { AUTH_CONFIG, AuthConfig } from './auth.config';
import { OTP_SENDER, OtpSender } from './otp-sender';
import { RateLimiter } from './rate-limiter';
import { hmac, randomOtp, randomToken, safeEqual, sha256, signAccess, verifyAccess } from './tokens';
import { buildOtpAuthUrl, generateTotpSecret, verifyTotpCode } from './totp';

export type ClientKind = 'web' | 'mobile';
export const ROLES = ['golfer', 'partner', 'admin_manager', 'admin_operator'] as const;
export type Role = (typeof ROLES)[number];

export interface GolferProfile { areaId: string | null; region: string | null; handicap: number | null; phoneShareConsent?: boolean }
export interface DeletionRequestBrief { receivedAt: string; dueAt: string }
export interface AdminMfaStatus { enrolled: boolean; verified: boolean }
export interface Me {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  roles: Role[];
  phoneShareConsent?: boolean;
  profile?: GolferProfile | null;
  deletionRequest?: DeletionRequestBrief | null;
  mfa?: AdminMfaStatus | null;
}

export interface IssuedSession {
  user: Me;
  accessToken: string;
  accessExpEpochMs: number;
  refreshToken: string;
  csrfToken: string | null;
}

export interface AuthContext {
  userId: string;
  sessionId: string;
  roles: Role[];
  channel: ClientKind;
  mfaEnrolled: boolean;
  mfaVerified: boolean;
}

/** Normalize Vietnamese phone numbers to E.164: 0912345678, 84912345678 or +84912345678. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/[\s.\-()]/g, '');
  let e164: string;
  if (/^0[1-9]\d{8}$/.test(digits)) e164 = `+84${digits.slice(1)}`;
  else if (/^84[1-9]\d{8}$/.test(digits)) e164 = `+${digits}`;
  else if (/^\+84[1-9]\d{8}$/.test(digits)) e164 = digits;
  else return null;
  return e164;
}

const ME_SQL = `SELECT id, display_name, avatar_url, roles, status FROM users WHERE id = $1`;
const toMe = (r: { id: string; display_name: string; avatar_url: string | null; roles: string[] }): Me => ({
  id: r.id, displayName: r.display_name, avatarUrl: r.avatar_url, roles: r.roles as Role[],
});

function detectImageExt(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

@Injectable()
export class AuthService {
  private readonly otpIp: RateLimiter;
  private readonly refreshIp: RateLimiter;
  private readonly mfaAttempts: RateLimiter;

  constructor(
    private readonly db: DbService,
    @Inject(AUTH_CONFIG) readonly cfg: AuthConfig,
    @Inject(OTP_SENDER) private readonly sender: OtpSender,
  ) {
    this.otpIp = new RateLimiter(30, 60 * 60 * 1000);
    this.refreshIp = new RateLimiter(120, 60 * 60 * 1000);
    this.mfaAttempts = new RateLimiter(5, 5 * 60 * 1000);
  }

  // ------------------------------------------------------------ OTP

  async requestOtp(phoneRaw: unknown, ip: string) {
    const phone = normalizePhone(phoneRaw);
    if (!phone) throw ApiError.validation([{ field: 'phone', code: 'INVALID', message: 'Số điện thoại chưa đúng.' }]);
    if (!this.otpIp.allow(`req:${ip}`)) throw ApiError.rateLimited();

    const { rows } = await this.db.pool.query<{ last_age: number | null; sent_hour: string }>(
      `SELECT extract(epoch FROM now() - max(sent_at))::float AS last_age,
              count(*) FILTER (WHERE sent_at > now() - interval '1 hour') AS sent_hour
         FROM otp_challenges WHERE phone = $1`, [phone]);
    const { last_age, sent_hour } = rows[0];
    if ((last_age !== null && last_age < this.cfg.otpResendAfterSeconds) || Number(sent_hour) >= this.cfg.otpMaxSendsPerHour) {
      throw ApiError.rateLimited('Bạn đã yêu cầu mã quá nhiều lần, vui lòng thử lại sau.');
    }

    const code = this.cfg.devFixedOtp ?? randomOtp();
    await this.db.pool.query(
      `INSERT INTO otp_challenges (user_id, phone, code_hash, expires_at)
       VALUES ((SELECT id FROM users WHERE phone = $1), $1, $2, now() + make_interval(secs => $3))`,
      [phone, this.codeHash(phone, code), this.cfg.otpTtlSeconds]);
    await this.sender.send(phone, code);
    return { expiresInSeconds: this.cfg.otpTtlSeconds, resendAfterSeconds: this.cfg.otpResendAfterSeconds };
  }

  async verifyOtp(body: Record<string, unknown>, ip: string): Promise<IssuedSession> {
    const phone = normalizePhone(body.phone);
    const code = typeof body.code === 'string' ? body.code : '';
    const client = body.client;
    const errors: FieldError[] = [];
    if (!phone) errors.push({ field: 'phone', code: 'INVALID', message: 'Số điện thoại chưa đúng.' });
    if (!/^[0-9]{6}$/.test(code)) errors.push({ field: 'code', code: 'INVALID', message: 'Mã OTP gồm 6 chữ số.' });
    if (client !== 'web' && client !== 'mobile') errors.push({ field: 'client', code: 'INVALID', message: 'client phải là web hoặc mobile.' });
    if (errors.length) throw ApiError.validation(errors);
    if (!this.otpIp.allow(`verify:${ip}`)) throw ApiError.rateLimited();

    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const termsVersion = typeof body.termsVersion === 'string' ? body.termsVersion.trim() : '';
    if (displayName.length > 60) throw ApiError.validation([{ field: 'displayName', code: 'MAX', message: 'Tối đa 60 ký tự.' }]);

    const c = await this.db.pool.connect();
    let failure: ApiError | null = null;
    let issued: IssuedSession | null = null;
    try {
      await c.query('BEGIN');
      const ch = (await c.query<{ id: string; code_hash: string; attempts: number; expired: boolean }>(
        `SELECT id, code_hash, attempts, expires_at <= now() AS expired FROM otp_challenges
          WHERE phone = $1 AND consumed_at IS NULL ORDER BY sent_at DESC LIMIT 1 FOR UPDATE`, [phone])).rows[0];

      if (!ch) {
        failure = ApiError.validation([{ field: 'code', code: 'INVALID', message: 'Mã OTP không đúng.' }]);
      } else if (ch.attempts >= this.cfg.otpMaxAttempts) {
        failure = ApiError.rateLimited('Bạn đã nhập sai quá nhiều lần, vui lòng yêu cầu mã mới.');
      } else if (ch.expired) {
        failure = ApiError.validation([{ field: 'code', code: 'EXPIRED', message: 'Mã OTP đã hết hạn.' }]);
      } else if (!safeEqual(ch.code_hash, this.codeHash(phone as string, code))) {
        await c.query('UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $1', [ch.id]);
        failure = ApiError.validation([{ field: 'code', code: 'INVALID', message: 'Mã OTP không đúng.' }]);
      } else {
        const user = await this.findOrCreateUser(c, phone as string, displayName, termsVersion);
        if (user instanceof ApiError) {
          failure = user; // code not consumed yet: the user adds name and terms, then resends the same code
        } else {
          await c.query('UPDATE otp_challenges SET consumed_at = now(), user_id = $2 WHERE id = $1', [ch.id, user.id]);
          issued = await this.createSession(c, user, client as ClientKind);
        }
      }
      await c.query('COMMIT'); // commit even on failure: failed attempts must be recorded
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    if (failure) throw failure;
    return issued as unknown as IssuedSession;
  }

  private async findOrCreateUser(c: PoolClient, phone: string, displayName: string, termsVersion: string): Promise<Me | ApiError> {
    const existing = (await c.query<{ id: string; display_name: string; avatar_url: string | null; roles: string[]; status: string }>(
      `SELECT id, display_name, avatar_url, roles, status FROM users WHERE phone = $1 FOR UPDATE`, [phone])).rows[0];
    if (existing) {
      if (existing.status !== 'active') return ApiError.forbidden('Tài khoản đã bị khóa hoặc đã xóa.');
      if (termsVersion) await this.recordTerms(c, existing.id, termsVersion);
      return toMe(existing);
    }
    const missing: FieldError[] = [];
    if (!displayName) missing.push({ field: 'displayName', code: 'REQUIRED', message: 'Vui lòng nhập tên hiển thị.' });
    if (!termsVersion) missing.push({ field: 'termsVersion', code: 'REQUIRED', message: 'Vui lòng đồng ý điều khoản.' });
    if (missing.length) return ApiError.validation(missing);
    const row = (await c.query<{ id: string }>(
      `INSERT INTO users (phone, display_name, roles) VALUES ($1, $2, ARRAY['golfer']) RETURNING id`, [phone, displayName])).rows[0];
    await this.recordTerms(c, row.id, termsVersion);
    return { id: row.id, displayName, avatarUrl: null, roles: ['golfer'] };
  }

  private async recordTerms(c: PoolClient, userId: string, version: string) {
    await c.query(
      `INSERT INTO consents (user_id, type, version)
       SELECT $1, 'terms_privacy', $2
        WHERE NOT EXISTS (SELECT 1 FROM consents WHERE user_id = $1 AND type = 'terms_privacy' AND version = $2 AND revoked_at IS NULL)`,
      [userId, version]);
  }

  private codeHash(phone: string, code: string) {
    return hmac(this.cfg.jwtSecret, `${phone}:${code}`);
  }

  // ------------------------------------------------------------ Sessions

  private async createSession(c: PoolClient | DbService['pool'], user: Me, client: ClientKind): Promise<IssuedSession> {
    const refreshToken = randomToken(48);
    const csrfToken = client === 'web' ? randomToken(24) : null;
    const { rows } = await c.query<{ id: string }>(
      `INSERT INTO sessions (user_id, expires_at, channel, refresh_token_hash, csrf_token_hash)
       VALUES ($1, now() + make_interval(secs => $2), $3, $4, $5) RETURNING id`,
      [user.id, this.cfg.refreshTtlSeconds, client, sha256(refreshToken), csrfToken ? sha256(csrfToken) : null]);
    const access = signAccess(this.cfg.jwtSecret, { sub: user.id, sid: rows[0].id }, this.cfg.accessTtlSeconds);
    return { user, accessToken: access.token, accessExpEpochMs: access.exp * 1000, refreshToken, csrfToken };
  }

  /**
   * Refresh the session with a refresh token (rotation: each token is single-use).
   * `source`: cookie (web) or body (mobile) must match the session's channel.
   */
  async refresh(input: { refreshToken: string | undefined; source: 'cookie' | 'body'; csrfHeader: string | undefined; csrfCookie: string | undefined; ip: string }): Promise<IssuedSession> {
    if (!this.refreshIp.allow(`refresh:${input.ip}`)) throw ApiError.rateLimited();
    if (!input.refreshToken) throw ApiError.unauthenticated();
    const oldHash = sha256(input.refreshToken);
    const s = (await this.db.pool.query<{ id: string; user_id: string; channel: ClientKind; csrf_token_hash: string | null; status: string }>(
      `SELECT s.id, s.user_id, s.channel, s.csrf_token_hash, u.status
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.refresh_token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now()`, [oldHash])).rows[0];
    if (!s) throw ApiError.unauthenticated();
    if ((s.channel === 'web') !== (input.source === 'cookie')) throw ApiError.unauthenticated();
    if (s.channel === 'web' && !this.csrfValid(input.csrfHeader, input.csrfCookie, s.csrf_token_hash)) {
      throw ApiError.forbidden('Mã CSRF không hợp lệ.');
    }
    if (s.status !== 'active') {
      await this.revoke(s.id);
      throw ApiError.forbidden('Tài khoản đã bị khóa hoặc đã xóa.');
    }

    const refreshToken = randomToken(48);
    const csrfToken = s.channel === 'web' ? randomToken(24) : null;
    const rotated = await this.db.pool.query(
      `UPDATE sessions SET refresh_token_hash = $2, csrf_token_hash = $3, rotated_at = now(), last_used_at = now(),
              expires_at = now() + make_interval(secs => $4)
        WHERE id = $1 AND refresh_token_hash = $5 AND revoked_at IS NULL`,
      [s.id, sha256(refreshToken), csrfToken ? sha256(csrfToken) : null, this.cfg.refreshTtlSeconds, oldHash]);
    if (rotated.rowCount !== 1) throw ApiError.unauthenticated(); // token was just used elsewhere
    const user = toMe((await this.db.pool.query(ME_SQL, [s.user_id])).rows[0]);
    const access = signAccess(this.cfg.jwtSecret, { sub: s.user_id, sid: s.id }, this.cfg.accessTtlSeconds);
    return { user, accessToken: access.token, accessExpEpochMs: access.exp * 1000, refreshToken, csrfToken };
  }

  /** Double-submit: header matches the cookie and the hash stored for the session. */
  csrfValid(header: string | undefined, cookie: string | undefined, storedHash: string | null): boolean {
    if (!header || !cookie || !storedHash) return false;
    return safeEqual(header, cookie) && safeEqual(sha256(header), storedHash);
  }

  async revoke(sessionId: string): Promise<void> {
    await this.db.pool.query('UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [sessionId]);
  }

  /** Find the session for logout: prefer a valid access token, else the refresh token (cookie). */
  async findSessionForLogout(accessToken: string | undefined, refreshToken: string | undefined) {
    if (accessToken) {
      const claims = verifyAccess(this.cfg.jwtSecret, accessToken);
      if (claims) {
        const r = await this.db.pool.query<{ id: string; csrf_token_hash: string | null }>(
          'SELECT id, csrf_token_hash FROM sessions WHERE id = $1 AND user_id = $2', [claims.sid, claims.sub]);
        if (r.rows[0]) return r.rows[0];
      }
    }
    if (refreshToken) {
      const r = await this.db.pool.query<{ id: string; csrf_token_hash: string | null }>(
        'SELECT id, csrf_token_hash FROM sessions WHERE refresh_token_hash = $1', [sha256(refreshToken)]);
      if (r.rows[0]) return r.rows[0];
    }
    return null;
  }

  // ------------------------------------------------------------ Per-request authentication

  /** Roles are read from the DB on each request (not in the token), so role changes take effect immediately. */
  async authenticate(accessToken: string): Promise<AuthContext> {
    const claims = verifyAccess(this.cfg.jwtSecret, accessToken);
    if (!claims) throw ApiError.unauthenticated();
    const { rows } = await this.db.pool.query<{
      id: string;
      channel: ClientKind;
      roles: string[];
      status: string;
      totp_secret: string | null;
      mfa_verified_at: Date | null;
    }>(
      `SELECT s.id, s.channel, u.roles, u.status, u.totp_secret, s.mfa_verified_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id = $1 AND s.user_id = $2 AND s.revoked_at IS NULL AND s.expires_at > now()`, [claims.sid, claims.sub]);
    const r = rows[0];
    if (!r) throw ApiError.unauthenticated();
    if (r.status !== 'active') throw ApiError.forbidden('Tài khoản đã bị khóa hoặc đã xóa.');
    return {
      userId: claims.sub,
      sessionId: r.id,
      roles: r.roles as Role[],
      channel: r.channel,
      mfaEnrolled: Boolean(r.totp_secret),
      mfaVerified: Boolean(r.mfa_verified_at),
    };
  }

  async getMe(userId: string, sessionId?: string): Promise<Me & { profile: GolferProfile | null }> {
    const r = (
      await this.db.pool.query<{
        id: string;
        display_name: string;
        avatar_url: string | null;
        roles: string[];
        totp_secret: string | null;
        has_profile: boolean;
        area_id: string | null;
        region: string | null;
        handicap: string | null;
        phone_share_consent: boolean;
        del_received_at: Date | null;
        del_due_at: Date | null;
      }>(
        `SELECT u.id, u.display_name, u.avatar_url, u.roles, u.totp_secret,
                (gp.user_id IS NOT NULL) AS has_profile, gp.area_id, gp.region, gp.handicap,
                EXISTS (
                  SELECT 1 FROM consents con
                   WHERE con.user_id = u.id AND con.type = 'phone_share' AND con.revoked_at IS NULL
                ) AS phone_share_consent,
                dr.received_at AS del_received_at,
                dr.due_at AS del_due_at
           FROM users u
           LEFT JOIN golfer_profiles gp ON gp.user_id = u.id
           LEFT JOIN LATERAL (
             SELECT received_at, due_at
               FROM deletion_requests
              WHERE user_id = u.id AND result IS NULL
              ORDER BY received_at DESC
              LIMIT 1
           ) dr ON true
          WHERE u.id = $1`,
        [userId],
      )
    ).rows[0];
    if (!r) throw ApiError.unauthenticated();

    const isAdmin = r.roles.includes('admin_manager') || r.roles.includes('admin_operator');
    let mfa: AdminMfaStatus | null = null;
    if (isAdmin) {
      let verified = false;
      if (sessionId) {
        const sRes = await this.db.pool.query<{ mfa_verified_at: Date | null }>(
          `SELECT mfa_verified_at FROM sessions WHERE id = $1 AND user_id = $2`,
          [sessionId, userId],
        );
        verified = Boolean(sRes.rows[0]?.mfa_verified_at);
      }
      mfa = { enrolled: Boolean(r.totp_secret), verified };
    }

    return {
      ...toMe(r),
      phoneShareConsent: r.phone_share_consent,
      deletionRequest: r.del_received_at && r.del_due_at
        ? { receivedAt: toVnIso(r.del_received_at)!, dueAt: toVnIso(r.del_due_at)! }
        : null,
      mfa,
      profile: r.has_profile
        ? {
            areaId: r.area_id,
            region: r.region,
            handicap: r.handicap === null ? null : Number(r.handicap),
          }
        : null,
    };
  }

  async updateProfile(userId: string, body: Record<string, unknown>): Promise<GolferProfile> {
    const errors: FieldError[] = [];
    const hasAreaId = Object.prototype.hasOwnProperty.call(body, 'areaId');
    const hasRegion = Object.prototype.hasOwnProperty.call(body, 'region');
    const hasHandicap = Object.prototype.hasOwnProperty.call(body, 'handicap');
    const hasPhoneShareConsent = Object.prototype.hasOwnProperty.call(body, 'phoneShareConsent');

    // Accepts areaId (UUID referencing areas.id) or region (string or UUID).
    let areaId: string | null | undefined;
    let region: string | null | undefined;
    let updateArea = false;
    let updateRegion = false;

    const candidateAreaId = hasAreaId ? body.areaId : hasRegion && isUuid(body.region) ? body.region : undefined;
    if (hasAreaId || (hasRegion && isUuid(body.region))) {
      updateArea = true;
      if (candidateAreaId === null) {
        areaId = null;
        region = null;
        updateRegion = true;
      } else if (isUuid(candidateAreaId)) {
        const area = (
          await this.db.pool.query<{ id: string; name: string }>(
            `SELECT id, name FROM areas WHERE id = $1 AND is_active = true`,
            [candidateAreaId],
          )
        ).rows[0];
        if (!area) {
          errors.push({ field: 'areaId', code: 'NOT_FOUND', message: 'Khu vực không tồn tại hoặc đã ngưng hoạt động.' });
        } else {
          areaId = area.id;
          region = area.name;
          updateRegion = true;
        }
      } else {
        errors.push({ field: 'areaId', code: 'INVALID', message: 'areaId phải là UUID hợp lệ hoặc null.' });
      }
    } else if (hasRegion) {
      updateRegion = true;
      if (body.region === null) {
        region = null;
        areaId = null;
        updateArea = true;
      } else if (typeof body.region === 'string') {
        const trimmed = body.region.trim();
        if (trimmed.length > 100) {
          errors.push({ field: 'region', code: 'MAX', message: 'Khu vực tối đa 100 ký tự.' });
        } else {
          region = trimmed || null;
        }
      } else {
        errors.push({ field: 'region', code: 'INVALID', message: 'Khu vực phải là chuỗi hoặc null.' });
      }
    }

    let handicap: number | null | undefined;
    if (hasHandicap) {
      if (body.handicap === null) {
        handicap = null;
      } else if (typeof body.handicap === 'number' && Number.isFinite(body.handicap)) {
        if (body.handicap < 0 || body.handicap > 54) {
          errors.push({ field: 'handicap', code: 'RANGE', message: 'Handicap phải từ 0 đến 54.' });
        } else if (Math.abs(Math.round(body.handicap * 10) - body.handicap * 10) > 1e-9) {
          errors.push({ field: 'handicap', code: 'PRECISION', message: 'Handicap chỉ nhận tối đa 1 chữ số thập phân.' });
        } else {
          handicap = Math.round(body.handicap * 10) / 10;
        }
      } else {
        errors.push({ field: 'handicap', code: 'INVALID', message: 'Handicap phải là số hoặc null.' });
      }
    }

    let phoneShareConsent: boolean | undefined;
    if (hasPhoneShareConsent) {
      if (typeof body.phoneShareConsent !== 'boolean') {
        errors.push({ field: 'phoneShareConsent', code: 'INVALID', message: 'phoneShareConsent phải là boolean.' });
      } else {
        phoneShareConsent = body.phoneShareConsent;
      }
    }

    if (errors.length) throw ApiError.validation(errors);

    const { rows } = await this.db.pool.query<{ area_id: string | null; region: string | null; handicap: string | null }>(
      `INSERT INTO golfer_profiles (user_id, area_id, region, handicap)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE SET
         area_id = CASE WHEN $5 THEN EXCLUDED.area_id ELSE golfer_profiles.area_id END,
         region = CASE WHEN $6 THEN EXCLUDED.region ELSE golfer_profiles.region END,
         handicap = CASE WHEN $7 THEN EXCLUDED.handicap ELSE golfer_profiles.handicap END
       RETURNING area_id, region, handicap`,
      [userId, areaId ?? null, region ?? null, handicap ?? null, updateArea, updateRegion, hasHandicap],
    );

    if (phoneShareConsent === true) {
      await this.db.pool.query(
        `INSERT INTO consents (user_id, type, version)
         SELECT $1, 'phone_share', '1.0'
          WHERE NOT EXISTS (
            SELECT 1 FROM consents WHERE user_id = $1 AND type = 'phone_share' AND revoked_at IS NULL
          )`,
        [userId],
      );
    } else if (phoneShareConsent === false) {
      await this.db.pool.query(
        `UPDATE consents SET revoked_at = now()
          WHERE user_id = $1 AND type = 'phone_share' AND revoked_at IS NULL`,
        [userId],
      );
    }

    const p = rows[0];
    const result: GolferProfile = {
      areaId: p.area_id,
      region: p.region,
      handicap: p.handicap === null ? null : Number(p.handicap),
    };
    if (hasPhoneShareConsent) {
      const consentRes = await this.db.pool.query<{ active: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM consents WHERE user_id = $1 AND type = 'phone_share' AND revoked_at IS NULL
         ) AS active`,
        [userId],
      );
      result.phoneShareConsent = consentRes.rows[0]?.active ?? false;
    }
    return result;
  }

  // ------------------------------------------------------------ Avatar

  avatarDir(): string {
    return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'), 'avatars');
  }

  async uploadAvatar(userId: string, file: { buffer: Buffer; mimetype: string; size: number } | undefined): Promise<{ avatarUrl: string }> {
    if (!file || !file.buffer?.length) {
      throw ApiError.validation([{ field: 'file', code: 'REQUIRED', message: 'Vui lòng chọn ảnh đại diện.' }]);
    }
    if (file.size > 2 * 1024 * 1024) {
      throw ApiError.validation([{ field: 'file', code: 'MAX_SIZE', message: 'Ảnh tối đa 2MB.' }]);
    }

    const ext = detectImageExt(file.buffer);
    if (!ext) {
      throw ApiError.validation([{ field: 'file', code: 'INVALID_TYPE', message: 'Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.' }]);
    }

    const dir = this.avatarDir();
    await mkdir(dir, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    await writeFile(path.join(dir, filename), file.buffer);

    const avatarUrl = `/api/v1/uploads/avatars/${filename}`;
    const prev = (await this.db.pool.query<{ avatar_url: string | null }>(`SELECT avatar_url FROM users WHERE id = $1`, [userId])).rows[0];
    await this.db.pool.query(`UPDATE users SET avatar_url = $2 WHERE id = $1`, [userId, avatarUrl]);

    const prefix = '/api/v1/uploads/avatars/';
    if (prev?.avatar_url?.startsWith(prefix)) {
      const oldName = path.basename(prev.avatar_url);
      await unlink(path.join(dir, oldName)).catch(() => undefined);
    }
    return { avatarUrl };
  }

  // ------------------------------------------------------------ Account deletion request (NFR-02)

  async requestAccountDeletion(userId: string): Promise<{ id: string; receivedAt: string; dueAt: string }> {
    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT id FROM users WHERE id = $1 FOR UPDATE`, [userId]);

      const existing = await client.query<{ id: string; received_at: Date; due_at: Date }>(
        `SELECT id, received_at, due_at
           FROM deletion_requests
          WHERE user_id = $1 AND result IS NULL
          ORDER BY received_at DESC
          LIMIT 1`,
        [userId],
      );
      if (existing.rows[0]) {
        await client.query('COMMIT');
        return {
          id: existing.rows[0].id,
          receivedAt: toVnIso(existing.rows[0].received_at)!,
          dueAt: toVnIso(existing.rows[0].due_at)!,
        };
      }

      const ins = await client.query<{ id: string; received_at: Date; due_at: Date }>(
        `INSERT INTO deletion_requests (user_id, received_at, due_at)
         SELECT $1, ts, ts + interval '7 days'
           FROM (SELECT now() AS ts) t
         RETURNING id, received_at, due_at`,
        [userId],
      );
      const row = ins.rows[0];
      await client.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload)
         VALUES ('account.deletion_requested', 'user', $1, $1, 'golfer', $2::jsonb)`,
        [userId, JSON.stringify({ deletionRequestId: row.id, dueAt: toVnIso(row.due_at) })],
      );
      await client.query('COMMIT');
      return {
        id: row.id,
        receivedAt: toVnIso(row.received_at)!,
        dueAt: toVnIso(row.due_at)!,
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  // ------------------------------------------------------------ Admin TOTP MFA (NFR-04, T22)

  async setupAdminMfa(userId: string): Promise<{ otpauthUrl: string; secret: string }> {
    const uRes = await this.db.pool.query<{
      phone: string;
      email: string | null;
      totp_secret: string | null;
    }>(`SELECT phone, email, totp_secret FROM users WHERE id = $1`, [userId]);
    const user = uRes.rows[0];
    if (!user) throw ApiError.unauthenticated();
    if (user.totp_secret) {
      throw new ApiError(409, 'INVALID_STATE', 'Tài khoản đã thiết lập xác thực 2 lớp.');
    }

    const secret = generateTotpSecret();
    await this.db.pool.query(`UPDATE users SET totp_pending_secret = $2 WHERE id = $1`, [userId, secret]);
    return {
      secret,
      otpauthUrl: buildOtpAuthUrl({ secret, accountLabel: user.email ?? user.phone }),
    };
  }

  async verifyAdminMfa(
    userId: string,
    sessionId: string,
    codeRaw: unknown,
  ): Promise<{ mfa: AdminMfaStatus }> {
    const code = typeof codeRaw === 'string' ? codeRaw.trim() : '';
    if (!/^\d{6}$/.test(code)) {
      throw ApiError.validation([
        { field: 'code', code: 'INVALID_FORMAT', message: 'Mã xác thực phải gồm đúng 6 chữ số.' },
      ]);
    }
    if (!this.mfaAttempts.allow(`mfa:${userId}`)) {
      throw ApiError.rateLimited('Bạn đã nhập sai mã xác thực quá nhiều lần, vui lòng thử lại sau.');
    }

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      const uRes = await client.query<{
        totp_secret: string | null;
        totp_pending_secret: string | null;
      }>(`SELECT totp_secret, totp_pending_secret FROM users WHERE id = $1 FOR UPDATE`, [userId]);
      const user = uRes.rows[0];
      if (!user) throw ApiError.unauthenticated();

      const activeSecret = user.totp_secret ?? user.totp_pending_secret;
      if (!activeSecret) {
        throw new ApiError(403, 'MFA_SETUP_REQUIRED', 'Tài khoản chưa thiết lập xác thực 2 lớp.');
      }

      if (!verifyTotpCode(activeSecret, code)) {
        throw ApiError.validation([
          { field: 'code', code: 'INVALID', message: 'Mã xác thực chưa đúng hoặc đã hết hạn.' },
        ]);
      }

      // Promote pending secret on first successful verification.
      if (!user.totp_secret && user.totp_pending_secret) {
        await client.query(
          `UPDATE users SET totp_secret = totp_pending_secret, totp_pending_secret = NULL WHERE id = $1`,
          [userId],
        );
      }

      await client.query(`UPDATE sessions SET mfa_verified_at = now() WHERE id = $1 AND user_id = $2`, [
        sessionId,
        userId,
      ]);

      await client.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, payload)
         VALUES ('admin.login', 'user', $1, $1, 'admin', $2::jsonb)`,
        [userId, JSON.stringify({ mfaVerified: true, firstEnroll: !user.totp_secret })],
      );

      await client.query('COMMIT');
      return { mfa: { enrolled: true, verified: true } };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }
}
