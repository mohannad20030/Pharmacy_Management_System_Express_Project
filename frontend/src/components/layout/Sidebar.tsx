import { ChevronsUpDown, LogOut, PanelLeftClose, PanelLeftOpen, UserRound } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
import { ROLE_LABELS } from '../../auth/permissions';
import { cn } from '../../utils/cn';
import { Avatar } from '../ui/Avatar';
import { Menu } from '../ui/Menu';
import { LogoMark, PRODUCT_NAME } from './Logo';
import { visibleSections } from './navigation';
import styles from './Sidebar.module.css';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** Called after a navigation, so the mobile drawer can close. */
  onNavigate?: () => void;
}

export function Sidebar({ collapsed = false, onToggleCollapsed, onNavigate }: SidebarProps) {
  const { can, logout } = useAuth();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const sections = visibleSections(can);

  return (
    <div className={cn(styles.sidebar, collapsed && styles.collapsed)}>
      <div className={styles.brand}>
        <Link to="/" className={styles.brandLink} onClick={onNavigate} aria-label={`${PRODUCT_NAME} dashboard`}>
          <LogoMark size={32} tone="inverse" />
          <span className={styles.brandText}>
            <span className={styles.brandName}>{PRODUCT_NAME}</span>
            <span className={styles.brandCaption}>Pharmacy management</span>
          </span>
        </Link>
        {onToggleCollapsed && (
          <button
            type="button"
            className={styles.collapseButton}
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
          </button>
        )}
      </div>

      <nav className={styles.nav} aria-label="Main">
        {sections.map((section) => (
          <div key={section.label} className={styles.section}>
            <p className={styles.sectionLabel}>{section.label}</p>
            <ul className={styles.list}>
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    data-label={item.label}
                    aria-label={collapsed ? item.label : undefined}
                    className={({ isActive }) => cn(styles.item, isActive && styles.active)}
                  >
                    <item.icon aria-hidden />
                    <span className={styles.label}>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className={styles.footer}>
        <Menu
          label="Account"
          side="top"
          align="start"
          header={
            <>
              <p className={styles.menuHeaderName}>{user.name}</p>
              <p className={styles.menuHeaderEmail}>{user.email}</p>
            </>
          }
          items={[
            {
              label: 'Profile',
              icon: <UserRound aria-hidden />,
              onSelect: () => {
                onNavigate?.();
                navigate('/profile');
              },
            },
            { type: 'separator' },
            { label: 'Sign out', icon: <LogOut aria-hidden />, tone: 'danger', onSelect: () => void logout() },
          ]}
          trigger={(props) => (
            <button
              {...props}
              ref={props.ref}
              type="button"
              className={styles.userButton}
              aria-label={`Account menu for ${user.name}`}
            >
              <Avatar name={user.name} size={34} tone="inverse" />
              <span className={styles.userText}>
                <span className={styles.userName}>{user.name}</span>
                <span className={styles.userRole}>{ROLE_LABELS[user.role]}</span>
              </span>
              <ChevronsUpDown className={styles.userChevron} aria-hidden />
            </button>
          )}
        />
      </div>
    </div>
  );
}
