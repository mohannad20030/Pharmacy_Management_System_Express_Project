import { cn } from '../../utils/cn';
import { initials } from '../../utils/format';
import styles from './Avatar.module.css';

interface AvatarProps {
  name: string;
  size?: number;
  tone?: 'default' | 'inverse';
}

export function Avatar({ name, size = 32, tone = 'default' }: AvatarProps) {
  return (
    <span
      className={cn(styles.avatar, tone === 'inverse' && styles.inverse)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
