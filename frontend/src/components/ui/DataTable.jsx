import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { TableSkeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { ChipScroller } from './MotionPrimitives';

export function DataTable({
  data = [],
  columns = [],
  loading = false,
  searchPlaceholder = 'Search records...',
  searchKeys = [],
  filters = [],
  initialPageSize = 10,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try changing your search query or filters.',
  actions,
  onRowClick
}) {
  const [query, setQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState({});
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [page, setPage] = useState(1);

  const handleFilterChange = (filterKey, val) => {
    setActiveFilters((prev) => ({ ...prev, [filterKey]: val }));
    setPage(1);
  };

  const handleSort = (colKey) => {
    setSortConfig((prev) => {
      if (prev.key === colKey) {
        return { key: colKey, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key: colKey, direction: 'asc' };
    });
  };

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((row) => {
      if (q) {
        const keys = searchKeys.length ? searchKeys : Object.keys(row);
        const matchesQuery = keys.some((k) =>
          String(row?.[k] ?? '')
            .toLowerCase()
            .includes(q)
        );
        if (!matchesQuery) return false;
      }
      for (const f of filters) {
        const selected = activeFilters[f.key];
        if (selected && selected !== 'ALL') {
          if (String(row?.[f.key] ?? '') !== selected) return false;
        }
      }
      return true;
    });
  }, [data, query, searchKeys, filters, activeFilters]);

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    const col = columns.find((c) => c.key === sortConfig.key);
    return [...filteredData].sort((a, b) => {
      const aVal = col?.sortValue ? col.sortValue(a) : a?.[sortConfig.key];
      const bVal = col?.sortValue ? col.sortValue(b) : b?.[sortConfig.key];

      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;

      const aNum = Number(aVal);
      const bNum = Number(bVal);
      let cmp = 0;
      if (!Number.isNaN(aNum) && !Number.isNaN(bNum) && aVal !== '' && bVal !== '') {
        cmp = aNum - bNum;
      } else {
        cmp = String(aVal).localeCompare(String(bVal));
      }
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
  }, [filteredData, sortConfig, columns]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / initialPageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * initialPageSize;
    return sortedData.slice(start, start + initialPageSize);
  }, [sortedData, safePage, initialPageSize]);

  return (
    <div className="surface-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-zinc-200/80 px-5 py-4 dark:border-zinc-800/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="input-field pl-9 py-2"
            />
          </div>

          {filters.map((filter, idx) =>
            idx === 0 ? (
              <ChipScroller
                key={filter.key}
                layoutId={`chip-${filter.key}`}
                chips={[
                  { value: 'ALL', label: `All ${filter.label}` },
                  ...filter.options.map((opt) => ({ value: opt, label: opt }))
                ]}
                activeValue={activeFilters[filter.key] || 'ALL'}
                onChange={(val) => handleFilterChange(filter.key, val)}
              />
            ) : (
              <select
                key={filter.key}
                value={activeFilters[filter.key] || 'ALL'}
                onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                className="input-field w-auto py-2 pr-8 text-xs font-medium"
              >
                <option value="ALL">All {filter.label}</option>
                {filter.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )
          )}
        </div>

        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>

      {/* Content */}
      {loading ? (
        <TableSkeleton rows={6} cols={Math.min(columns.length, 6)} />
      ) : paginatedRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200/80 bg-zinc-50/70 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800/80 dark:bg-zinc-900/50 dark:text-zinc-400">
                {columns.map((col) => {
                  const sortable = col.sortable !== false && col.key;
                  const isSorted = sortConfig.key === col.key;
                  return (
                    <th
                      key={col.key || col.label}
                      className={`whitespace-nowrap px-5 py-3.5 ${col.headerClassName || ''}`}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100"
                        >
                          <span>{col.label}</span>
                          {isSorted ? (
                            sortConfig.direction === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5 text-indigo-500" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-indigo-500" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
              {paginatedRows.map((row, idx) => (
                <tr
                  key={row.id ?? row.client_id ?? row.requirement_id ?? row.deal_id ?? row.milestone_id ?? row.invoice_id ?? row.developer_id ?? row.vendor_id ?? row.assignment_id ?? row.task_id ?? row.attendance_id ?? row.salary_id ?? row.skill_id ?? row.account_id ?? row.log_id ?? row.feedback_id ?? idx}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors hover:bg-zinc-50/90 dark:hover:bg-zinc-800/40 ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key || col.label}
                      className={`px-5 py-3.5 text-zinc-700 dark:text-zinc-300 ${
                        col.cellClassName || ''
                      }`}
                    >
                      {col.render ? col.render(row) : row?.[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!loading && sortedData.length > 0 && (
        <div className="flex items-center justify-between border-t border-zinc-200/80 px-5 py-3 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
          <span>
            Showing{' '}
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              {(safePage - 1) * initialPageSize + 1}
            </strong>
            –
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              {Math.min(safePage * initialPageSize, sortedData.length)}
            </strong>{' '}
            of{' '}
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              {sortedData.length}
            </strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 font-medium tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
