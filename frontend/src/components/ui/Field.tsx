import { AlertCircle, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import styles from './Field.module.css';

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  /** Something aligned to the right of the label, such as a counter or link. */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, error, hint, optional, aside, className, children }: FieldProps) {
  return (
    <div className={cn(styles.field, className)}>
      <div className={styles.labelRow}>
        <label className={styles.label} htmlFor={htmlFor}>
          {label} {optional && <span className={styles.optional}>(optional)</span>}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p className={styles.error} id={`${htmlFor}-error`} role="alert">
          <AlertCircle aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p className={styles.hint} id={`${htmlFor}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** aria-describedby for a control inside <Field>. */
export function describedBy(id: string, error?: string, hint?: unknown) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, startAdornment, endAdornment, className, disabled, ...rest },
  ref,
) {
  return (
    <div className={cn(styles.control, className)} data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
      {startAdornment && <span className={cn(styles.adornment, styles.adornmentStart)}>{startAdornment}</span>}
      <input ref={ref} className={styles.input} aria-invalid={invalid || undefined} disabled={disabled} {...rest} />
      {endAdornment && <span className={cn(styles.adornment, styles.adornmentEnd)}>{endAdornment}</span>}
    </div>
  );
});

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'endAdornment'>>(
  function PasswordInput({ invalid, className, ...rest }, ref) {
    const [visible, setVisible] = useState(false);
    return (
      <div className={cn(styles.control, className)} data-invalid={invalid || undefined}>
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={styles.input}
          aria-invalid={invalid || undefined}
          {...rest}
        />
        <button
          type="button"
          className={styles.adornmentButton}
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </button>
      </div>
    );
  },
);

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { invalid, className, children, disabled, ...rest },
  ref,
) {
  return (
    <div className={cn(styles.control, className)} data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
      <select
        ref={ref}
        className={cn(styles.input, styles.select)}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown className={styles.selectIcon} aria-hidden />
    </div>
  );
});
