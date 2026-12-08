import { CanActivate, ExecutionContext, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiError } from '../common/api-error';
import { AUTH_CONFIG, AuthConfig } from './auth.config';
import { AuthContext, AuthService, Role } from './auth.service';
import { COOKIE, parseCookies } from './cookies';

const PUBLIC_KEY = 'auth:public';
const ROLES_KEY = 'auth:roles';

/** Endpoint không cần đăng nhập (đăng nhập, kiểm tra sức khỏe). */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
/** Chỉ người có ít nhất một trong các vai trò này (người dùng có thể có nhiều vai trò). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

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
      token = bearer.slice(7).trim(); // có cả Bearer và cookie thì ưu tiên Bearer
    } else {
      token = parseCookies(first(req.headers.cookie))[COOKIE.session];
      viaCookie = true;
    }
    if (!token) {
      // các môi trường khác (test, production, release...) luôn bắt buộc đăng nhập bình thường.
      if (process.env.NODE_ENV === 'development' && process.env.AUTH_DEV_BYPASS === 'true') {
        return true;
      }
      throw ApiError.unauthenticated();
    }

    // Chống CSRF cho request đổi dữ liệu dùng cookie: nguồn gốc (Origin) phải nằm trong AUTH_ALLOWED_ORIGINS (nếu đã cấu hình).
    if (viaCookie && !SAFE_METHODS.has(req.method) && this.cfg.allowedOrigins.length) {
      const origin = first(req.headers.origin);
      if (origin && !this.cfg.allowedOrigins.includes(origin)) throw ApiError.forbidden('Nguồn gốc yêu cầu không được phép.');
    }

    const ctx = await this.auth.authenticate(token);
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (required?.length && !required.some((r) => ctx.roles.includes(r))) throw ApiError.forbidden();
    req.auth = ctx;
    return true;
  }
}
