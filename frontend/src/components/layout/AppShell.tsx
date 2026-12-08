import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useIsCompact } from '../../hooks/useMediaQuery';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { cn } from '../../utils/cn';
import { Dialog } from '../ui/Dialog';
import { Spinner } from '../ui/Spinner';
import styles from './AppShell.module.css';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppShell() {
  const [collapsed, setCollapsed] = useLocalStorage('apotheca.sidebar-collapsed', false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isCompact = useIsCompact();
  const { pathname } = useLocation();

  // Close the drawer when the layout grows past the drawer breakpoint or the route changes.
  useEffect(() => {
    if (!isCompact) setDrawerOpen(false);
  }, [isCompact]);

  useEffect(() => {
    setDrawerOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className={cn(styles.shell, collapsed && styles.collapsed)}>
      <a href="#main" className={styles.skipLink}>
        Skip to content
      </a>

      <aside className={styles.sidebar}>
        <Sidebar collapsed={collapsed} onToggleCollapsed={() => setCollapsed((value) => !value)} />
      </aside>

      <div className={styles.main}>
        <Topbar onOpenMenu={() => setDrawerOpen(true)} />
        <main id="main" className={styles.content} tabIndex={-1}>
          <Suspense
            fallback={
              <div className={styles.routeLoading}>
                <Spinner size={24} label="Loading page" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      <MobileNav onOpenMenu={() => setDrawerOpen(true)} />

      <Dialog open={drawerOpen} onClose={() => setDrawerOpen(false)} placement="left" bare className={styles.drawer}>
        <Sidebar onNavigate={() => setDrawerOpen(false)} />
      </Dialog>
    </div>
  );
}
