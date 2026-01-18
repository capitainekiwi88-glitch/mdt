import React, { useState, useMemo } from "react";
import { Pagination } from "../ui/Pagination";
import { SearchBar } from "../ui/SearchBar";
import { Badge } from "../ui/Badge";
import { SkeletonTable } from "../ui/Skeleton";
import { EmptyState } from "../ui/EmptyState";
import { formatDate } from "../../utils/dateUtils";

export interface Column<T> {
  key: keyof T | string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
  width?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  searchable?: boolean;
  searchFields?: (keyof T)[];
  pagination?: boolean;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  className?: string;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  loading = false,
  searchable = true,
  searchFields,
  pagination = true,
  pageSize = 10,
  onRowClick,
  emptyMessage = "Aucune donnée disponible",
  className = "",
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<keyof T | string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // Filter data
  const filteredData = useMemo(() => {
    if (!searchQuery) return data;

    const fields = searchFields || (columns.map((col) => col.key) as (keyof T)[]);
    return data.filter((row) =>
      fields.some((field) => {
        const value = row[field];
        return value?.toString().toLowerCase().includes(searchQuery.toLowerCase());
      })
    );
  }, [data, searchQuery, searchFields, columns]);

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortColumn) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aVal = a[sortColumn as keyof T];
      const bVal = b[sortColumn as keyof T];

      if (aVal === bVal) return 0;
      const comparison = aVal < bVal ? -1 : 1;
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [filteredData, sortColumn, sortDirection]);

  // Paginate data
  const paginatedData = useMemo(() => {
    if (!pagination) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize, pagination]);

  const totalPages = Math.ceil(sortedData.length / pageSize);

  const handleSort = (column: Column<T>) => {
    if (!column.sortable) return;

    if (sortColumn === column.key) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column.key);
      setSortDirection("asc");
    }
  };

  if (loading) {
    return <SkeletonTable rows={5} cols={columns.length} />;
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search */}
      {searchable && (
        <div className="max-w-md">
          <SearchBar
            placeholder="Rechercher dans le tableau..."
            onSearch={setSearchQuery}
            debounceMs={300}
          />
        </div>
      )}

      {/* Table */}
      {paginatedData.length > 0 ? (
        <>
          <div className="overflow-x-auto border border-neutral-700 rounded-lg">
            <table className="w-full">
              <thead className="bg-neutral-800 border-b border-neutral-700">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={String(column.key)}
                      className={`
                        px-4 py-3 text-left text-xs font-bold text-neutral-300 uppercase tracking-wider
                        ${column.sortable ? "cursor-pointer hover:bg-neutral-700/50" : ""}
                        ${column.width ? `w-[${column.width}]` : ""}
                      `}
                      onClick={() => handleSort(column)}
                    >
                      <div className="flex items-center gap-2">
                        <span>{column.label}</span>
                        {column.sortable && sortColumn === column.key && (
                          <svg
                            className={`w-4 h-4 ${sortDirection === "asc" ? "" : "rotate-180"}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                          </svg>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-neutral-900 divide-y divide-neutral-700">
                {paginatedData.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    onClick={() => onRowClick?.(row)}
                    className={`
                      transition-colors
                      ${onRowClick ? "cursor-pointer hover:bg-neutral-800/50" : ""}
                    `}
                  >
                    {columns.map((column) => (
                      <td key={String(column.key)} className="px-4 py-3 text-sm text-neutral-300">
                        {column.render
                          ? column.render(row[column.key as keyof T], row)
                          : String(row[column.key as keyof T] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && totalPages > 1 && (
            <div className="flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon="📊"
          title={emptyMessage}
          description={searchQuery ? "Aucun résultat pour votre recherche" : undefined}
        />
      )}
    </div>
  );
}
