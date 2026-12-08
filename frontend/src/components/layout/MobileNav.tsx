import { Ellipsis } from 'lucide-react';
import { NavLink } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { cn } from '../../utils/cn';
import styles from './MobileNav.module.css';
import { mobileTabs } from './navigation';

/** Bottom tab bar on phones: thumb-reachable primary destinations plus the full menu. */
export function MobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { can } = useAuth();
  const tabs = mobileTabs(can);

  return (
    <nav className={styles.bar} aria-label="Quick navigation">
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => cn(styles.tab, isActive && styles.active)}>
          <span className={styles.iconWrap}>
            <tab.icon aria-hidden />
          </span>
          {tab.label}
        </NavLink>
      ))}
      <button type="button" className={styles.tab} onClick={onOpenMenu} aria-label="Open full navigation">
        <span className={styles.iconWrap}>
          <Ellipsis aria-hidden />
        </span>
        More
      </button>
    </nav>
  );
}
