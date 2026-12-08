import { Info, Pencil, Pill, Plus, ReceiptText, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { medicinesApi } from '../../api/medicines';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
import { abilitiesFor } from '../../auth/permissions';
import { DetailSheet } from '../../components/crud/DetailSheet';
import { crudStyles } from '../../components/crud/FormDialog';
import { RowActions } from '../../components/crud/RowActions';
import { useDeleteFlow } from '../../components/crud/useDeleteFlow';
import { PageHeader } from '../../components/layout/PageHeader';
import { ExpiryBadge, StockBadge, StockLevel } from '../../components/status/StatusBadges';
import { DataTable, type Column } from '../../components/table/DataTable';
import { Pagination } from '../../components/table/Pagination';
import { FilterChips, matchesQuery, TableToolbar } from '../../components/table/TableToolbar';
import { Badge } from '../../components/ui/Badge';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { EmptyState } from '../../components/ui/States';
import { config } from '../../config';
import { useCategoryLookup } from '../../hooks/useLookups';
import { useOpenOnParam } from '../../hooks/useOpenOnParam';
import { usePagination } from '../../hooks/usePagination';
import { usePagedList, useResourceMutations } from '../../hooks/useResource';
import type { Medicine } from '../../types/models';
import { describeDaysUntil, formatDate, formatMoney, formatNumber } from '../../utils/format';
import { getExpiryStatus, getStockStatus } from '../../utils/inventory';
import { MedicineFormDialog } from './MedicineFormDialog';

type StatusFilter = 'all' | 'low' | 'out' | 'soon' | 'expired';

const FILTERS: Record<StatusFilter, (medicine: Medicine) => boolean> = {
  all: () => true,
  low: (medicine) => getStockStatus(medicine.stock) === 'low',
  out: (medicine) => getStockStatus(medicine.stock) === 'out',
  soon: (medicine) => getExpiryStatus(medicine.expiry_date).status === 'soon',
  expired: (medicine) => getExpiryStatus(medicine.expiry_date).status === 'expired',
};

export default function MedicinesPage() {
  const user = useCurrentUser();
  const { can } = useAuth();
  const abilities = abilitiesFor(user.role, 'medicines');
  const { page, limit, setPage, setLimit } = usePagination();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [formTarget, setFormTarget] = useState<Medicine | 'new' | null>(null);
  useOpenOnParam(() => setFormTarget('new'), abilities.create);
  const [viewing, setViewing] = useState<Medicine | null>(null);

  const list = usePagedList('medicines', medicinesApi, { page, limit });
  const categories = useCategoryLookup();
  const { remove } = useResourceMutations('medicines', medicinesApi);

  const deleteFlow = useDeleteFlow<Medicine>({
    mutation: remove,
    getId: (medicine) => medicine.medicine_id,
    getName: (medicine) => medicine.medicine_name,
    noun: 'medicine',
    conflict:
      'This medicine appears in recorded orders, so it cannot be deleted without breaking order history. Set its stock to 0 instead to take it off sale.',
  });

  const loaded = list.data?.data ?? [];
  const counts = useMemo(
    () =>
      Object.fromEntries(
        (Object.keys(FILTERS) as StatusFilter[]).map((key) => [key, loaded.filter(FILTERS[key]).length]),
      ) as Record<StatusFilter, number>,
    [loaded],
  );

  const categoryName = (medicine: Medicine) =>
    medicine.category_id === null ? null : (categories.map.get(medicine.category_id)?.category_name ?? `Category #${medicine.category_id}`);

  const rows = loaded
    .filter(FILTERS[status])
    .filter((medicine) => matchesQuery(query, medicine.medicine_name, categoryName(medicine), medicine.medicine_id));

  const columns: Column<Medicine>[] = [
    {
      key: 'name',
      header: 'Medicine',
      mobile: 'title',
      cell: (medicine) => (
        <span className={crudStyles.primaryCell}>
          <button type="button" className={crudStyles.primaryButton} onClick={() => setViewing(medicine)}>
            {medicine.medicine_name}
          </button>
          <span className={crudStyles.idText}>#{medicine.medicine_id}</span>
        </span>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      hideBelow: 'lg',
      mobileLabel: 'Category',
      cell: (medicine) => {
        const name = categoryName(medicine);
        return name ? <Badge tone="neutral">{name}</Badge> : <span className={crudStyles.muted}>Uncategorised</span>;
      },
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      mobileLabel: 'Price',
      cell: (medicine) => <span className="tabular">{formatMoney(medicine.price)}</span>,
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      mobileLabel: 'Stock',
      cell: (medicine) => <StockLevel stock={medicine.stock} />,
    },
    {
      key: 'stockStatus',
      header: 'Availability',
      mobile: 'badge',
      cell: (medicine) => <StockBadge stock={medicine.stock} />,
    },
    {
      key: 'expiry',
      header: 'Expiry',
      mobileLabel: 'Expiry',
      cell: (medicine) => <span className="tabular">{formatDate(medicine.expiry_date)}</span>,
    },
    {
      key: 'expiryStatus',
      header: 'Shelf life',
      hideBelow: 'xl',
      mobile: 'badge',
      cell: (medicine) => <ExpiryBadge expiryDate={medicine.expiry_date} />,
    },
  ];

  const viewingExpiry = viewing ? getExpiryStatus(viewing.expiry_date) : null;

  return (
    <>
      <PageHeader
        title="Medicines"
        description="Your inventory: prices, stock on hand and expiry dates."
        actions={
          abilities.create && (
            <Button variant="primary" icon={<Plus />} onClick={() => setFormTarget('new')}>
              Add medicine
            </Button>
          )
        }
      />

      <Panel flush>
        <FilterChips
          label="Filter by status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'low', label: 'Low stock', count: counts.low },
            { value: 'out', label: 'Out of stock', count: counts.out },
            { value: 'soon', label: 'Expiring soon', count: counts.soon },
            { value: 'expired', label: 'Expired', count: counts.expired },
          ]}
        />
        <TableToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search name or category"
          loadedCount={loaded.length}
          noun="medicine"
          end={!abilities.create && !abilities.update ? <Badge tone="outline">Read-only</Badge> : undefined}
        />
        <DataTable
          caption="Medicines"
          columns={columns}
          rows={rows}
          getRowKey={(medicine) => medicine.medicine_id}
          loading={list.isPending}
          fetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          skeletonRows={Math.min(limit, 10)}
          rowActions={
            abilities.update || abilities.remove
              ? (medicine) => (
                  <RowActions
                    name={medicine.medicine_name}
                    onEdit={abilities.update ? () => setFormTarget(medicine) : undefined}
                    onDelete={abilities.remove ? () => deleteFlow.request(medicine) : undefined}
                  />
                )
              : undefined
          }
          empty={
            query || status !== 'all' ? (
              <EmptyState
                compact
                title="No medicines on this page match"
                description="Filters and search cover the medicines on this page only. Show more rows per page or check other pages."
                actions={
                  <Button
                    size="sm"
                    onClick={() => {
                      setQuery('');
                      setStatus('all');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Pill />}
                title="No medicines in inventory"
                description="Add your first product with its price, stock and expiry date."
                actions={
                  abilities.create && (
                    <Button variant="primary" size="sm" icon={<Plus />} onClick={() => setFormTarget('new')}>
                      Add medicine
                    </Button>
                  )
                }
              />
            )
          }
        />
        <Pagination meta={list.data?.pagination} onPageChange={setPage} onLimitChange={setLimit} noun="medicines" />
        <p className={crudStyles.footnote}>
          <span>
            <Info aria-hidden />
            Low stock means {config.lowStockThreshold} units or fewer. Expiring soon means within {config.nearExpiryDays} days.
          </span>
          <span>These thresholds are frontend settings (see .env).</span>
        </p>
      </Panel>

      <DetailSheet
        open={viewing !== null}
        onClose={() => setViewing(null)}
        kind="Medicine"
        title={viewing?.medicine_name}
        badges={
          viewing && (
            <>
              <StockBadge stock={viewing.stock} />
              <ExpiryBadge expiryDate={viewing.expiry_date} />
            </>
          )
        }
        items={
          viewing
            ? [
                { label: 'Category', value: categoryName(viewing) ?? 'Uncategorised' },
                { label: 'Unit price', value: formatMoney(viewing.price) },
                { label: 'Stock on hand', value: `${formatNumber(viewing.stock)} units` },
                {
                  label: 'Expiry date',
                  value: (
                    <>
                      {formatDate(viewing.expiry_date)}
                      {viewingExpiry?.days !== null && viewingExpiry?.days !== undefined && (
                        <span className={crudStyles.muted}>
                          {' '}
                          · {viewingExpiry.days < 0 ? 'expired' : 'expires'} {describeDaysUntil(viewingExpiry.days)}
                        </span>
                      )}
                    </>
                  ),
                },
                { label: 'Stock value', value: `${formatMoney(Number(viewing.price) * viewing.stock)} at list price` },
                { label: 'Medicine ID', value: <span className="mono">#{viewing.medicine_id}</span> },
              ]
            : []
        }
        footer={
          viewing && (
            <>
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
                  icon={<Pencil />}
                  onClick={() => {
                    setFormTarget(viewing);
                    setViewing(null);
                  }}
                >
                  Edit
                </Button>
              )}
              {can('orders:create') && (
                <ButtonLink variant="primary" icon={<ReceiptText />} to={`/orders/new?medicine=${viewing.medicine_id}`}>
                  New order
                </ButtonLink>
              )}
            </>
          )
        }
      />

      <MedicineFormDialog target={formTarget} onClose={() => setFormTarget(null)} />
      {deleteFlow.dialog}
    </>
  );
}
