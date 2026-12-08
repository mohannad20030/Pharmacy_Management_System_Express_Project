import { ArrowRight, Info } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ROLE_LABELS } from '../../../auth/permissions';
import { EmployeeRoleBadge, UserRoleBadge } from '../../../components/status/StatusBadges';
import { buttonClass } from '../../../components/ui/Button';
import { Avatar } from '../../../components/ui/Avatar';
import { Panel } from '../../../components/ui/Panel';
import { ErrorState, Skeleton } from '../../../components/ui/States';
import { USER_ROLES, type Employee, type EmployeeRole, type User } from '../../../types/models';
import { countUsersByRole, summarizeEmployees } from '../../../utils/analytics';
import { formatMoney, formatNumber } from '../../../utils/format';
import styles from './AdminDashboard.module.css';
import { Section } from './ControlBand';
import { MeterList } from './MeterList';

const NEWEST_ACCOUNTS = 4;
const TEAM_ORDER: readonly EmployeeRole[] = ['Manager', 'Pharmacist', 'Cashier'];

interface Loadable<T> {
  items: readonly T[] | undefined;
  total: number | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <Skeleton width="30%" height={26} />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} height={20} />
      ))}
    </div>
  );
}

export function PeopleSection({ users, employees, currentUserId }: { users: Loadable<User>; employees: Loadable<Employee>; currentUserId: number }) {
  const roles = useMemo(() => (users.items ? countUsersByRole(users.items) : null), [users.items]);
  const team = useMemo(() => (employees.items ? summarizeEmployees(employees.items) : null), [employees.items]);
  // Account numbers are assigned in order, so the highest ids are the newest accounts.
  const newest = useMemo(() => [...(users.items ?? [])].sort((a, b) => b.id - a.id).slice(0, NEWEST_ACCOUNTS), [users.items]);
  const staffAccounts = roles ? (users.total ?? 0) - roles.CUSTOMER : 0;

  return (
    <Section id="people" title="People & access" description="Login accounts and the staff on the payroll">
      <div className={`${styles.split} ${styles.splitPeople}`}>
        <Panel
          title="User accounts"
          description="Who can sign in, and with which role"
          headingLevel={3}
          actions={
            <Link to="/users" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
              Manage users <ArrowRight aria-hidden />
            </Link>
          }
        >
          {users.error && !roles ? (
            <ErrorState compact error={users.error} onRetry={users.onRetry} />
          ) : users.loading || !roles ? (
            <ListSkeleton rows={5} />
          ) : (
            <>
              <div className={styles.figureRow}>
                <div className={styles.figure}>
                  <span className={styles.figureValue}>{formatNumber(users.total)}</span>
                  <span className={styles.figureLabel}>Accounts</span>
                </div>
                <div className={styles.figure}>
                  <span className={styles.figureValue}>{formatNumber(staffAccounts)}</span>
                  <span className={styles.figureLabel}>Staff roles</span>
                </div>
                <div className={styles.figure}>
                  <span className={styles.figureValue}>{formatNumber(roles.CUSTOMER)}</span>
                  <span className={styles.figureLabel}>Customer role</span>
                </div>
              </div>
              <p className={styles.subhead}>
                <span>Accounts by role</span>
                <span>Share</span>
              </p>
              <MeterList
                label="Accounts by role"
                items={USER_ROLES.map((role) => ({ key: role, label: ROLE_LABELS[role], value: roles[role] }))}
              />
              <hr className={styles.divider} />
              <p className={styles.subhead}>
                <span>Newest accounts</span>
                <span>By account number</span>
              </p>
              <ul className={styles.people}>
                {newest.map((user) => (
                  <li key={user.id} className={styles.person}>
                    <Avatar name={user.name} size={30} />
                    <div className={styles.personText}>
                      <p className={styles.personName}>
                        {user.name}
                        {user.id === currentUserId && <span className={styles.cellMuted}> · you</span>}
                      </p>
                      <p className={styles.personEmail}>{user.email}</p>
                    </div>
                    <UserRoleBadge role={user.role} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <Panel
          title="Employees"
          description="Staff records used when recording orders"
          headingLevel={3}
          actions={
            <Link to="/employees" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
              Manage employees <ArrowRight aria-hidden />
            </Link>
          }
        >
          {employees.error && !team ? (
            <ErrorState compact error={employees.error} onRetry={employees.onRetry} />
          ) : employees.loading || !team ? (
            <ListSkeleton rows={3} />
          ) : (
            <>
              <div className={styles.figureRow}>
                <div className={styles.figure}>
                  <span className={styles.figureValue}>{formatNumber(employees.total)}</span>
                  <span className={styles.figureLabel}>Employees</span>
                </div>
                <div className={styles.figure}>
                  <span className={styles.figureValue}>{formatMoney(team.totalSalary)}</span>
                  <span className={styles.figureLabel}>Combined salaries</span>
                </div>
                <div className={styles.figure}>
                  <span className={styles.figureValue}>{team.averageSalary === null ? '—' : formatMoney(team.averageSalary)}</span>
                  <span className={styles.figureLabel}>Average salary</span>
                </div>
              </div>
              <p className={styles.subhead}>
                <span>Employees by role</span>
                <span>Share</span>
              </p>
              <MeterList
                label="Employees by role"
                items={TEAM_ORDER.map((role) => ({ key: role, label: <EmployeeRoleBadge role={role} />, value: team.byRole[role] }))}
              />
              <hr className={styles.divider} />
              <p className={styles.footnote}>
                <Info aria-hidden />
                Employee records and login accounts are kept separately, and the API does not return which account belongs to which
                employee.
              </p>
            </>
          )}
        </Panel>
      </div>
    </Section>
  );
}
