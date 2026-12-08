import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ForbiddenPage, FullScreenLoader, ServerUnavailablePage } from '../pages/system/SystemPages';
import { useAuth } from './AuthProvider';
import type { Permission } from './permissions';

export interface LoginLocationState {
  from?: string;
}

/** Signed-in users only. Guests go to /login and come back afterwards. */
export function RequireAuth() {
  const { status, endReason, retrySession } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'unavailable') return <ServerUnavailablePage onRetry={retrySession} />;
  if (status === 'guest') {
    const state: LoginLocationState | undefined =
      endReason === 'signed-out' ? undefined : { from: location.pathname + location.search };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}

/** Login and registration: signed-in users are sent on to the app. */
export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'authenticated') {
    const from = (location.state as LoginLocationState | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : '/'} replace />;
  }
  return <Outlet />;
}

/**
 * Shows an access-denied page when the role lacks the permission. This only hides UI:
 * the API refuses the underlying requests on its own.
 */
export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useAuth();
  return can(permission) ? <>{children}</> : <ForbiddenPage />;
}
