import { CanActivate, ExecutionContext, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiError } from '../common/api-error';
import { AUTH_CONFIG, AuthConfig } from './auth.config';
import { AuthContext, AuthService, Role } from './auth.service';
import { COOKIE, parseCookies } from './cookies';

const PUBLIC_KEY = 'auth:public';
const ROLES_KEY = 'auth:roles';
const SKIP_MFA_KEY = 'auth:skip-mfa';

/** Endpoint that needs no login (login, health check). */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
/** Only users with at least one of these roles (a user can have several roles). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
/** Allow an admin endpoint before MFA setup/verification completes. */
export const SkipMfa = () => SetMetadata(SKIP_MFA_KEY, true);

const ADMIN_ROLES: ReadonlySet<Role> = new Set(['admin_manager', 'admin_operator']);

function isAdminMfaEnforced(): boolean {
  if (process.env.ADMIN_MFA_REQUIRED === 'true') return true;
  if (process.env.ADMIN_MFA_REQUIRED === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

export interface AuthedRequest {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  auth?: AuthContext;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    @Inject(AUTH_CONFIG) private readonly cfg: AuthConfig,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, targets)) return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const bearer = first(req.headers.authorization);
    let token: string | undefined;
    let viaCookie = false;
    if (bearer?.startsWith('Bearer ') && bearer.slice(7).trim()) {
      token = bearer.slice(7).trim(); // with both Bearer and cookie, Bearer wins
    } else {
      token = parseCookies(first(req.headers.cookie))[COOKIE.session];
      viaCookie = true;
    }
    if (!token) {
      // other environments (test, production, release...) always require normal login.
      if (process.env.NODE_ENV === 'development' && process.env.AUTH_DEV_BYPASS === 'true') {
        return true;
      }
      throw ApiError.unauthenticated();
    }

    // CSRF protection for cookie-based mutating requests: the Origin must be in AUTH_ALLOWED_ORIGINS (if configured).
    if (viaCookie && !SAFE_METHODS.has(req.method) && this.cfg.allowedOrigins.length) {
      const origin = first(req.headers.origin);
      if (origin && !this.cfg.allowedOrigins.includes(origin)) throw ApiError.forbidden('Nguồn gốc yêu cầu không được phép.');
    }

    const ctx = await this.auth.authenticate(token);
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (required?.length && !required.some((r) => ctx.roles.includes(r))) throw ApiError.forbidden();

    const requiresAdmin = Boolean(required?.length && required.every((r) => ADMIN_ROLES.has(r)));
    const skipMfa = this.reflector.getAllAndOverride<boolean>(SKIP_MFA_KEY, targets);
    if (requiresAdmin && !skipMfa && isAdminMfaEnforced()) {
      if (!ctx.mfaEnrolled) {
        throw new ApiError(403, 'MFA_SETUP_REQUIRED', 'Tài khoản admin cần thiết lập xác thực 2 lớp trước khi tiếp tục.');
      }
      if (!ctx.mfaVerified) {
        throw new ApiError(403, 'MFA_REQUIRED', 'Phiên đăng nhập chưa xác thực 2 lớp.');
      }
    }

    req.auth = ctx;
    return true;
  }
}
