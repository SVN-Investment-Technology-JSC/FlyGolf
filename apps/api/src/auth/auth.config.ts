import { randomBytes } from 'node:crypto';

// Login config, read from environment variables once at startup.
export interface AuthConfig {
  jwtSecret: string;
  cookieSecure: boolean;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
  otpTtlSeconds: number;
  otpResendAfterSeconds: number;
  otpMaxAttempts: number;
  otpMaxSendsPerHour: number;
  devFixedOtp: string | null;
  allowedOrigins: string[];
}

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');

export function loadAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig {
  const production = env.NODE_ENV === 'production';

  const secureRaw = env.AUTH_COOKIE_SECURE?.trim().toLowerCase();
  if (secureRaw && secureRaw !== 'true' && secureRaw !== 'false') {
    throw new Error('AUTH_COOKIE_SECURE phải là true hoặc false.');
  }
  const cookieSecure = secureRaw ? secureRaw === 'true' : production;

  let jwtSecret = env.AUTH_JWT_SECRET?.trim();
  if (!jwtSecret) {
    if (production) throw new Error('Thiếu AUTH_JWT_SECRET (bắt buộc ở production).');
    jwtSecret = randomBytes(32).toString('hex'); // dev and test: temporary key, sessions are lost on restart
  } else if (production && jwtSecret.length < 32) {
    throw new Error('AUTH_JWT_SECRET phải dài ít nhất 32 ký tự.');
  }

  const devFixedOtp = env.AUTH_DEV_FIXED_OTP?.trim() || null;
  if (devFixedOtp) {
    if (production) throw new Error('AUTH_DEV_FIXED_OTP không được dùng ở production.');
    if (!/^[0-9]{6}$/.test(devFixedOtp)) throw new Error('AUTH_DEV_FIXED_OTP phải gồm 6 chữ số.');
  }

  return {
    jwtSecret,
    cookieSecure,
    accessTtlSeconds: 30 * 60,
    refreshTtlSeconds: 30 * 24 * 60 * 60,
    otpTtlSeconds: 5 * 60,
    otpResendAfterSeconds: 60,
    otpMaxAttempts: 5,
    otpMaxSendsPerHour: 5,
    devFixedOtp,
    allowedOrigins: (env.AUTH_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  };
}
