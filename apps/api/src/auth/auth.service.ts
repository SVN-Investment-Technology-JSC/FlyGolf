import { Inject, Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DbService } from '../database/db.service';
import { ApiError, FieldError } from '../common/api-error';
import { AUTH_CONFIG, AuthConfig } from './auth.config';
import { OTP_SENDER, OtpSender } from './otp-sender';
import { RateLimiter } from './rate-limiter';
import { hmac, randomOtp, randomToken, safeEqual, sha256, signAccess, verifyAccess } from './tokens';

export type ClientKind = 'web' | 'mobile';
export const ROLES = ['golfer', 'partner', 'admin_manager', 'admin_operator'] as const;
export type Role = (typeof ROLES)[number];

export interface Me { id: string; displayName: string; avatarUrl: string | null; roles: Role[] }

export interface IssuedSession {
  user: Me;
  accessToken: string;
  accessExpEpochMs: number;
  refreshToken: string;
  csrfToken: string | null;
}

export interface AuthContext { userId: string; sessionId: string; roles: Role[]; channel: ClientKind }

/** Số điện thoại Việt Nam về E.164: 0912345678, 84912345678 hoặc +84912345678. */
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

@Injectable()
export class AuthService {
  private readonly otpIp: RateLimiter;
  private readonly refreshIp: RateLimiter;

  constructor(
    private readonly db: DbService,
    @Inject(AUTH_CONFIG) readonly cfg: AuthConfig,
    @Inject(OTP_SENDER) private readonly sender: OtpSender,
  ) {
    this.otpIp = new RateLimiter(30, 60 * 60 * 1000);
    this.refreshIp = new RateLimiter(120, 60 * 60 * 1000);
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
          failure = user; // chưa tiêu thụ mã: người dùng bổ sung tên và điều khoản rồi gửi lại cùng mã
        } else {
          await c.query('UPDATE otp_challenges SET consumed_at = now(), user_id = $2 WHERE id = $1', [ch.id, user.id]);
          issued = await this.createSession(c, user, client as ClientKind);
        }
      }
      await c.query('COMMIT'); // commit cả khi thất bại: số lần thử sai phải được ghi lại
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

  // ------------------------------------------------------------ Phiên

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
   * Làm mới phiên bằng refresh token (xoay vòng: mỗi token dùng một lần).
   * `source`: cookie (web) hoặc body (mobile) phải khớp kênh của phiên.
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
    if (rotated.rowCount !== 1) throw ApiError.unauthenticated(); // token vừa bị dùng ở chỗ khác
    const user = toMe((await this.db.pool.query(ME_SQL, [s.user_id])).rows[0]);
    const access = signAccess(this.cfg.jwtSecret, { sub: s.user_id, sid: s.id }, this.cfg.accessTtlSeconds);
    return { user, accessToken: access.token, accessExpEpochMs: access.exp * 1000, refreshToken, csrfToken };
  }

  /** Double-submit: header khớp cookie và khớp băm đã lưu cho phiên. */
  csrfValid(header: string | undefined, cookie: string | undefined, storedHash: string | null): boolean {
    if (!header || !cookie || !storedHash) return false;
    return safeEqual(header, cookie) && safeEqual(sha256(header), storedHash);
  }

  async revoke(sessionId: string): Promise<void> {
    await this.db.pool.query('UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [sessionId]);
  }

  /** Tìm phiên cho đăng xuất: ưu tiên access token còn hạn, không thì refresh token (cookie). */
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

  // ------------------------------------------------------------ Xác thực mỗi request

  /** Vai trò đọc từ DB ở mỗi request (không nằm trong token), nên đổi vai trò có hiệu lực ngay. */
  async authenticate(accessToken: string): Promise<AuthContext> {
    const claims = verifyAccess(this.cfg.jwtSecret, accessToken);
    if (!claims) throw ApiError.unauthenticated();
    const { rows } = await this.db.pool.query<{ id: string; channel: ClientKind; roles: string[]; status: string }>(
      `SELECT s.id, s.channel, u.roles, u.status
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id = $1 AND s.user_id = $2 AND s.revoked_at IS NULL AND s.expires_at > now()`, [claims.sid, claims.sub]);
    const r = rows[0];
    if (!r) throw ApiError.unauthenticated();
    if (r.status !== 'active') throw ApiError.forbidden('Tài khoản đã bị khóa hoặc đã xóa.');
    return { userId: claims.sub, sessionId: r.id, roles: r.roles as Role[], channel: r.channel };
  }

  async getMe(userId: string): Promise<Me> {
    const r = (await this.db.pool.query(ME_SQL, [userId])).rows[0];
    if (!r) throw ApiError.unauthenticated();
    return toMe(r);
  }
}
