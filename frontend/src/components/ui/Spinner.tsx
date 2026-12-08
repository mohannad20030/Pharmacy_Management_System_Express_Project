import { cn } from '../../utils/cn';
import styles from './Spinner.module.css';

interface SpinnerProps {
  size?: number;
  tone?: 'default' | 'inverse';
  label?: string;
}

export function Spinner({ size = 18, tone = 'default', label }: SpinnerProps) {
  return (
    <span
      className={cn(styles.spinner, tone === 'inverse' && styles.inverse)}
      style={{ width: size, height: size }}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
