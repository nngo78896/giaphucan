/**
 * @file frontend/admin_page/pages/categories/CategoriesPage.tsx
 * @description Quản lý Danh mục sản phẩm đa cấp, sắp xếp, thuộc tính lọc và SEO.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, FolderTree, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog, ErrorBanner, LoadingState } from '../../components/common/AdminUi';
import { AdminThumbnail, ImageInputField } from '../../components/common/AdminImageField';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import { AdminCategory } from '../../types/admin';
import { toSlug } from '../../utils/formatters';

export const CategoriesPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Partial<AdminCategory> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<{ items: AdminCategory[] }>('/categories');
      setCategories(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh mục.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const orderedCategories = useMemo(() => {
    const roots = categories
      .filter((c) => c.parentId === null)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const result: AdminCategory[] = [];
    for (const root of roots) {
      result.push(root);
      const children = categories
        .filter((c) => c.parentId === root.id)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      result.push(...children);
    }
    const orphans = categories.filter(
      (c) => c.parentId !== null && !roots.some((r) => r.id === c.parentId)
    );
    return [...result, ...orphans];
  }, [categories]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) return;
    try {
      const payload = {
        ...editing,
        slug: editing.slug?.trim() || toSlug(editing.name),
      };
      if (editing.id) {
        const res = await adminFetch<{ item: AdminCategory }>(`/categories/${editing.id}`, {
          method: 'PUT',
          body: payload,
        });
        setCategories((prev) => prev.map((c) => (c.id === res.item.id ? res.item : c)));
        onToast('success', `Đã cập nhật danh mục "${res.item.name}".`);
      } else {
        const res = await adminFetch<{ item: AdminCategory }>('/categories', {
          method: 'POST',
          body: payload,
        });
        setCategories((prev) => [...prev, res.item]);
        onToast('success', `Đã thêm danh mục "${res.item.name}".`);
      }
      setEditing(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu danh mục.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/categories/${deleteTarget.id}`, { method: 'DELETE' });
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      onToast('success', `Đã xóa danh mục "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa danh mục.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Quản lý danh mục nhiều cấp</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Quản lý danh mục chính, danh mục con, thứ tự hiển thị, bộ lọc thuộc tính và SEO.
          </p>
        </div>
        {can('categories', 'create') && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: '',
                slug: '',
                parentId: null,
                sortOrder: categories.length + 1,
                imageUrl: '',
                description: '',
                attributeFilters: ['Thương hiệu', 'Khoảng giá'],
                isVisible: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm danh mục</span>
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {loading ? (
        <LoadingState />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-xs">
              <thead className="bg-[#FAFAFA] font-semibold uppercase text-[#52525B]">
                <tr>
                  <th className="px-4 py-3">Hình ảnh</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Bộ lọc thuộc tính</th>
                  <th className="px-4 py-3 text-center">Thứ tự</th>
                  <th className="px-4 py-3 text-center">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {orderedCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <AdminThumbnail src={cat.imageUrl} alt={cat.name} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center gap-2 ${cat.level > 1 ? 'pl-6' : ''}`}>
                        <FolderTree
                          className={`h-4 w-4 shrink-0 ${
                            cat.level === 1 ? 'text-[#DC2626]' : 'text-[#71717A]'
                          }`}
                        />
                        <div>
                          <div className={cat.level === 1 ? 'font-semibold text-[#0A0A0A]' : 'font-medium text-[#52525B]'}>
                            {cat.name}
                          </div>
                          <div className="max-w-md truncate text-[11px] text-[#71717A]">
                            {cat.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#52525B]">/{cat.slug}</td>
                    <td className="px-4 py-3 text-[#52525B]">
                      {cat.attributeFilters.join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">{cat.sortOrder}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-medium ${
                          cat.isVisible
                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                            : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]'
                        }`}
                      >
                        {cat.isVisible ? 'Hiển thị' : 'Đang ẩn'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        {can('categories', 'edit') && (
                          <button
                            type="button"
                            onClick={() => setEditing(cat)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {can('categories', 'delete') && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cat)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <h2 className="text-base font-bold text-[#0A0A0A]">
                {editing.id ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>

            <label className="block">
              <span className="mb-1 block font-medium">Tên danh mục *</span>
              <input
                required
                value={editing.name ?? ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block font-medium">Danh mục cha</span>
                <select
                  value={editing.parentId ?? ''}
                  onChange={(e) =>
                    setEditing({ ...editing, parentId: e.target.value || null })
                  }
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-2"
                >
                  <option value="">Cấp 1 (Danh mục chính)</option>
                  {categories
                    .filter((c) => c.level === 1 && c.id !== editing.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block font-medium">Thứ tự sắp xếp</span>
                <input
                  type="number"
                  value={editing.sortOrder ?? 1}
                  onChange={(e) =>
                    setEditing({ ...editing, sortOrder: Number(e.target.value) })
                  }
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block font-medium">Slug đường dẫn</span>
              <input
                value={editing.slug ?? ''}
                placeholder="Tự động tạo từ tên nếu để trống"
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
              />
            </label>

            <ImageInputField
              label="Ảnh đại diện danh mục"
              value={editing.imageUrl ?? ''}
              onChange={(url) => setEditing({ ...editing, imageUrl: url })}
              onErrorToast={(msg) => onToast('error', msg)}
            />

            <label className="block">
              <span className="mb-1 block font-medium">Mô tả & SEO Description</span>
              <textarea
                rows={2}
                value={editing.description ?? ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-lg border border-[#D4D4D8] p-2.5"
              />
            </label>

            <label className="flex items-center gap-2 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isVisible ?? true}
                onChange={(e) => setEditing({ ...editing, isVisible: e.target.checked })}
                className="h-4 w-4 accent-[#DC2626]"
              />
              <span>Hiển thị trên website</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[#D4D4D8] px-4 py-2 font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                Lưu danh mục
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa danh mục"
        description={`Xóa danh mục "${deleteTarget?.name}"? Các sản phẩm thuộc danh mục này vẫn được giữ nguyên trong kho.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
