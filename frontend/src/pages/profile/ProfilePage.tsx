import { Check, LogOut, Minus } from 'lucide-react';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
import { abilitiesFor, hasPermission, ROLE_DESCRIPTIONS, type PermissionResource } from '../../auth/permissions';
import { PageHeader } from '../../components/layout/PageHeader';
import { UserRoleBadge } from '../../components/status/StatusBadges';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import styles from './ProfilePage.module.css';

const RESOURCES: Array<{ key: PermissionResource; label: string }> = [
  { key: 'medicines', label: 'Medicines' },
  { key: 'categories', label: 'Categories' },
  { key: 'suppliers', label: 'Suppliers' },
  { key: 'customers', label: 'Customers' },
  { key: 'employees', label: 'Employees' },
  { key: 'orders', label: 'Orders' },
];

function Mark({ allowed, label }: { allowed: boolean; label: string }) {
  return allowed ? (
    <span className={styles.yes} title={`Can ${label}`}>
      <Check aria-hidden />
      <span className="visually-hidden">Yes</span>
    </span>
  ) : (
    <span className={styles.no} title={`Cannot ${label}`}>
      <Minus aria-hidden />
      <span className="visually-hidden">No</span>
    </span>
  );
}

export default function ProfilePage() {
  const user = useCurrentUser();
  const { logout } = useAuth();

  return (
    <>
      <PageHeader title="Profile" description="Your account and what your role allows you to do." />

      <div className={styles.grid}>
        <Panel title="Account">
          <div className={styles.identity}>
            <Avatar name={user.name} size={56} />
            <div className={styles.nameBlock}>
              <p className={styles.name}>{user.name}</p>
              <p className={styles.email}>{user.email}</p>
            </div>
            <dl className={styles.facts}>
              <div>
                <dt>Role</dt>
                <dd>
                  <UserRoleBadge role={user.role} />
                </dd>
              </div>
              <div>
                <dt>User ID</dt>
                <dd className="mono">#{user.id}</dd>
              </div>
              <div>
                <dt>Session</dt>
                <dd>Signed in · expires automatically</dd>
              </div>
            </dl>
            <Button icon={<LogOut />} onClick={() => void logout()}>
              Sign out
            </Button>
          </div>
        </Panel>

        <Panel title="Your access" description="Set by your role. Only an administrator can change it.">
          <p className={styles.roleText}>{ROLE_DESCRIPTIONS[user.role]}</p>
          <table className={styles.matrix}>
            <caption className="visually-hidden">Permissions for your role</caption>
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col">View</th>
                <th scope="col">Add</th>
                <th scope="col">Edit</th>
                <th scope="col">Delete</th>
              </tr>
            </thead>
            <tbody>
              {RESOURCES.map((resource) => {
                const abilities = abilitiesFor(user.role, resource.key);
                const area = resource.label.toLowerCase();
                return (
                  <tr key={resource.key}>
                    <th scope="row">{resource.label}</th>
                    <td>
                      <Mark allowed={abilities.read} label={`view ${area}`} />
                    </td>
                    <td>
                      <Mark allowed={abilities.create} label={`add ${area}`} />
                    </td>
                    <td>
                      <Mark allowed={abilities.update} label={`edit ${area}`} />
                    </td>
                    <td>
                      <Mark allowed={abilities.remove} label={`delete ${area}`} />
                    </td>
                  </tr>
                );
              })}
              <tr>
                <th scope="row">User accounts</th>
                <td>
                  <Mark allowed={hasPermission(user.role, 'users:read')} label="view user accounts" />
                </td>
                <td>
                  <Mark allowed={false} label="add user accounts" />
                </td>
                <td>
                  <Mark allowed={false} label="edit user accounts" />
                </td>
                <td>
                  <Mark allowed={false} label="delete user accounts" />
                </td>
              </tr>
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
