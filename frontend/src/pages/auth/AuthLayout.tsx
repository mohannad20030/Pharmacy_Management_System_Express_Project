import { CalendarClock, ReceiptText, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { LogoMark, PRODUCT_NAME } from '../../components/layout/Logo';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import styles from './AuthLayout.module.css';

const FEATURES = [
  {
    icon: CalendarClock,
    title: 'Stock and expiry alerts',
    text: 'See what is running low or close to expiry before it reaches the shelf.',
  },
  {
    icon: ReceiptText,
    title: 'Orders at the counter',
    text: 'Record a sale for a registered or walk-in customer in a few taps.',
  },
  {
    icon: ShieldCheck,
    title: 'Access by role',
    text: 'Pharmacists, cashiers and managers each see what their work requires.',
  },
];

interface AuthLayoutProps {
  title: string;
  subtitle: ReactNode;
  documentTitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, documentTitle, children }: AuthLayoutProps) {
  useDocumentTitle(documentTitle);
  return (
    <div className={styles.layout}>
      <aside className={styles.brand} aria-label={`About ${PRODUCT_NAME}`}>
        <div className={styles.brandTop}>
          <LogoMark size={36} tone="inverse" />
          <span className={styles.brandName}>{PRODUCT_NAME}</span>
        </div>

        <div className={styles.pitch}>
          <p className={styles.kicker}>Pharmacy management</p>
          <p className={styles.headline}>Every medicine, order and shelf, accounted for.</p>
          <p className={styles.lede}>
            Inventory, sales and staff in one dependable workspace, built for the pace of a working pharmacy.
          </p>
        </div>

        <ul className={styles.features}>
          {FEATURES.map((feature) => (
            <li key={feature.title} className={styles.feature}>
              <span className={styles.featureIcon}>
                <feature.icon aria-hidden />
              </span>
              <div>
                <p className={styles.featureTitle}>{feature.title}</p>
                <p className={styles.featureText}>{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>

      <main className={styles.formSide}>
        <div className={styles.formColumn}>
          <div className={styles.mobileBrand}>
            <LogoMark size={30} />
            {PRODUCT_NAME}
          </div>
          <div className={styles.heading}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.subtitle}>{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

export { styles as authStyles };
