import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Info, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { queryKeys } from '../../api/queryKeys';
import { usersApi } from '../../api/users';
import { useCurrentUser } from '../../auth/AuthProvider';
import { crudStyles } from '../../components/crud/FormDialog';
import { PageHeader } from '../../components/layout/PageHeader';
import { UserRoleBadge } from '../../components/status/StatusBadges';
import { DataTable, type Column } from '../../components/table/DataTable';
import { Pagination } from '../../components/table/Pagination';
import { matchesQuery, TableToolbar } from '../../components/table/TableToolbar';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Panel } from '../../components/ui/Panel';
import { EmptyState } from '../../components/ui/States';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { usePagination } from '../../hooks/usePagination';
import type { User } from '../../types/models';
import { ROLE_LABELS } from '../../auth/permissions';

export default function UsersPage() {
  const currentUser = useCurrentUser();
  const isMobile = useIsMobile();
  const { page, limit, setPage, setLimit } = usePagination();
  const [query, setQuery] = useState('');

  const list = useQuery({
    queryKey: queryKeys.list('users', { page, limit }),
    queryFn: ({ signal }) => usersApi.list({ page, limit }, signal),
    placeholderData: keepPreviousData,
  });

  const rows = (list.data?.data ?? []).filter((user) =>
    matchesQuery(query, user.name, user.email, user.role, ROLE_LABELS[user.role], user.id),
  );

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'Name',
      mobile: 'title',
      cell: (user) => (
        <span className={crudStyles.personCell}>
          {!isMobile && <Avatar name={user.name} size={30} />}
          <span className={crudStyles.primaryText}>{user.name}</span>
          {user.id === currentUser.id && <Badge tone="outline">You</Badge>}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      mobile: 'subtitle',
      cell: (user) => <span style={{ color: 'var(--color-text-secondary)' }}>{user.email}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      mobile: 'badge',
      cell: (user) => <UserRoleBadge role={user.role} />,
    },
    {
      key: 'id',
      header: 'User ID',
      align: 'right',
      width: '100px',
      mobileLabel: 'User ID',
      cell: (user) => <span className={crudStyles.idText}>#{user.id}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title="User accounts"
        description="Everyone who can sign in, and the role that decides what they can do."
      />

      <Panel flush>
        <TableToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search name, email or role"
          loadedCount={list.data?.data.length ?? 0}
          noun="account"
          end={<Badge tone="outline">Read-only</Badge>}
        />
        <DataTable
          caption="User accounts"
          columns={columns}
          rows={rows}
          getRowKey={(user) => user.id}
          loading={list.isPending}
          fetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          skeletonRows={Math.min(limit, 10)}
          empty={
            query ? (
              <EmptyState compact title="No accounts on this page match" description="The search covers this page only." />
            ) : (
              <EmptyState icon={<ShieldCheck />} title="No user accounts" description="Accounts appear here when people register." />
            )
          }
        />
        <Pagination meta={list.data?.pagination} onPageChange={setPage} onLimitChange={setLimit} noun="accounts" />
        <p className={crudStyles.footnote}>
          <span>
            <Info aria-hidden />
            The API can list accounts but cannot create, edit or delete them, or change roles. Role changes are made in the
            database for now.
          </span>
        </p>
      </Panel>
    </>
  );
}
