import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '../../utils/cn';
import styles from './Button.module.css';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  /** Square button that shows only the icon. Always pass an aria-label. */
  iconOnly?: boolean;
  block?: boolean;
}

export function buttonClass({ variant = 'secondary', size = 'md', iconOnly, block }: StyleProps, extra?: string) {
  return cn(
    styles.button,
    styles[variant],
    size !== 'md' && styles[size],
    iconOnly && styles.iconOnly,
    block && styles.block,
    extra,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleProps {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, icon, iconRight, iconOnly, block, loading = false, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass({ variant, size, iconOnly, block }, cn(loading && styles.loading, className))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className={styles.content}>
        {icon}
        {children}
        {iconRight}
      </span>
      {loading && (
        <span className={styles.spinner}>
          <Spinner size={16} tone={variant === 'primary' || variant === 'danger' ? 'inverse' : 'default'} />
        </span>
      )}
    </button>
  );
});

export interface ButtonLinkProps extends LinkProps, StyleProps {}

/** A router link styled as a button, for navigation actions ("New order"). */
export function ButtonLink({ variant, size, icon, iconRight, iconOnly, block, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, iconOnly, block }, className)} {...rest}>
      <span className={styles.content}>
        {icon}
        {children}
        {iconRight}
      </span>
    </Link>
  );
}
