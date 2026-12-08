import { Plus, Tags } from 'lucide-react';
import { useMemo, useState } from 'react';
import { categoriesApi } from '../../api/categories';
import { abilitiesFor } from '../../auth/permissions';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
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
import { useMedicineLookup } from '../../hooks/useLookups';
import { usePagination } from '../../hooks/usePagination';
import { usePagedList, useResourceMutations } from '../../hooks/useResource';
import type { Category } from '../../types/models';
import { formatNumber } from '../../utils/format';
import { CategoryFormDialog } from './CategoryFormDialog';

export default function CategoriesPage() {
  const user = useCurrentUser();
  const { can } = useAuth();
  const abilities = abilitiesFor(user.role, 'categories');
  const { page, limit, setPage, setLimit } = usePagination();
  const [query, setQuery] = useState('');
  const [formTarget, setFormTarget] = useState<Category | 'new' | null>(null);

  const list = usePagedList('categories', categoriesApi, { page, limit });
  const { remove } = useResourceMutations('categories', categoriesApi);
  const medicines = useMedicineLookup();

  // How many medicines each category holds, from the cached medicine list.
  const medicineCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const medicine of medicines.data?.items ?? []) {
      if (medicine.category_id !== null) counts.set(medicine.category_id, (counts.get(medicine.category_id) ?? 0) + 1);
    }
    return counts;
  }, [medicines.data]);

  const deleteFlow = useDeleteFlow<Category>({
    mutation: remove,
    getId: (category) => category.category_id,
    getName: (category) => category.category_name,
    noun: 'category',
    consequence: () => 'Its medicines are kept and become uncategorised.',
  });

  const rows = (list.data?.data ?? []).filter((category) => matchesQuery(query, category.category_name, category.category_id));

  const columns: Column<Category>[] = [
    {
      key: 'name',
      header: 'Category',
      mobile: 'title',
      cell: (category) => <span className={crudStyles.primaryText}>{category.category_name}</span>,
    },
    {
      key: 'medicines',
      header: 'Medicines',
      align: 'right',
      mobileLabel: 'Medicines',
      cell: (category) =>
        can('medicines:read') ? (
          medicines.isPending ? (
            <span className={crudStyles.muted}>…</span>
          ) : (
            formatNumber(medicineCounts.get(category.category_id) ?? 0)
          )
        ) : (
          <span className={crudStyles.muted}>—</span>
        ),
    },
    {
      key: 'id',
      header: 'ID',
      align: 'right',
      width: '96px',
      mobileLabel: 'ID',
      cell: (category) => <span className={crudStyles.idText}>#{category.category_id}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group medicines so they are easier to find on the shelf and in reports."
        actions={
          abilities.create && (
            <Button variant="primary" icon={<Plus />} onClick={() => setFormTarget('new')}>
              New category
            </Button>
          )
        }
      />

      <Panel flush>
        <TableToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search categories"
          loadedCount={list.data?.data.length ?? 0}
          noun="category"
          end={!abilities.create && !abilities.update ? <Badge tone="outline">Read-only</Badge> : undefined}
        />
        <DataTable
          caption="Categories"
          columns={columns}
          rows={rows}
          getRowKey={(category) => category.category_id}
          loading={list.isPending}
          fetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          skeletonRows={limit > 10 ? 10 : limit}
          rowActions={
            abilities.update || abilities.remove
              ? (category) => (
                  <RowActions
                    name={category.category_name}
                    onEdit={abilities.update ? () => setFormTarget(category) : undefined}
                    onDelete={abilities.remove ? () => deleteFlow.request(category) : undefined}
                  />
                )
              : undefined
          }
          empty={
            query ? (
              <EmptyState compact title="No categories match your search" description="The search covers this page only. Try another page or clear the search." />
            ) : (
              <EmptyState
                icon={<Tags />}
                title="No categories yet"
                description="Create categories such as Analgesics or Vitamins to organise your inventory."
                actions={
                  abilities.create && (
                    <Button variant="primary" size="sm" icon={<Plus />} onClick={() => setFormTarget('new')}>
                      New category
                    </Button>
                  )
                }
              />
            )
          }
        />
        <Pagination meta={list.data?.pagination} onPageChange={setPage} onLimitChange={setLimit} noun="categories" />
      </Panel>

      <CategoryFormDialog target={formTarget} onClose={() => setFormTarget(null)} />
      {deleteFlow.dialog}
    </>
  );
}
