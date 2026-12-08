import { IdCard, Plus } from 'lucide-react';
import { useState } from 'react';
import { employeesApi } from '../../api/employees';
import { useCurrentUser } from '../../auth/AuthProvider';
import { abilitiesFor } from '../../auth/permissions';
import { crudStyles } from '../../components/crud/FormDialog';
import { RowActions } from '../../components/crud/RowActions';
import { useDeleteFlow } from '../../components/crud/useDeleteFlow';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmployeeRoleBadge } from '../../components/status/StatusBadges';
import { DataTable, type Column } from '../../components/table/DataTable';
import { Pagination } from '../../components/table/Pagination';
import { matchesQuery, TableToolbar } from '../../components/table/TableToolbar';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { EmptyState } from '../../components/ui/States';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { usePagination } from '../../hooks/usePagination';
import { usePagedList, useResourceMutations } from '../../hooks/useResource';
import type { Employee } from '../../types/models';
import { formatMoney } from '../../utils/format';
import { EmployeeFormDialog } from './EmployeeFormDialog';

export default function EmployeesPage() {
  const user = useCurrentUser();
  const abilities = abilitiesFor(user.role, 'employees');
  const isMobile = useIsMobile();
  const { page, limit, setPage, setLimit } = usePagination();
  const [query, setQuery] = useState('');
  const [formTarget, setFormTarget] = useState<Employee | 'new' | null>(null);

  const list = usePagedList('employees', employeesApi, { page, limit });
  const { remove } = useResourceMutations('employees', employeesApi);

  const deleteFlow = useDeleteFlow<Employee>({
    mutation: remove,
    getId: (employee) => employee.employee_id,
    getName: (employee) => employee.full_name,
    noun: 'employee',
    conflict:
      'This employee has recorded orders, and order history must keep who served each sale. Reassign or delete those orders first, or keep the employee record.',
  });

  const rows = (list.data?.data ?? []).filter((employee) =>
    matchesQuery(query, employee.full_name, employee.role, employee.employee_id),
  );

  const columns: Column<Employee>[] = [
    {
      key: 'name',
      header: 'Employee',
      mobile: 'title',
      cell: (employee) => (
        <span className={crudStyles.personCell}>
          {!isMobile && <Avatar name={employee.full_name} size={30} />}
          <span className={crudStyles.primaryText}>{employee.full_name}</span>
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      mobile: 'badge',
      cell: (employee) => <EmployeeRoleBadge role={employee.role} />,
    },
    {
      key: 'salary',
      header: 'Salary',
      align: 'right',
      mobileLabel: 'Salary',
      cell: (employee) => <span className="tabular">{formatMoney(employee.salary)}</span>,
    },
    {
      key: 'id',
      header: 'Employee ID',
      align: 'right',
      width: '120px',
      mobileLabel: 'Employee ID',
      cell: (employee) => <span className={crudStyles.idText}>#{employee.employee_id}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Employees"
        description="Pharmacy staff and their roles. Orders record which employee served each sale."
        actions={
          abilities.create && (
            <Button variant="primary" icon={<Plus />} onClick={() => setFormTarget('new')}>
              Add employee
            </Button>
          )
        }
      />

      <Panel flush>
        <TableToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search name or role"
          loadedCount={list.data?.data.length ?? 0}
          noun="employee"
        />
        <DataTable
          caption="Employees"
          columns={columns}
          rows={rows}
          getRowKey={(employee) => employee.employee_id}
          loading={list.isPending}
          fetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          skeletonRows={Math.min(limit, 10)}
          rowActions={
            abilities.update || abilities.remove
              ? (employee) => (
                  <RowActions
                    name={employee.full_name}
                    onEdit={abilities.update ? () => setFormTarget(employee) : undefined}
                    onDelete={abilities.remove ? () => deleteFlow.request(employee) : undefined}
                  />
                )
              : undefined
          }
          empty={
            query ? (
              <EmptyState compact title="No employees match your search" description="The search covers this page only." />
            ) : (
              <EmptyState
                icon={<IdCard />}
                title="No employees yet"
                description="Every order records the employee who served it, so add your staff before taking orders."
                actions={
                  abilities.create && (
                    <Button variant="primary" size="sm" icon={<Plus />} onClick={() => setFormTarget('new')}>
                      Add employee
                    </Button>
                  )
                }
              />
            )
          }
        />
        <Pagination meta={list.data?.pagination} onPageChange={setPage} onLimitChange={setLimit} noun="employees" />
      </Panel>

      <EmployeeFormDialog target={formTarget} onClose={() => setFormTarget(null)} />
      {deleteFlow.dialog}
    </>
  );
}
