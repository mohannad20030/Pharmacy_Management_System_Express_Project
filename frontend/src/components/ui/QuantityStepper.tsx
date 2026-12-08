import { Minus, Plus } from 'lucide-react';
import type { ChangeEvent } from 'react';
import styles from './QuantityStepper.module.css';

interface QuantityStepperProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  min?: number;
  max?: number;
  invalid?: boolean;
  describedBy?: string;
}

/** Whole-number input with large +/- targets, comfortable on a phone at the counter. */
export function QuantityStepper({ id, value, onChange, onBlur, min = 1, max, invalid, describedBy }: QuantityStepperProps) {
  const numeric = Number.parseInt(value, 10);
  const current = Number.isFinite(numeric) ? numeric : 0;

  const set = (next: number) => {
    const bounded = Math.max(min, max !== undefined ? Math.min(max, next) : next);
    onChange(String(bounded));
  };

  return (
    <div className={styles.stepper} data-invalid={invalid || undefined}>
      <button type="button" className={styles.step} onClick={() => set(current - 1)} disabled={current <= min} aria-label="Decrease quantity">
        <Minus aria-hidden />
      </button>
      <input
        id={id}
        className={styles.input}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      <button
        type="button"
        className={styles.step}
        onClick={() => set(current + 1)}
        disabled={max !== undefined && current >= max}
        aria-label="Increase quantity"
      >
        <Plus aria-hidden />
      </button>
    </div>
  );
}
