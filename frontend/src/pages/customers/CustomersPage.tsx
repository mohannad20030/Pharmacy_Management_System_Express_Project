import { Mail, Pencil, Phone, Plus, Trash2, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { customersApi } from '../../api/customers';
import { useCurrentUser } from '../../auth/AuthProvider';
import { abilitiesFor } from '../../auth/permissions';
import { DetailSheet } from '../../components/crud/DetailSheet';
import { crudStyles } from '../../components/crud/FormDialog';
import { RowActions } from '../../components/crud/RowActions';
import { useDeleteFlow } from '../../components/crud/useDeleteFlow';
import { PageHeader } from '../../components/layout/PageHeader';
import { DataTable, type Column } from '../../components/table/DataTable';
import { Pagination } from '../../components/table/Pagination';
import { matchesQuery, TableToolbar } from '../../components/table/TableToolbar';
import { Avatar } from '../../components/ui/Avatar';
import { Button, buttonClass } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { EmptyState } from '../../components/ui/States';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { useOpenOnParam } from '../../hooks/useOpenOnParam';
import { usePagination } from '../../hooks/usePagination';
import { usePagedList, useResourceMutations } from '../../hooks/useResource';
import type { Customer } from '../../types/models';
import { CustomerFormDialog } from './CustomerFormDialog';

const telHref = (phone: string) => `tel:${phone.replace(/\s+/g, '')}`;

export default function CustomersPage() {
  const user = useCurrentUser();
  const abilities = abilitiesFor(user.role, 'customers');
  const isMobile = useIsMobile();
  const { page, limit, setPage, setLimit } = usePagination();
  const [query, setQuery] = useState('');
  const [formTarget, setFormTarget] = useState<Customer | 'new' | null>(null);
  useOpenOnParam(() => setFormTarget('new'), abilities.create);
  const [viewing, setViewing] = useState<Customer | null>(null);

  const list = usePagedList('customers', customersApi, { page, limit });
  const { remove } = useResourceMutations('customers', customersApi);

  const deleteFlow = useDeleteFlow<Customer>({
    mutation: remove,
    getId: (customer) => customer.customer_id,
    getName: (customer) => customer.full_name,
    noun: 'customer',
    consequence: () => 'Their past orders are kept and will show as walk-in sales.',
  });

  const rows = (list.data?.data ?? []).filter((customer) =>
    matchesQuery(query, customer.full_name, customer.phone, customer.email, customer.city, customer.customer_id),
  );

  const columns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      mobile: 'title',
      cell: (customer) => (
        <span className={crudStyles.personCell}>
          {!isMobile && <Avatar name={customer.full_name} size={30} />}
          <button type="button" className={crudStyles.primaryButton} onClick={() => setViewing(customer)}>
            {customer.full_name}
          </button>
        </span>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      mobileLabel: 'Phone',
      cell: (customer) => (
        <a href={telHref(customer.phone)} className="tabular">
          {customer.phone}
        </a>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      hideBelow: 'lg',
      mobileLabel: 'Email',
      cell: (customer) =>
        customer.email ? <a href={`mailto:${customer.email}`}>{customer.email}</a> : <span className={crudStyles.muted}>—</span>,
    },
    {
      key: 'city',
      header: 'City',
      mobileLabel: 'City',
      cell: (customer) => customer.city ?? <span className={crudStyles.muted}>—</span>,
    },
    {
      key: 'id',
      header: 'ID',
      align: 'right',
      width: '88px',
      hideBelow: 'xl',
      mobile: 'hidden',
      cell: (customer) => <span className={crudStyles.idText}>#{customer.customer_id}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Customers"
        description="Registered customers. Walk-in sales do not need a customer record."
        actions={
          abilities.create && (
            <Button variant="primary" icon={<Plus />} onClick={() => setFormTarget('new')}>
              Add customer
            </Button>
          )
        }
      />

      <Panel flush>
        <TableToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search name, phone, email or city"
          loadedCount={list.data?.data.length ?? 0}
          noun="customer"
        />
        <DataTable
          caption="Customers"
          columns={columns}
          rows={rows}
          getRowKey={(customer) => customer.customer_id}
          loading={list.isPending}
          fetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          skeletonRows={Math.min(limit, 10)}
          rowActions={
            abilities.update || abilities.remove
              ? (customer) => (
                  <RowActions
                    name={customer.full_name}
                    onEdit={abilities.update ? () => setFormTarget(customer) : undefined}
                    onDelete={abilities.remove ? () => deleteFlow.request(customer) : undefined}
                  />
                )
              : undefined
          }
          empty={
            query ? (
              <EmptyState compact title="No customers match your search" description="The search covers this page only." />
            ) : (
              <EmptyState
                icon={<UsersRound />}
                title="No customers yet"
                description="Add regular customers to link their purchases. Walk-in sales work without one."
                actions={
                  abilities.create && (
                    <Button variant="primary" size="sm" icon={<Plus />} onClick={() => setFormTarget('new')}>
                      Add customer
                    </Button>
                  )
                }
              />
            )
          }
        />
        <Pagination meta={list.data?.pagination} onPageChange={setPage} onLimitChange={setLimit} noun="customers" />
      </Panel>

      <DetailSheet
        open={viewing !== null}
        onClose={() => setViewing(null)}
        kind="Customer"
        title={viewing?.full_name}
        items={
          viewing
            ? [
                { label: 'Phone', value: <a href={telHref(viewing.phone)}>{viewing.phone}</a> },
                {
                  label: 'Email',
                  value: viewing.email ? <a href={`mailto:${viewing.email}`}>{viewing.email}</a> : 'Not provided',
                },
                { label: 'City', value: viewing.city ?? 'Not provided' },
                { label: 'Customer ID', value: <span className="mono">#{viewing.customer_id}</span> },
              ]
            : []
        }
        footer={
          viewing && (
            <>
              {viewing.email && (
                <a className={buttonClass({})} href={`mailto:${viewing.email}`}>
                  <Mail aria-hidden />
                  Email
                </a>
              )}
              <a className={buttonClass({})} href={telHref(viewing.phone)}>
                <Phone aria-hidden />
                Call
              </a>
              {abilities.remove && (
                <Button
                  icon={<Trash2 />}
                  onClick={() => {
                    deleteFlow.request(viewing);
                    setViewing(null);
                  }}
                >
                  Delete
                </Button>
              )}
              {abilities.update && (
                <Button
                  variant="primary"
                  icon={<Pencil />}
                  onClick={() => {
                    setFormTarget(viewing);
                    setViewing(null);
                  }}
                >
                  Edit
                </Button>
              )}
            </>
          )
        }
      />

      <CustomerFormDialog target={formTarget} onClose={() => setFormTarget(null)} />
      {deleteFlow.dialog}
    </>
  );
}
