import type { AuthSession, Me } from '@flygolf/api-client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { ApiError, authApi, onSessionExpired } from '@/lib/api';
import { toStoredTokens } from '@/lib/api/client';
import { tokenStore } from '@/lib/auth/token-store';

import { statusOf, type SessionStatus } from './status';

export type { SessionStatus };

type SessionValue = {
  status: SessionStatus;
  me: Me | null;
  /** Lỗi lúc mở app khi không gọi được `GET /me` (mất mạng): hiện màn lỗi có nút thử lại. */
  bootError: ApiError | null;
  retryBoot: () => void;
  /** Lưu token sau `POST /auth/otp/verify`, rồi đọc `GET /me` (có `profile`). */
  signIn: (session: AuthSession) => Promise<void>;
  /** Đọc lại `GET /me`, ví dụ sau khi lưu hồ sơ. */
  refreshMe: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState<ApiError | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [bootAttempt, setBootAttempt] = useState(0);

  useEffect(() => {
    onSessionExpired(() => setMe(null));
    return () => onSessionExpired(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!(await tokenStore.get())) {
          if (!cancelled) setMe(null);
          return;
        }
        const user = await authApi.me();
        if (!cancelled) setMe(user);
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.code !== 'NETWORK' && e.status < 500) {
          // Token không còn dùng được: xoá và về đăng nhập.
          await tokenStore.clear();
          setMe(null);
        } else {
          setBootError(e instanceof ApiError ? e : new ApiError(0, 'NETWORK', ''));
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bootAttempt]);

  const retryBoot = useCallback(() => {
    setBootError(null);
    setBooting(true);
    setBootAttempt((n) => n + 1);
  }, []);

  const signIn = useCallback(async (session: AuthSession) => {
    if (!session.tokens) throw new ApiError(500, 'INTERNAL_ERROR', '');
    await tokenStore.set(toStoredTokens(session.tokens, Date.now()));
    try {
      setMe(await authApi.me());
    } catch (e) {
      // Không đọc được hồ sơ: bỏ phiên vừa lưu để không kẹt ở trạng thái nửa đăng nhập.
      await tokenStore.clear();
      throw e;
    }
  }, []);

  const refreshMe = useCallback(async () => {
    setMe(await authApi.me());
  }, []);

  const signOut = useCallback(async () => {
    // Đăng xuất idempotent ở server (204); mất mạng vẫn xoá phiên trên máy.
    await authApi.logout().catch(() => undefined);
    await tokenStore.clear();
    setMe(null);
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      status: booting ? 'loading' : statusOf(me),
      me,
      bootError,
      retryBoot,
      signIn,
      refreshMe,
      signOut,
    }),
    [booting, me, bootError, retryBoot, signIn, refreshMe, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
