import { CircleAlert, Inbox, RotateCcw } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { ApiError } from '../../api/client';
import { cn } from '../../utils/cn';
import { errorMessage } from '../../utils/errors';
import { Button } from './Button';
import styles from './States.module.css';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ icon, title, description, actions, compact }: EmptyStateProps) {
  return (
    <div className={cn(styles.state, compact && styles.compact)}>
      <span className={styles.iconWrap} aria-hidden>
        {icon ?? <Inbox />}
      </span>
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.text}>{description}</p>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  retrying?: boolean;
  compact?: boolean;
}

function describeError(error: unknown): { title: string; text: string } {
  if (error instanceof ApiError) {
    if (error.isNetworkError) return { title: 'Cannot reach the server', text: error.message };
    if (error.status === 403) return { title: 'Access denied', text: 'Your role does not have permission to view this information.' };
    if (error.status === 404) return { title: 'Not found', text: 'This record no longer exists. It may have been deleted.' };
    if (error.status >= 500) return { title: 'The server ran into a problem', text: 'This is usually temporary. Try again in a moment.' };
  }
  return { title: 'Could not load this data', text: errorMessage(error) };
}

export function ErrorState({ error, title, onRetry, retrying, compact }: ErrorStateProps) {
  const described = describeError(error);
  return (
    <div className={cn(styles.state, styles.error, compact && styles.compact)} role="alert">
      <span className={styles.iconWrap} aria-hidden>
        <CircleAlert />
      </span>
      <p className={styles.title}>{title ?? described.title}</p>
      <p className={styles.text}>{described.text}</p>
      {onRetry && (
        <div className={styles.actions}>
          <Button size="sm" icon={<RotateCcw />} onClick={onRetry} loading={retrying}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

interface SkeletonProps {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  radius?: CSSProperties['borderRadius'];
  className?: string;
}

export function Skeleton({ width = '100%', height = 12, radius, className }: SkeletonProps) {
  return <span className={cn(styles.skeleton, className)} style={{ width, height, borderRadius: radius }} aria-hidden />;
}
