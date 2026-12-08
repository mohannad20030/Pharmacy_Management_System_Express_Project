import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import styles from './Panel.module.css';

interface PanelProps {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  /** No padding around the body: for tables and lists that run edge to edge. */
  flush?: boolean;
  /** Header without a divider line. */
  plainHeader?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
  as?: 'section' | 'div' | 'article';
  id?: string;
  /** Heading level of the title: 3 when the panel sits inside a titled page section. */
  headingLevel?: 2 | 3;
}

export function Panel({
  title,
  description,
  actions,
  footer,
  flush,
  plainHeader,
  className,
  bodyClassName,
  children,
  as: Tag = 'section',
  id,
  headingLevel = 2,
}: PanelProps) {
  const headingId = id ? `${id}-title` : undefined;
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <Tag className={cn(styles.panel, className)} aria-labelledby={title ? headingId : undefined} id={id}>
      {(title || actions) && (
        <header className={cn(styles.header, plainHeader && styles.plain)}>
          <div className={styles.titles}>
            {title && (
              <Heading className={styles.title} id={headingId}>
                {title}
              </Heading>
            )}
            {description && <p className={styles.description}>{description}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      <div className={cn(styles.body, flush && styles.flush, bodyClassName)}>{children}</div>
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </Tag>
  );
}
