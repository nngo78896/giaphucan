/**
 * @file frontend/admin_page/components/tables/DataTable.tsx
 * @description Bảng dữ liệu chuẩn công nghiệp: chọn hàng loạt, sắp xếp, phân trang, responsive.
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from '../common/AdminUi';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: DataTableColumn<T>[];
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: () => void;
  emptyTitle?: string;
  emptySubtitle?: string;
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  page,
  pageSize,
  totalItems,
  onPageChange,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  emptyTitle = 'Không có dữ liệu phù hợp',
  emptySubtitle = 'Thử điều chỉnh từ khóa tìm kiếm hoặc bộ lọc hiện tại.',
}: DataTableProps<T>) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const selectable = Boolean(selectedIds && onToggleSelect && onToggleSelectAll);
  const allOnPageSelected =
    selectable && rows.length > 0 && rows.every((r) => selectedIds!.includes(r.id));

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} subtitle={emptySubtitle} />;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-sm">
          <thead className="bg-[#FAFAFA] text-xs font-semibold uppercase tracking-wide text-[#52525B]">
            <tr>
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả dòng trên trang"
                    checked={allOnPageSelected}
                    onChange={onToggleSelectAll}
                    className="h-4 w-4 rounded border-[#D4D4D8] accent-[#DC2626] cursor-pointer"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 whitespace-nowrap ${
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5] bg-white">
            {rows.map((row) => {
              const isSelected = selectable && selectedIds!.includes(row.id);
              return (
                <tr
                  key={row.id}
                  className={`transition-colors hover:bg-[#FAFAFA] ${
                    isSelected ? 'bg-[#FEF2F2]/50' : ''
                  }`}
                >
                  {selectable && (
                    <td className="px-4 py-3 align-middle">
                      <input
                        type="checkbox"
                        aria-label={`Chọn dòng ${row.id}`}
                        checked={isSelected}
                        onChange={() => onToggleSelect!(row.id)}
                        className="h-4 w-4 rounded border-[#D4D4D8] accent-[#DC2626] cursor-pointer"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 align-middle ${
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Thanh phân trang */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 text-xs text-[#52525B]">
        <span className="tabular-nums">
          Hiển thị {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalItems)} trên{' '}
          <strong className="text-[#0A0A0A]">{totalItems}</strong> bản ghi
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Trang trước"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4D4D8] bg-white text-[#0A0A0A] hover:bg-[#F4F4F5] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 font-medium text-[#0A0A0A] tabular-nums">
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Trang sau"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4D4D8] bg-white text-[#0A0A0A] hover:bg-[#F4F4F5] disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
