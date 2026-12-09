/**
 * @file frontend/admin_page/pages/content/ContentManagementPage.tsx
 * @description Quản lý nội dung website (Logo, Header, Footer, Menu, Banner, Slider, Popup, Trang tĩnh),
 * có sắp xếp, hẹn giờ hiển thị, xem trước và chặn chèn script/code tùy ý.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import { ConfirmDialog, ErrorBanner, LoadingState } from '../../components/common/AdminUi';
import { AdminThumbnail, ImageInputField } from '../../components/common/AdminImageField';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import { ContentBlockType, WebsiteContentBlock } from '../../types/admin';
import { formatDateTimeVN, isSafeMediaOrLinkUrl } from '../../utils/formatters';

const BLOCK_TYPE_LABELS: Record<ContentBlockType, string> = {
  logo: 'Logo thương hiệu',
  header: 'Header / Thanh thông báo',
  footer: 'Footer chân trang',
  menu: 'Menu điều hướng',
  category_menu: 'Menu danh mục',
  hero_banner: 'Banner trang chủ',
  slider: 'Slider trình chiếu',
  popup: 'Popup khuyến mãi',
  featured_products: 'Khối Sản phẩm nổi bật',
  new_products: 'Khối Sản phẩm mới',
  bestseller_products: 'Khối Sản phẩm bán chạy',
  promo_products: 'Khối Sản phẩm khuyến mãi',
  page_about: 'Trang Giới thiệu',
  page_contact: 'Trang Liên hệ',
  page_policy: 'Trang Chính sách chung',
  page_buying_guide: 'Hướng dẫn mua hàng',
  page_warranty: 'Chính sách Bảo hành',
  page_shipping: 'Chính sách Vận chuyển',
  page_payment: 'Hướng dẫn Thanh toán',
};

export const ContentManagementPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [blocks, setBlocks] = useState<WebsiteContentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Partial<WebsiteContentBlock> | null>(null);
  const [previewItem, setPreviewItem] = useState<WebsiteContentBlock | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WebsiteContentBlock | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<{ items: WebsiteContentBlock[] }>('/content');
      setBlocks(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải cấu hình nội dung.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim() || !editing.type) return;
    try {
      if (editing.id) {
        const res = await adminFetch<{ item: WebsiteContentBlock }>(`/content/${editing.id}`, {
          method: 'PUT',
          body: editing,
        });
        setBlocks((prev) => prev.map((b) => (b.id === res.item.id ? res.item : b)));
        onToast('success', `Đã cập nhật khối nội dung "${res.item.title}".`);
      } else {
        const res = await adminFetch<{ item: WebsiteContentBlock }>('/content', {
          method: 'POST',
          body: editing,
        });
        setBlocks((prev) => [...prev, res.item]);
        onToast('success', `Đã thêm khối nội dung "${res.item.title}".`);
      }
      setEditing(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu nội dung.');
    }
  };

  const handleToggleVisible = async (block: WebsiteContentBlock) => {
    try {
      const res = await adminFetch<{ item: WebsiteContentBlock }>(`/content/${block.id}`, {
        method: 'PUT',
        body: { isVisible: !block.isVisible },
      });
      setBlocks((prev) => prev.map((b) => (b.id === res.item.id ? res.item : b)));
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể đổi trạng thái.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/content/${deleteTarget.id}`, { method: 'DELETE' });
      setBlocks((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      onToast('success', `Đã xóa khối "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa khối nội dung.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Quản lý nội dung Website</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Quản lý Banner, Header, Footer, Menu, Popup, các khối sản phẩm và trang thông tin.
          </p>
        </div>
        {can('content', 'create') && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                type: 'hero_banner',
                title: '',
                position: 'Trang chủ',
                sortOrder: blocks.length + 1,
                isVisible: true,
                summary: '',
                bodyText: '',
                linkUrl: '',
                imageUrl: '',
                ctaLabel: '',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm khối nội dung</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs text-[#52525B]">
        <ShieldAlert className="h-4 w-4 shrink-0 text-[#DC2626]" />
        <span>
          Bảo mật CMS: Hệ thống tự động từ chối thẻ <code>&lt;script&gt;</code>, trình xử lý sự
          kiện HTML và liên kết <code>javascript:</code> khi lưu nội dung.
        </span>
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
                  <th className="px-4 py-3">Khối nội dung & Vị trí</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Cập nhật</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {blocks.map((block) => (
                  <tr key={block.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <AdminThumbnail
                        src={block.imageUrl}
                        alt={block.title}
                        size="banner"
                        fit={block.type === 'logo' ? 'contain' : 'cover'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#0A0A0A] px-2 py-0.5 text-[10px] font-semibold text-white">
                          #{block.sortOrder} · {BLOCK_TYPE_LABELS[block.type]}
                        </span>
                        <span className="text-[11px] font-medium text-[#71717A]">
                          {block.position}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-[#0A0A0A]">{block.title}</h3>
                      <p className="max-w-lg truncate text-[#52525B]">
                        {block.summary || block.bodyText}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                          block.isVisible
                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                            : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]'
                        }`}
                      >
                        {block.isVisible ? 'Đang hiển thị' : 'Đang ẩn'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#71717A]">
                      <div className="font-medium text-[#0A0A0A]">{block.updatedBy}</div>
                      <div>{formatDateTimeVN(block.updatedAt)}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(block)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 font-medium hover:border-[#0A0A0A] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Xem trước</span>
                        </button>
                        {can('content', 'edit') && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleVisible(block)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:bg-[#F4F4F5] cursor-pointer"
                              title={block.isVisible ? 'Ẩn khối' : 'Hiển thị khối'}
                            >
                              {block.isVisible ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(block)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                              title="Chỉnh sửa khối"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        {can('content', 'delete') && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(block)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            title="Xóa khối"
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

      {/* Modal tạo/sửa khối nội dung */}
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
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <h2 className="text-base font-bold">
                {editing.id ? 'Chỉnh sửa khối nội dung' : 'Thêm khối nội dung mới'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block font-medium">Khu vực / Loại nội dung *</span>
                <select
                  value={editing.type ?? 'hero_banner'}
                  onChange={(e) =>
                    setEditing({ ...editing, type: e.target.value as ContentBlockType })
                  }
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-2.5"
                >
                  {(Object.keys(BLOCK_TYPE_LABELS) as ContentBlockType[]).map((k) => (
                    <option key={k} value={k}>
                      {BLOCK_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Vị trí hiển thị & Thứ tự</span>
                <div className="flex gap-2">
                  <input
                    value={editing.position ?? ''}
                    onChange={(e) => setEditing({ ...editing, position: e.target.value })}
                    className="h-9 flex-1 rounded-lg border border-[#D4D4D8] px-3"
                  />
                  <input
                    type="number"
                    value={editing.sortOrder ?? 1}
                    onChange={(e) =>
                      setEditing({ ...editing, sortOrder: Number(e.target.value) })
                    }
                    className="h-9 w-20 rounded-lg border border-[#D4D4D8] px-2"
                  />
                </div>
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">Tiêu đề khối *</span>
                <input
                  required
                  value={editing.title ?? ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">Tóm tắt hiển thị</span>
                <input
                  value={editing.summary ?? ''}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">Nội dung chi tiết (văn bản thuần)</span>
                <textarea
                  rows={4}
                  value={editing.bodyText ?? ''}
                  onChange={(e) => setEditing({ ...editing, bodyText: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D8] p-3"
                />
              </label>

              <div className="sm:col-span-2">
                <ImageInputField
                  label="Hình ảnh hiển thị (Banner / Logo / Slider / Popup)"
                  fit={editing.type === 'logo' ? 'contain' : 'cover'}
                  value={editing.imageUrl ?? ''}
                  onChange={(url) => setEditing({ ...editing, imageUrl: url })}
                  onErrorToast={(msg) => onToast('error', msg)}
                />
              </div>

              <label className="block">
                <span className="mb-1 block font-medium">Link nút CTA</span>
                <input
                  value={editing.linkUrl ?? ''}
                  onChange={(e) => setEditing({ ...editing, linkUrl: e.target.value })}
                  placeholder="/dung-cu-dung-pin"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Nhãn nút CTA</span>
                <input
                  value={editing.ctaLabel ?? ''}
                  onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                  placeholder="Xem ưu đãi"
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
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[#D4D4D8] px-4 py-2 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white cursor-pointer"
              >
                Lưu nội dung
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal xem trước trước khi xuất bản */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <span className="text-xs font-semibold uppercase text-[#DC2626]">
                Xem trước: {BLOCK_TYPE_LABELS[previewItem.type]}
              </span>
              <button type="button" onClick={() => setPreviewItem(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>
            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 space-y-3">
              {previewItem.imageUrl && isSafeMediaOrLinkUrl(previewItem.imageUrl) && (
                <div className="overflow-hidden rounded-lg border border-[#E4E4E7] bg-white">
                  <img
                    src={previewItem.imageUrl}
                    alt={previewItem.title}
                    className="max-h-56 w-full object-contain"
                  />
                </div>
              )}
              <h3 className="text-lg font-bold text-[#0A0A0A]">{previewItem.title}</h3>
              {previewItem.summary && (
                <p className="text-sm font-medium text-[#52525B]">{previewItem.summary}</p>
              )}
              <p className="text-sm leading-relaxed text-[#0A0A0A] whitespace-pre-line">
                {previewItem.bodyText}
              </p>
              {previewItem.ctaLabel && (
                <div className="pt-2">
                  <span className="inline-block rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white">
                    {previewItem.ctaLabel}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa khối nội dung"
        description={`Bạn chắc chắn muốn xóa khối "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
