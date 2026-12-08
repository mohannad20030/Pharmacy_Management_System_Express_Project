import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefCallback,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';
import styles from './Menu.module.css';

export type MenuEntry =
  | { type?: 'item'; label: string; icon?: ReactNode; onSelect: () => void; tone?: 'default' | 'danger' }
  | { type: 'separator' };

interface TriggerProps {
  ref: RefCallback<HTMLElement>;
  onClick: () => void;
  'aria-haspopup': 'menu';
  'aria-expanded': boolean;
  'aria-controls': string | undefined;
}

interface MenuProps {
  trigger: (props: TriggerProps) => ReactNode;
  items: MenuEntry[];
  header?: ReactNode;
  align?: 'start' | 'end';
  side?: 'bottom' | 'top';
  label: string;
}

/** A dropdown rendered in a portal with fixed positioning, so no container can clip it. */
export function Menu({ trigger, items, header, align = 'end', side = 'bottom', label }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties>({});
  const triggerRef = useRef<HTMLElement | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const gap = 6;
    const next: CSSProperties = {};
    if (side === 'bottom') next.top = rect.bottom + gap;
    else next.bottom = window.innerHeight - rect.top + gap;
    if (align === 'end') next.right = Math.max(8, window.innerWidth - rect.right);
    else next.left = Math.max(8, rect.left);
    setPosition(next);
  }, [open, side, align]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false);
    };
    const onViewportChange = () => close(false);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, close]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const entries = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = entries.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      entries[(index + 1) % entries.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      entries[(index - 1 + entries.length) % entries.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      entries[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      entries[entries.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      close(false);
    }
  };

  return (
    <>
      {trigger({
        ref: (node) => {
          triggerRef.current = node;
        },
        onClick: () => setOpen((value) => !value),
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': open ? menuId : undefined,
      })}
      {open &&
        createPortal(
          <div ref={menuRef} id={menuId} role="menu" aria-label={label} className={styles.menu} style={position} onKeyDown={onKeyDown}>
            {header && <div className={styles.header}>{header}</div>}
            {items.map((entry, index) =>
              entry.type === 'separator' ? (
                <div key={`separator-${index}`} className={styles.separator} role="separator" />
              ) : (
                <button
                  key={entry.label}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={cn(styles.item, entry.tone === 'danger' && styles.danger)}
                  onClick={() => {
                    close(false);
                    entry.onSelect();
                  }}
                >
                  {entry.icon}
                  {entry.label}
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
