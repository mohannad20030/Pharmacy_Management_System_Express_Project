import { ChevronDown, ChevronRight, LogOut, Menu as MenuIcon, UserRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
import { ROLE_LABELS } from '../../auth/permissions';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Menu } from '../ui/Menu';
import { LogoMark } from './Logo';
import { locate } from './navigation';
import styles from './Topbar.module.css';

interface Crumb {
  label: string;
  to?: string;
}

function crumbsFor(pathname: string): Crumb[] {
  if (pathname === '/profile') return [{ label: 'Account' }, { label: 'Profile' }];
  const { section, item } = locate(pathname);
  if (!section || !item) return [{ label: 'Apotheca' }];
  const subPage = pathname.endsWith('/new') ? 'New' : pathname.endsWith('/edit') ? 'Edit' : null;
  // The current page is never a link; its parent is when we are on a sub-page.
  const crumbs: Crumb[] = [{ label: section.label }, { label: item.label, to: subPage ? item.to : undefined }];
  if (subPage) crumbs.push({ label: subPage });
  return crumbs;
}

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const user = useCurrentUser();
  const crumbs = crumbsFor(pathname);
  const pageTitle = crumbs[crumbs.length - 1]?.label ?? '';

  return (
    <header className={styles.topbar}>
      <Button variant="ghost" iconOnly icon={<MenuIcon />} aria-label="Open navigation" className={styles.menuButton} onClick={onOpenMenu} />
      <div className={styles.mobileBrand}>
        <LogoMark size={26} />
        <span className={styles.mobileTitle}>{pageTitle}</span>
      </div>

      <nav aria-label="Breadcrumb">
        <ol className={styles.crumbs}>
          {crumbs.map((crumb, index) => (
            <li key={`${crumb.label}-${index}`} aria-current={index === crumbs.length - 1 ? 'page' : undefined}>
              {index > 0 && <ChevronRight className={styles.separator} aria-hidden />}
              {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
            </li>
          ))}
        </ol>
      </nav>

      <span className={styles.spacer} />

      <Menu
        label="Account"
        header={
          <>
            <p className={styles.menuHeaderName}>{user.name}</p>
            <p className={styles.menuHeaderEmail}>{user.email}</p>
          </>
        }
        items={[
          { label: 'Profile', icon: <UserRound aria-hidden />, onSelect: () => navigate('/profile') },
          { type: 'separator' },
          { label: 'Sign out', icon: <LogOut aria-hidden />, tone: 'danger', onSelect: () => void logout() },
        ]}
        trigger={(props) => (
          <button {...props} ref={props.ref} type="button" className={styles.userChip} aria-label={`Account menu for ${user.name}`}>
            <Avatar name={user.name} size={32} />
            <span className={styles.userMeta}>
              <span className={styles.userName}>{user.name}</span>
              <span className={styles.userRole}>{ROLE_LABELS[user.role]}</span>
            </span>
            <ChevronDown className={styles.chevron} aria-hidden />
          </button>
        )}
      />
    </header>
  );
}
