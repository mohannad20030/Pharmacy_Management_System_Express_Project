import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import styles from './Badge.module.css';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'outline';

interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  /** A small status dot. Never the only signal: the badge text always names the state. */
  dot?: boolean;
  className?: string;
  title?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', icon, dot, className, title, children }: BadgeProps) {
  return (
    <span className={cn(styles.badge, styles[tone], className)} title={title}>
      {dot && <span className={styles.dot} aria-hidden />}
      {icon}
      {children}
    </span>
  );
}
