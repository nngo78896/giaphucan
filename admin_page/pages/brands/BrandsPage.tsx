/**
 * @file frontend/admin_page/pages/brands/BrandsPage.tsx
 * @description Quản lý Thương hiệu, Nhà sản xuất, Xuất xứ, Bộ sưu tập và SEO.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Star, Trash2, X } from 'lucide-react';
import { ConfirmDialog, ErrorBanner, LoadingState } from '../../components/common/AdminUi';
import { AdminThumbnail, ImageInputField } from '../../components/common/AdminImageField';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import { AdminBrand } from '../../types/admin';
import { toSlug } from '../../utils/formatters';

export const BrandsPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Partial<AdminBrand> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBrand | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<{ items: AdminBrand[] }>('/brands');
      setBrands(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách thương hiệu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) return;
    try {
      const payload = {
        ...editing,
        slug: editing.slug?.trim() || toSlug(editing.name),
      };
      if (editing.id) {
        const res = await adminFetch<{ item: AdminBrand }>(`/brands/${editing.id}`, {
          method: 'PUT',
          body: payload,
        });
        setBrands((prev) => prev.map((b) => (b.id === res.item.id ? res.item : b)));
        onToast('success', `Đã cập nhật thương hiệu ${res.item.name}.`);
      } else {
        const res = await adminFetch<{ item: AdminBrand }>('/brands', {
          method: 'POST',
          body: payload,
        });
        setBrands((prev) => [...prev, res.item]);
        onToast('success', `Đã thêm thương hiệu ${res.item.name}.`);
      }
      setEditing(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu thương hiệu.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/brands/${deleteTarget.id}`, { method: 'DELETE' });
      setBrands((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      onToast('success', `Đã xóa thương hiệu ${deleteTarget.name}.`);
      setDeleteTarget(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa thương hiệu.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Thương hiệu & Nhà sản xuất</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Quản lý hãng phân phối chính hãng, xuất xứ, bộ sưu tập và nhóm sản phẩm đại diện.
          </p>
        </div>
        {can('brands', 'create') && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: '',
                slug: '',
                manufacturer: '',
                origin: '',
                collections: ['Dòng công trình'],
                productGroups: [],
                description: '',
                logoUrl: '',
                isFeatured: false,
                sortOrder: brands.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm thương hiệu</span>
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
                  <th className="px-4 py-3">Logo</th>
                  <th className="px-4 py-3">Thương hiệu & Nhà sản xuất</th>
                  <th className="px-4 py-3">Xuất xứ</th>
                  <th className="px-4 py-3">Bộ sưu tập</th>
                  <th className="px-4 py-3 text-center">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {brands.map((brand) => (
                  <tr key={brand.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <AdminThumbnail
                        src={brand.logoUrl}
                        alt={brand.name}
                        size="md"
                        fit="contain"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#0A0A0A]">{brand.name}</span>
                        <span className="text-[11px] font-medium text-[#71717A]">
                          #{brand.sortOrder}
                        </span>
                      </div>
                      <div className="text-[#52525B]">{brand.manufacturer}</div>
                      <div className="max-w-md truncate text-[11px] text-[#71717A]">
                        /{brand.slug} · {brand.description}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#52525B]">{brand.origin}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {brand.collections.map((c) => (
                          <span
                            key={c}
                            className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 text-[11px] text-[#52525B]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {brand.isFeatured ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                          <Star className="h-3 w-3 fill-[#DC2626]" />
                          Nổi bật
                        </span>
                      ) : (
                        <span className="text-[#71717A]">Tiêu chuẩn</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {can('brands', 'edit') && (
                          <button
                            type="button"
                            onClick={() => setEditing(brand)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                            title="Chỉnh sửa thương hiệu"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {can('brands', 'delete') && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(brand)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            title="Xóa thương hiệu"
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
                {editing.id ? 'Chỉnh sửa thương hiệu' : 'Thêm thương hiệu mới'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block col-span-2">
                <span className="mb-1 block font-medium">Tên thương hiệu *</span>
                <input
                  required
                  value={editing.name ?? ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-medium">Nhà sản xuất</span>
                <input
                  value={editing.manufacturer ?? ''}
                  onChange={(e) => setEditing({ ...editing, manufacturer: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-medium">Xuất xứ</span>
                <input
                  value={editing.origin ?? ''}
                  onChange={(e) => setEditing({ ...editing, origin: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>
            </div>

            <ImageInputField
              label="Logo thương hiệu"
              fit="contain"
              value={editing.logoUrl ?? ''}
              onChange={(url) => setEditing({ ...editing, logoUrl: url })}
              onErrorToast={(msg) => onToast('error', msg)}
            />

            <label className="block">
              <span className="mb-1 block font-medium">Bộ sưu tập (phân cách bởi dấu phẩy)</span>
              <input
                value={(editing.collections ?? []).join(', ')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    collections: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
              />
            </label>

            <label className="block">
              <span className="mb-1 block font-medium">Mô tả & SEO</span>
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
                checked={editing.isFeatured ?? false}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                className="h-4 w-4 accent-[#DC2626]"
              />
              <span>Hiển thị ở dải thương hiệu nổi bật trang chủ</span>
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
                Lưu thương hiệu
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa thương hiệu"
        description={`Bạn chắc chắn muốn xóa thương hiệu "${deleteTarget?.name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
