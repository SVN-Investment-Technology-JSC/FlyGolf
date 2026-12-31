import {
  Body, Controller, Get, HttpCode, Inject, NotFoundException, Param,
  Patch, Post, Req, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ApiError } from '../common/api-error';
import { AUTH_CONFIG, AuthConfig } from './auth.config';
import { AuthedRequest, Public, Roles, SkipMfa } from './auth.guard';
import { AuthService, IssuedSession } from './auth.service';
import { clearSessionCookies, COOKIE, CookieResponse, parseCookies, writeSessionCookies } from './cookies';

type Req_ = AuthedRequest & { ip?: string };
type Res_ = CookieResponse;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const bearerOf = (req: Req_) => {
  const h = first(req.headers.authorization);
  return h?.startsWith('Bearer ') ? h.slice(7).trim() || undefined : undefined;
};

@Controller('v1')
export class AuthController {
  constructor(private readonly auth: AuthService, @Inject(AUTH_CONFIG) private readonly cfg: AuthConfig) {}

  @Public()
  @Post('auth/otp/request')
  @HttpCode(200)
  requestOtp(@Body() body: Record<string, unknown> | undefined, @Req() req: Req_) {
    return this.auth.requestOtp(body?.phone, req.ip ?? 'unknown');
  }

  @Public()
  @Post('auth/otp/verify')
  @HttpCode(200)
  async verifyOtp(@Body() body: Record<string, unknown> | undefined, @Req() req: Req_, @Res({ passthrough: true }) res: Res_) {
    const issued = await this.auth.verifyOtp(body ?? {}, req.ip ?? 'unknown');
    return this.respond(issued, res);
  }

  @Public()
  @Post('auth/refresh')
  @HttpCode(200)
  async refresh(@Body() body: { refreshToken?: unknown } | undefined, @Req() req: Req_, @Res({ passthrough: true }) res: Res_) {
    const cookies = parseCookies(first(req.headers.cookie));
    const fromBody = typeof body?.refreshToken === 'string' ? body.refreshToken : undefined;
    const issued = await this.auth.refresh({
      refreshToken: fromBody ?? cookies[COOKIE.refresh],
      source: fromBody ? 'body' : 'cookie',
      csrfHeader: first(req.headers['x-csrf-token']),
      csrfCookie: cookies[COOKIE.csrf],
      ip: req.ip ?? 'unknown',
    });
    return this.respond(issued, res);
  }

  // Idempotent: already logged out or expired token still returns 204 and still clears cookies.
  @Public()
  @Post('auth/logout')
  @HttpCode(204)
  async logout(@Req() req: Req_, @Res({ passthrough: true }) res: Res_) {
    const cookies = parseCookies(first(req.headers.cookie));
    const bearer = bearerOf(req);
    const viaCookie = !bearer && Boolean(cookies[COOKIE.session] || cookies[COOKIE.refresh]);
    const session = await this.auth.findSessionForLogout(bearer ?? cookies[COOKIE.session], cookies[COOKIE.refresh]);

    if (viaCookie) {
      const header = first(req.headers['x-csrf-token']);
      const ok = session ? this.auth.csrfValid(header, cookies[COOKIE.csrf], session.csrf_token_hash) : Boolean(header) && header === cookies[COOKIE.csrf];
      if (!ok) throw ApiError.forbidden('Mã CSRF không hợp lệ.');
    }
    if (session) await this.auth.revoke(session.id);
    clearSessionCookies(res, this.cfg);
  }

  @Get('me')
  async me(@Req() req: Req_) {
    const auth = req.auth as NonNullable<Req_['auth']>;
    return this.auth.getMe(auth.userId, auth.sessionId);
  }

  @Post('me/deletion-request')
  @HttpCode(200)
  requestDeletion(@Req() req: Req_) {
    return this.auth.requestAccountDeletion((req.auth as NonNullable<Req_['auth']>).userId);
  }

  @Post('admin/mfa/setup')
  @Roles('admin_manager', 'admin_operator')
  @SkipMfa()
  @HttpCode(200)
  setupAdminMfa(@Req() req: Req_) {
    return this.auth.setupAdminMfa((req.auth as NonNullable<Req_['auth']>).userId);
  }

  @Post('admin/mfa/verify')
  @Roles('admin_manager', 'admin_operator')
  @SkipMfa()
  @HttpCode(200)
  verifyAdminMfa(@Body() body: { code?: unknown } | undefined, @Req() req: Req_) {
    const auth = req.auth as NonNullable<Req_['auth']>;
    return this.auth.verifyAdminMfa(auth.userId, auth.sessionId, body?.code);
  }

  @Patch('me/profile')
  async updateProfile(@Body() body: Record<string, unknown> | undefined, @Req() req: Req_) {
    return this.auth.updateProfile((req.auth as NonNullable<Req_['auth']>).userId, body ?? {});
  }

  @Post('me/avatar')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  async uploadAvatar(
    @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number } | undefined,
    @Req() req: Req_,
  ) {
    return this.auth.uploadAvatar((req.auth as NonNullable<Req_['auth']>).userId, file);
  }

  @Public()
  @Get('uploads/avatars/:filename')
  getAvatar(
    @Param('filename') filename: string,
    @Res() res: { setHeader(k: string, v: string): void; sendFile(p: string): void },
  ) {
    if (!/^[0-9a-f-]+\.(jpg|png|webp)$/.test(filename)) throw new NotFoundException();
    const filePath = path.join(this.auth.avatarDir(), filename);
    if (!existsSync(filePath)) throw new NotFoundException();
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  }

  /** Web gets cookies (tokens = null); mobile gets tokens in the body. */
  private respond(s: IssuedSession, res: Res_) {
    if (s.csrfToken) {
      writeSessionCookies(res, this.cfg, {
        accessToken: s.accessToken, accessExpEpochMs: s.accessExpEpochMs, refreshToken: s.refreshToken, csrfToken: s.csrfToken,
      });
      return { user: s.user, tokens: null };
    }
    return {
      user: s.user,
      tokens: { accessToken: s.accessToken, refreshToken: s.refreshToken, expiresInSeconds: this.cfg.accessTtlSeconds },
    };
  }
}
