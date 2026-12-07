import React, { useMemo, useState } from 'react';

export default function AdminDataTable({
  columns = [],
  rows = [],
  searchFields = [],
  emptyText = 'No data available in table',
}) {
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, dir: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);

const getNestedValue = (obj, path) =>
  String(path)
    .split('.')
    .reduce((acc, part) => (acc !== undefined && acc !== null ? acc[part] : undefined), obj);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      searchFields.some((field) => {
        const val = getNestedValue(row, field);
        return val !== undefined && val !== null && String(val).toLowerCase().includes(q);
      })
    );
  }, [rows, searchFields, searchQuery]);

  const sortedRows = useMemo(() => {
    if (!sortConfig.key) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const valA = getNestedValue(a, sortConfig.key);
      const valB = getNestedValue(b, sortConfig.key);
      const numA = Number(valA);
      const numB = Number(valB);
      let cmp = 0;
      if (!Number.isNaN(numA) && !Number.isNaN(numB) && valA !== '' && valB !== '') {
        cmp = numA - numB;
      } else {
        cmp = String(valA ?? '').localeCompare(String(valB ?? ''), undefined, {
          sensitivity: 'base',
        });
      }
      return sortConfig.dir === 'asc' ? cmp : -cmp;
    });
  }, [filteredRows, sortConfig]);

  const totalEntries = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = totalEntries === 0 ? 0 : (safePage - 1) * pageSize;
  const endIndex = Math.min(totalEntries, startIndex + pageSize);
  const pageRows = sortedRows.slice(startIndex, endIndex);

  const handleSort = (col) => {
    if (!col.sortable) return;
    setSortConfig((prev) => {
      if (prev.key === col.key) {
        return { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
      }
      return { key: col.key, dir: 'asc' };
    });
  };

  return (
    <div className="admin-datatable">
      <div className="admin-datatable-toolbar">
        <label className="admin-entries-label">
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>entries per page</span>
        </label>

        <label className="admin-search-label">
          <span>Search:</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Search table"
          />
        </label>
      </div>

      <div className="admin-table-scroll">
        <table className="admin-crud-table">
          <thead>
            <tr>
              {columns.map((col) => {
                const isSorted = sortConfig.key === col.key;
                return (
                  <th
                    key={col.key}
                    className={col.sortable ? 'is-sortable' : ''}
                    onClick={() => handleSort(col)}
                  >
                    <div className="admin-th-inner">
                      <span>{col.label}</span>
                      {col.sortable && (
                        <span className="admin-sort-arrows" aria-hidden="true">
                          {isSorted ? (sortConfig.dir === 'asc' ? '▲' : '▼') : '▲▼'}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="admin-table-empty">
                  {emptyText}
                </td>
              </tr>
            ) : (
              pageRows.map((row, idx) => (
                <tr key={row.id || row.category_id || row.product_id || idx}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row) : row?.[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="admin-datatable-footer">
        <span className="admin-entries-info">
          Showing {totalEntries === 0 ? 0 : startIndex + 1} to {endIndex} of {totalEntries} entries
        </span>
        <div className="admin-pagination">
          <button
            type="button"
            disabled={safePage <= 1}
            aria-label="First page"
            onClick={() => setCurrentPage(1)}
          >
            &laquo;
          </button>
          <button
            type="button"
            disabled={safePage <= 1}
            aria-label="Previous page"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            &lsaquo;
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            aria-label="Next page"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            &rsaquo;
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            aria-label="Last page"
            onClick={() => setCurrentPage(totalPages)}
          >
            &raquo;
          </button>
        </div>
      </div>
    </div>
  );
}
