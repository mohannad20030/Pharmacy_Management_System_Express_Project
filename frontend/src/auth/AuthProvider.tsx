import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { queryKeys } from '../api/queryKeys';
import type { LoginInput, User } from '../types/models';
import { hasPermission, type Permission } from './permissions';

export type SessionEndReason = 'signed-out' | 'expired' | null;

interface AuthContextValue {
  user: User | null;
  /** 'unavailable' means the session check itself failed (API unreachable or erroring). */
  status: 'loading' | 'authenticated' | 'guest' | 'unavailable';
  /** Why the last session ended, so the login screen can explain it. */
  endReason: SessionEndReason;
  login: (input: LoginInput) => Promise<User>;
  logout: () => Promise<void>;
  can: (permission: Permission) => boolean;
  retrySession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [endReason, setEndReason] = useState<SessionEndReason>(null);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: async ({ signal }) => {
      const hadUser = Boolean(queryClient.getQueryData<User | null>(queryKeys.me));
      const user = await authApi.me(signal);
      if (hadUser && !user) setEndReason('expired');
      return user;
    },
    staleTime: 5 * 60_000,
    retry: 1,
  });

  /** Drops every cached record so the next user never sees the previous user's data. */
  const clearPrivateData = useCallback(() => {
    void queryClient.cancelQueries();
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' });
  }, [queryClient]);

  // Any protected request that answers 401 means the cookie expired or was revoked.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!queryClient.getQueryData<User | null>(queryKeys.me)) return; // already signed out: no loop
      setEndReason('expired');
      queryClient.setQueryData(queryKeys.me, null);
      setTimeout(clearPrivateData, 0);
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient, clearPrivateData]);

  const login = useCallback(
    async (input: LoginInput) => {
      const user = await authApi.login(input);
      clearPrivateData();
      setEndReason(null);
      queryClient.setQueryData(queryKeys.me, user);
      return user;
    },
    [queryClient, clearPrivateData],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // The cookie is cleared server-side when reachable; local state is cleared either way.
    }
    setEndReason('signed-out');
    queryClient.setQueryData(queryKeys.me, null);
    setTimeout(clearPrivateData, 0);
  }, [queryClient, clearPrivateData]);

  const user = meQuery.data ?? null;
  const status: AuthContextValue['status'] = meQuery.isPending
    ? 'loading'
    : user
      ? 'authenticated'
      : meQuery.isError
        ? 'unavailable'
        : 'guest';
  const { refetch } = meQuery;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      endReason,
      login,
      logout,
      can: (permission) => hasPermission(user?.role, permission),
      retrySession: () => void refetch(),
    }),
    [user, status, endReason, login, logout, refetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

/** The signed-in user. Only call inside routes wrapped by <RequireAuth>. */
export function useCurrentUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('useCurrentUser called without a signed-in user');
  return user;
}
