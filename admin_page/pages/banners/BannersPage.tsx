/**
 * @file frontend/admin_page/pages/banners/BannersPage.tsx
 * @description Quản lý Banner & Slider hiển thị trên storefront GPA Tools (Hero, Sub-banner, Danh mục, Popup),
 * hỗ trợ hình ảnh URL hoặc tải ảnh từ máy, hẹn lịch chạy và xem trước.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Image as ImageIcon, Layers, Plus, Search, ShieldCheck, Trash2, X } from 'lucide-react';
import { AdminThumbnail, ImageInputField } from '../../components/common/AdminImageField';
import { ConfirmDialog, EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/common/AdminUi';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import { AdminBannerItem, BannerPosition } from '../../types/admin';
import { formatDateTimeVN, isSafeMediaOrLinkUrl, normalizeTextVN } from '../../utils/formatters';

const POSITION_META: Record<BannerPosition, { label: string; badgeClass: string }> = {
  hero: {
    label: 'Banner Hero chính',
    badgeClass: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
  },
  sub_banner: {
    label: 'Banner phụ / Khuyến mãi',
    badgeClass: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  },
  category_banner: {
    label: 'Banner danh mục',
    badgeClass: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  popup: {
    label: 'Popup nổi',
    badgeClass: 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]',
  },
};

export const BannersPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [banners, setBanners] = useState<AdminBannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [positionFilter, setPositionFilter] = useState<'all' | BannerPosition>('all');

  const [editing, setEditing] = useState<Partial<AdminBannerItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewItem, setPreviewItem] = useState<AdminBannerItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBannerItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<{ items: AdminBannerItem[] }>('/banners');
      setBanners(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách banner.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = normalizeTextVN(search);
    return banners.filter((b) => {
      if (positionFilter !== 'all' && b.position !== positionFilter) return false;
      if (!q) return true;
      const hay = normalizeTextVN(`${b.title} ${b.eyebrow} ${b.subtitle} ${b.linkUrl} ${b.targetCategoryId ?? ''}`);
      return hay.includes(q);
    });
  }, [banners, search, positionFilter]);

  const stats = useMemo(() => {
    const visibleCount = banners.filter((b) => b.isVisible).length;
    const heroCount = banners.filter((b) => b.position === 'hero').length;
    const hiddenCount = banners.length - visibleCount;
    return { total: banners.length, visibleCount, heroCount, hiddenCount };
  }, [banners]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    setSaving(true);
    try {
      if (editing.id) {
        const res = await adminFetch<{ item: AdminBannerItem }>(`/banners/${editing.id}`, {
          method: 'PUT',
          body: editing,
        });
        setBanners((prev) =>
          prev
            .map((b) => (b.id === res.item.id ? res.item : b))
            .sort((a, b) => a.sortOrder - b.sortOrder)
        );
        onToast('success', `Đã cập nhật banner "${res.item.title}".`);
      } else {
        const res = await adminFetch<{ item: AdminBannerItem }>('/banners', {
          method: 'POST',
          body: editing,
        });
        setBanners((prev) => [...prev, res.item].sort((a, b) => a.sortOrder - b.sortOrder));
        onToast('success', `Đã thêm banner "${res.item.title}".`);
      }
      setEditing(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu banner.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (banner: AdminBannerItem) => {
    try {
      const res = await adminFetch<{ item: AdminBannerItem }>(`/banners/${banner.id}`, {
        method: 'PUT',
        body: { isVisible: !banner.isVisible },
      });
      setBanners((prev) => prev.map((b) => (b.id === res.item.id ? res.item : b)));
      onToast(
        'success',
        `${res.item.isVisible ? 'Đã bật hiển thị' : 'Đã ẩn'} banner "${res.item.title}".`
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể đổi trạng thái banner.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/banners/${deleteTarget.id}`, { method: 'DELETE' });
      setBanners((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      onToast('success', `Đã xóa banner "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa banner.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Quản lý Banner & Slider</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Điều phối banner Hero trang chủ, banner khuyến mãi, banner danh mục và popup nổi.
          </p>
        </div>
        {can('banners', 'create') && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                title: '',
                eyebrow: 'Ưu đãi GPA',
                subtitle: '',
                imageUrl: '',
                linkUrl: '/',
                actionLabel: 'Khám phá ngay',
                position: 'hero',
                targetCategoryId: '',
                sortOrder: banners.length + 1,
                isVisible: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm banner mới</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Tổng số Banner"
          value={String(stats.total)}
          icon={<ImageIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Đang hiển thị"
          value={String(stats.visibleCount)}
          tone="green"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <StatCard
          label="Banner Hero chính"
          value={String(stats.heroCount)}
          tone="red"
          icon={<Layers className="h-4 w-4" />}
        />
        <StatCard
          label="Đang ẩn / Nháp"
          value={String(stats.hiddenCount)}
          tone="amber"
          icon={<EyeOff className="h-4 w-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-white p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Tất cả vị trí' },
              { id: 'hero', label: 'Hero chính' },
              { id: 'sub_banner', label: 'Banner phụ' },
              { id: 'category_banner', label: 'Danh mục' },
              { id: 'popup', label: 'Popup' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPositionFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                positionFilter === tab.id
                  ? 'bg-[#0A0A0A] text-white'
                  : 'bg-[#F4F4F5] text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tiêu đề, nhãn, đường dẫn..."
            className="h-9 w-full rounded-lg border border-[#D4D4D8] bg-white pr-3 pl-9 text-xs text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {loading ? (
        <LoadingState label="Đang tải danh sách banner..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Chưa có banner phù hợp"
          subtitle="Thử đổi bộ lọc vị trí hoặc bấm 'Thêm banner mới' để tạo banner hiển thị."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-xs">
              <thead className="bg-[#FAFAFA] font-semibold uppercase text-[#52525B]">
                <tr>
                  <th className="px-4 py-3">Hình ảnh</th>
                  <th className="px-4 py-3">Tiêu đề & Nhãn</th>
                  <th className="px-4 py-3">Vị trí & Thứ tự</th>
                  <th className="px-4 py-3">Lịch chạy & Cập nhật</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {filtered.map((banner) => {
                  const posMeta = POSITION_META[banner.position] ?? POSITION_META.hero;
                  return (
                    <tr key={banner.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-3">
                        <AdminThumbnail src={banner.imageUrl} alt={banner.title} size="banner" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#DC2626]">
                          {banner.eyebrow || 'GPA Tools'}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-[#0A0A0A]">
                          {banner.title}
                        </div>
                        <p className="mt-0.5 max-w-md truncate text-[#52525B]">
                          {banner.subtitle || banner.linkUrl}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${posMeta.badgeClass}`}
                        >
                          {posMeta.label}
                        </span>
                        <div className="mt-1 text-[11px] text-[#71717A]">
                          Thứ tự: <span className="font-semibold text-[#0A0A0A]">#{banner.sortOrder}</span>
                          {banner.targetCategoryId ? ` · ${banner.targetCategoryId}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#71717A]">
                        {banner.startAt || banner.endAt ? (
                          <div className="mb-1 text-[#0A0A0A]">
                            {banner.startAt ? formatDateTimeVN(banner.startAt) : 'Ngay'} →{' '}
                            {banner.endAt ? formatDateTimeVN(banner.endAt) : 'Không giới hạn'}
                          </div>
                        ) : (
                          <div className="mb-1">Hiển thị liên tục</div>
                        )}
                        <div>
                          {banner.updatedBy} · {formatDateTimeVN(banner.updatedAt)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            banner.isVisible
                              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                              : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]'
                          }`}
                        >
                          {banner.isVisible ? 'Đang hiển thị' : 'Đang ẩn'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(banner)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 font-medium hover:border-[#0A0A0A] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Xem trước</span>
                          </button>
                          {can('banners', 'edit') && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleVisible(banner)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:bg-[#F4F4F5] cursor-pointer"
                                title={banner.isVisible ? 'Ẩn banner' : 'Hiển thị banner'}
                              >
                                {banner.isVisible ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditing(banner)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                                title="Chỉnh sửa banner"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          {can('banners', 'delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(banner)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              title="Xóa banner"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal thêm / sửa banner */}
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
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <h2 className="text-base font-bold text-[#0A0A0A]">
                {editing.id ? 'Chỉnh sửa Banner' : 'Thêm Banner mới'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>

            <ImageInputField
              label="Hình ảnh Banner *"
              value={editing.imageUrl ?? ''}
              onChange={(url) => setEditing({ ...editing, imageUrl: url })}
              onErrorToast={(msg) => onToast('error', msg)}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">Tiêu đề Banner *</span>
                <input
                  required
                  value={editing.title ?? ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="Ví dụ: Bộ Máy Khoan Pin Không Chổi Than 20V"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Nhãn nổi bật (Eyebrow)</span>
                <input
                  value={editing.eyebrow ?? ''}
                  onChange={(e) => setEditing({ ...editing, eyebrow: e.target.value })}
                  placeholder="Ưu đãi GPA / Mới nhất"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Vị trí hiển thị</span>
                <select
                  value={editing.position ?? 'hero'}
                  onChange={(e) =>
                    setEditing({ ...editing, position: e.target.value as BannerPosition })
                  }
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-2.5"
                >
                  {(Object.keys(POSITION_META) as BannerPosition[]).map((k) => (
                    <option key={k} value={k}>
                      {POSITION_META[k].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">Mô tả phụ (Subtitle)</span>
                <textarea
                  rows={2}
                  value={editing.subtitle ?? ''}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  placeholder="Mô tả ngắn hiển thị bên dưới tiêu đề banner..."
                  className="w-full rounded-lg border border-[#D4D4D8] p-2.5"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Nhãn nút hành động (CTA)</span>
                <input
                  value={editing.actionLabel ?? ''}
                  onChange={(e) => setEditing({ ...editing, actionLabel: e.target.value })}
                  placeholder="Khám phá ngay"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Đường dẫn đích (Link URL)</span>
                <input
                  value={editing.linkUrl ?? ''}
                  onChange={(e) => setEditing({ ...editing, linkUrl: e.target.value })}
                  placeholder="/dung-cu-dung-pin hoặc https://..."
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Mã danh mục mục tiêu (tùy chọn)</span>
                <input
                  value={editing.targetCategoryId ?? ''}
                  onChange={(e) => setEditing({ ...editing, targetCategoryId: e.target.value })}
                  placeholder="dung-cu-dung-pin"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Thứ tự sắp xếp</span>
                <input
                  type="number"
                  min={1}
                  value={editing.sortOrder ?? 1}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Hiển thị từ ngày</span>
                <input
                  type="datetime-local"
                  value={editing.startAt?.slice(0, 16) ?? ''}
                  onChange={(e) => setEditing({ ...editing, startAt: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Đến ngày</span>
                <input
                  type="datetime-local"
                  value={editing.endAt?.slice(0, 16) ?? ''}
                  onChange={(e) => setEditing({ ...editing, endAt: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="flex items-center gap-2 sm:col-span-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isVisible ?? true}
                  onChange={(e) => setEditing({ ...editing, isVisible: e.target.checked })}
                  className="h-4 w-4 accent-[#DC2626]"
                />
                <span className="font-medium text-[#0A0A0A]">Hiển thị banner trên website</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#F4F4F5] pt-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[#D4D4D8] px-4 py-2 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Đang lưu...' : 'Lưu banner'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal xem trước banner */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <span className="text-xs font-semibold uppercase text-[#DC2626]">
                Xem trước: {POSITION_META[previewItem.position]?.label}
              </span>
              <button type="button" onClick={() => setPreviewItem(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#0A0A0A] text-white">
              {previewItem.imageUrl && isSafeMediaOrLinkUrl(previewItem.imageUrl) && (
                <div className="relative h-56 w-full bg-[#18181B]">
                  <img
                    src={previewItem.imageUrl}
                    alt={previewItem.title}
                    className="h-full w-full object-cover opacity-80"
                  />
                </div>
              )}
              <div className="p-5 space-y-2">
                {previewItem.eyebrow && (
                  <span className="inline-block rounded bg-[#DC2626] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    {previewItem.eyebrow}
                  </span>
                )}
                <h3 className="text-lg font-bold">{previewItem.title}</h3>
                {previewItem.subtitle && (
                  <p className="text-xs leading-relaxed text-[#D4D4D8]">{previewItem.subtitle}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="inline-block rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0A0A0A]">
                    {previewItem.actionLabel || 'Khám phá ngay'}
                  </span>
                  <span className="text-[11px] text-[#A1A1AA]">Đích: {previewItem.linkUrl}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa banner"
        description={`Bạn chắc chắn muốn xóa banner "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
