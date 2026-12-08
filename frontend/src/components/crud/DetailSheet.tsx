import type { ReactNode } from 'react';
import { Dialog } from '../ui/Dialog';
import styles from './crud.module.css';

export interface DetailItem {
  label: string;
  value: ReactNode;
}

interface DetailSheetProps {
  open: boolean;
  onClose: () => void;
  /** Small heading in the sheet header, e.g. "Medicine". */
  kind: string;
  title: ReactNode;
  badges?: ReactNode;
  items: DetailItem[];
  note?: ReactNode;
  footer?: ReactNode;
}

/** Read view of one record, sliding in from the right (a bottom sheet on phones). */
export function DetailSheet({ open, onClose, kind, title, badges, items, note, footer }: DetailSheetProps) {
  return (
    <Dialog open={open} onClose={onClose} placement="right" title={kind} footer={footer} width={460}>
      <div className={styles.detailHero}>
        <p className={styles.detailTitle}>{title}</p>
        {badges && <div className={styles.detailBadges}>{badges}</div>}
      </div>
      <dl className={styles.detailList}>
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      {note && <div className={styles.detailNote}>{note}</div>}
    </Dialog>
  );
}
