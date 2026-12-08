import { Info, Plus, Truck } from 'lucide-react';
import { useState } from 'react';
import { suppliersApi } from '../../api/suppliers';
import { useCurrentUser } from '../../auth/AuthProvider';
import { abilitiesFor } from '../../auth/permissions';
import { crudStyles } from '../../components/crud/FormDialog';
import { RowActions } from '../../components/crud/RowActions';
import { useDeleteFlow } from '../../components/crud/useDeleteFlow';
import { PageHeader } from '../../components/layout/PageHeader';
import { DataTable, type Column } from '../../components/table/DataTable';
import { Pagination } from '../../components/table/Pagination';
import { matchesQuery, TableToolbar } from '../../components/table/TableToolbar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { EmptyState } from '../../components/ui/States';
import { useOpenOnParam } from '../../hooks/useOpenOnParam';
import { usePagination } from '../../hooks/usePagination';
import { usePagedList, useResourceMutations } from '../../hooks/useResource';
import type { Supplier } from '../../types/models';
import { SupplierFormDialog } from './SupplierFormDialog';

export default function SuppliersPage() {
  const user = useCurrentUser();
  const abilities = abilitiesFor(user.role, 'suppliers');
  const { page, limit, setPage, setLimit } = usePagination();
  const [query, setQuery] = useState('');
  const [formTarget, setFormTarget] = useState<Supplier | 'new' | null>(null);
  useOpenOnParam(() => setFormTarget('new'), abilities.create);

  const list = usePagedList('suppliers', suppliersApi, { page, limit });
  const { remove } = useResourceMutations('suppliers', suppliersApi);

  const deleteFlow = useDeleteFlow<Supplier>({
    mutation: remove,
    getId: (supplier) => supplier.supplier_id,
    getName: (supplier) => supplier.supplier_name,
    noun: 'supplier',
    consequence: () => 'Its links to medicines are removed too; the medicines themselves are kept.',
  });

  const rows = (list.data?.data ?? []).filter((supplier) =>
    matchesQuery(query, supplier.supplier_name, supplier.phone, supplier.supplier_id),
  );

  const columns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier',
      mobile: 'title',
      cell: (supplier) => <span className={crudStyles.primaryText}>{supplier.supplier_name}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      mobileLabel: 'Phone',
      cell: (supplier) => (
        <a href={`tel:${supplier.phone.replace(/\s+/g, '')}`} className="tabular">
          {supplier.phone}
        </a>
      ),
    },
    {
      key: 'id',
      header: 'ID',
      align: 'right',
      width: '96px',
      mobileLabel: 'ID',
      cell: (supplier) => <span className={crudStyles.idText}>#{supplier.supplier_id}</span>,
    },
  ];

  const readOnly = !abilities.create && !abilities.update && !abilities.remove;

  return (
    <>
      <PageHeader
        title="Suppliers"
        description="Wholesalers and distributors that stock your shelves."
        actions={
          abilities.create && (
            <Button variant="primary" icon={<Plus />} onClick={() => setFormTarget('new')}>
              Add supplier
            </Button>
          )
        }
      />

      <Panel flush>
        <TableToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search by name or phone"
          loadedCount={list.data?.data.length ?? 0}
          noun="supplier"
          end={readOnly ? <Badge tone="outline">Read-only</Badge> : undefined}
        />
        <DataTable
          caption="Suppliers"
          columns={columns}
          rows={rows}
          getRowKey={(supplier) => supplier.supplier_id}
          loading={list.isPending}
          fetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          skeletonRows={Math.min(limit, 10)}
          rowActions={
            abilities.update || abilities.remove
              ? (supplier) => (
                  <RowActions
                    name={supplier.supplier_name}
                    onEdit={abilities.update ? () => setFormTarget(supplier) : undefined}
                    onDelete={abilities.remove ? () => deleteFlow.request(supplier) : undefined}
                  />
                )
              : undefined
          }
          empty={
            query ? (
              <EmptyState compact title="No suppliers match your search" description="The search covers this page only." />
            ) : (
              <EmptyState
                icon={<Truck />}
                title="No suppliers yet"
                description="Add the companies you order stock from, with a phone number for re-orders."
                actions={
                  abilities.create && (
                    <Button variant="primary" size="sm" icon={<Plus />} onClick={() => setFormTarget('new')}>
                      Add supplier
                    </Button>
                  )
                }
              />
            )
          }
        />
        <Pagination meta={list.data?.pagination} onPageChange={setPage} onLimitChange={setLimit} noun="suppliers" />
        <p className={crudStyles.footnote}>
          <span>
            <Info aria-hidden />
            Which medicines each supplier provides is stored in the database but not yet available through the API.
          </span>
        </p>
      </Panel>

      <SupplierFormDialog target={formTarget} onClose={() => setFormTarget(null)} />
      {deleteFlow.dialog}
    </>
  );
}
