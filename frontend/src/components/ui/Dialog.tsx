import { X } from 'lucide-react';
import { useEffect, useId, useRef, type CSSProperties, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { cn } from '../../utils/cn';
import { Button } from './Button';
import styles from './Dialog.module.css';

export type DialogPlacement = 'modal' | 'right' | 'left';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  placement?: DialogPlacement;
  /** Width on larger screens, e.g. 560. */
  width?: number;
  /** Block closing (Escape, backdrop) while work is in progress. */
  dismissible?: boolean;
  /** Render the children without the standard header/body/footer chrome. */
  bare?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Built on the native <dialog> element, which provides focus trapping, Escape handling and an
 * inert background. On phones every placement becomes a bottom sheet (see Dialog.module.css).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  placement = 'modal',
  width,
  dismissible = true,
  bare = false,
  className,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Start in the first form field on devices with a mouse or trackpad. Touch devices keep
      // the default (no field focused) so the keyboard does not cover the sheet on open.
      const firstField = dialog.querySelector<HTMLElement>(
        `.${styles.body} :is(input, select, textarea):not([disabled]):not([type="hidden"])`,
      );
      if (firstField && window.matchMedia('(pointer: fine)').matches) firstField.focus();
      else dialog.querySelector<HTMLElement>(`.${styles.surface}`)?.focus();
      const previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.documentElement.style.overflow = previousOverflow;
        if (dialog.open) dialog.close();
      };
    }
    if (!open && dialog.open) dialog.close();
    return undefined;
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (dismissible) onCloseRef.current();
  };

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    // A click on the <dialog> element itself (not its content) is a click on the backdrop.
    if (event.target === ref.current && dismissible) onCloseRef.current();
  };

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      className={cn(styles.dialog, styles[placement], className)}
      onCancel={handleCancel}
      onClick={handleClick}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      style={width ? ({ '--dialog-w': `${width}px` } as CSSProperties) : undefined}
    >
      <div className={styles.surface} tabIndex={-1}>
        {placement !== 'left' && <span className={styles.handle} aria-hidden />}
        {bare ? (
          children
        ) : (
          <>
            {title && (
              <header className={styles.header}>
                <div className={styles.headerText}>
                  <h2 className={styles.title} id={titleId}>
                    {title}
                  </h2>
                  {description && (
                    <p className={styles.description} id={descriptionId}>
                      {description}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  icon={<X />}
                  aria-label="Close"
                  className={styles.close}
                  onClick={onClose}
                  disabled={!dismissible}
                />
              </header>
            )}
            <div className={styles.body}>{children}</div>
            {footer && <footer className={styles.footer}>{footer}</footer>}
          </>
        )}
      </div>
    </dialog>
  );
}
