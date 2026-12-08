import { ArrowLeft, CloudOff, Compass, House, RotateCcw, ShieldAlert } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { ROLE_LABELS } from '../../auth/permissions';
import { LogoMark } from '../../components/layout/Logo';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { cn } from '../../utils/cn';
import styles from './SystemPages.module.css';

export function FullScreenLoader() {
  return (
    <div className={cn(styles.page, styles.fullscreen)}>
      <div className={styles.loader}>
        <LogoMark size={40} />
        <Spinner size={20} label="Checking your session" />
      </div>
    </div>
  );
}

export function ForbiddenPage() {
  const { user } = useAuth();
  useDocumentTitle('Access denied');
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <span className={styles.code}>403</span>
        <span className={styles.icon}>
          <ShieldAlert aria-hidden />
        </span>
        <h1 className={styles.title}>You don’t have access to this page</h1>
        <p className={styles.text}>
          {user ? (
            <>
              Your account has the <strong>{ROLE_LABELS[user.role]}</strong> role, which does not include this area. If you
              need it for your work, ask an administrator to change your role.
            </>
          ) : (
            'Your role does not include this area.'
          )}
        </p>
        <div className={styles.actions}>
          <ButtonLink to="/" variant="primary" icon={<House />}>
            Go to dashboard
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <span className={styles.code}>404</span>
        <span className={styles.icon}>
          <Compass aria-hidden />
        </span>
        <h1 className={styles.title}>This page doesn’t exist</h1>
        <p className={styles.text}>The address may be mistyped, or the page may have moved.</p>
        <div className={styles.actions}>
          <Button icon={<ArrowLeft />} onClick={() => window.history.back()}>
            Go back
          </Button>
          <ButtonLink to="/" variant="primary" icon={<House />}>
            Dashboard
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

export function ServerUnavailablePage({ onRetry }: { onRetry: () => void }) {
  useDocumentTitle('Server unavailable');
  return (
    <div className={cn(styles.page, styles.fullscreen)}>
      <div className={styles.card}>
        <span className={styles.icon}>
          <CloudOff aria-hidden />
        </span>
        <h1 className={styles.title}>Cannot reach the pharmacy server</h1>
        <p className={styles.text}>
          Your session could not be checked because the API did not respond. Make sure the backend is running, then try
          again.
        </p>
        <div className={styles.actions}>
          <Button variant="primary" icon={<RotateCcw />} onClick={onRetry}>
            Try again
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Router error boundary: unexpected render errors and failed lazy chunks land here. */
export function RouteErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error';

  return (
    <div className={cn(styles.page, styles.fullscreen)}>
      <div className={styles.card}>
        <span className={styles.icon}>
          <ShieldAlert aria-hidden />
        </span>
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.text}>The page failed to display. Reloading usually fixes this.</p>
        <p className={styles.code}>{message}</p>
        <div className={styles.actions}>
          <Button variant="primary" icon={<RotateCcw />} onClick={() => window.location.reload()}>
            Reload
          </Button>
          <Button onClick={() => window.location.assign('/')}>Dashboard</Button>
        </div>
      </div>
    </div>
  );
}
