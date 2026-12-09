/**
 * @file frontend/admin_page/pages/articles/ArticlesPage.tsx
 * @description Quản lý Bài viết, Cẩm nang Kỹ thuật & Tin tức nổi bật GPA Tools,
 * có cột ảnh thumbnail, nhập URL/tải ảnh từ máy, gắn sản phẩm liên kết và xem trước bài viết.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Edit3, Eye, EyeOff, Newspaper, Plus, Search, Trash2, X } from 'lucide-react';
import { AdminThumbnail, ImageInputField } from '../../components/common/AdminImageField';
import { ConfirmDialog, EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/common/AdminUi';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import { AdminArticleItem, AdminProduct, ArticleCategoryType } from '../../types/admin';
import { formatDateTimeVN, isSafeMediaOrLinkUrl, normalizeTextVN, toSlug } from '../../utils/formatters';

const CATEGORY_META: Record<ArticleCategoryType, { label: string; badgeClass: string }> = {
  guide: {
    label: 'Kiến thức & Hướng dẫn',
    badgeClass: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  },
  news: {
    label: 'Tin tức nổi bật',
    badgeClass: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
  },
};

export const ArticlesPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [articles, setArticles] = useState<AdminArticleItem[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ArticleCategoryType>('all');

  const [editing, setEditing] = useState<(Partial<AdminArticleItem> & { contentText?: string }) | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewItem, setPreviewItem] = useState<AdminArticleItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminArticleItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [artRes, prodRes] = await Promise.all([
        adminFetch<{ items: AdminArticleItem[] }>('/articles'),
        adminFetch<{ items: AdminProduct[] }>('/products').catch(() => ({ items: [] as AdminProduct[] })),
      ]);
      setArticles(artRes.items);
      setProducts(prodRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài viết.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const productNameMap = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    const q = normalizeTextVN(search);
    return articles.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = normalizeTextVN(`${a.title} ${a.tag} ${a.summary} ${a.authorName} ${a.slug}`);
      return hay.includes(q);
    });
  }, [articles, search, categoryFilter]);

  const stats = useMemo(() => {
    const guideCount = articles.filter((a) => a.category === 'guide').length;
    const newsCount = articles.filter((a) => a.category === 'news').length;
    const publishedCount = articles.filter((a) => a.isPublished).length;
    return { total: articles.length, guideCount, newsCount, publishedCount };
  }, [articles]);

  const openEditor = (article?: AdminArticleItem) => {
    if (article) {
      setEditing({
        ...article,
        contentText: (article.content ?? []).join('\n\n'),
      });
    } else {
      setEditing({
        title: '',
        slug: '',
        category: 'guide',
        tag: 'Kỹ thuật',
        readTime: '4 phút đọc',
        summary: '',
        content: [],
        contentText: '',
        thumbnailUrl: '',
        authorName: 'Đội ngũ kỹ thuật GPA',
        relatedProductId: '',
        publishedAt: new Date().toISOString().slice(0, 10),
        sortOrder: articles.length + 1,
        isPublished: true,
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    setSaving(true);
    const contentParagraphs = (editing.contentText ?? '')
      .split(/\r?\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: Partial<AdminArticleItem> = {
      title: editing.title.trim(),
      slug: editing.slug?.trim() || toSlug(editing.title.trim()),
      category: editing.category ?? 'guide',
      tag: editing.tag?.trim() || (editing.category === 'news' ? 'Tin tức' : 'Kỹ thuật'),
      readTime: editing.readTime?.trim() || '4 phút đọc',
      summary: editing.summary?.trim() || '',
      content: contentParagraphs,
      thumbnailUrl: editing.thumbnailUrl?.trim() || '',
      authorName: editing.authorName?.trim() || 'Đội ngũ kỹ thuật GPA',
      relatedProductId: editing.relatedProductId?.trim() || '',
      publishedAt: editing.publishedAt?.trim() || new Date().toISOString().slice(0, 10),
      sortOrder: typeof editing.sortOrder === 'number' ? editing.sortOrder : articles.length + 1,
      isPublished: editing.isPublished ?? true,
    };

    try {
      if (editing.id) {
        const res = await adminFetch<{ item: AdminArticleItem }>(`/articles/${editing.id}`, {
          method: 'PUT',
          body: payload,
        });
        setArticles((prev) =>
          prev
            .map((a) => (a.id === res.item.id ? res.item : a))
            .sort((a, b) => a.sortOrder - b.sortOrder)
        );
        onToast('success', `Đã cập nhật bài viết "${res.item.title}".`);
      } else {
        const res = await adminFetch<{ item: AdminArticleItem }>('/articles', {
          method: 'POST',
          body: payload,
        });
        setArticles((prev) => [res.item, ...prev].sort((a, b) => a.sortOrder - b.sortOrder));
        onToast('success', `Đã xuất bản bài viết "${res.item.title}".`);
      }
      setEditing(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu bài viết.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (article: AdminArticleItem) => {
    try {
      const res = await adminFetch<{ item: AdminArticleItem }>(`/articles/${article.id}`, {
        method: 'PUT',
        body: { isPublished: !article.isPublished },
      });
      setArticles((prev) => prev.map((a) => (a.id === res.item.id ? res.item : a)));
      onToast(
        'success',
        `${res.item.isPublished ? 'Đã xuất bản' : 'Đã chuyển nháp'} bài viết "${res.item.title}".`
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể đổi trạng thái bài viết.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/articles/${deleteTarget.id}`, { method: 'DELETE' });
      setArticles((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      onToast('success', `Đã xóa bài viết "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa bài viết.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Quản lý Bài viết & Tin tức</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Quản lý cẩm nang kỹ thuật, hướng dẫn sử dụng thiết bị và tin tức khuyến mãi của GPA.
          </p>
        </div>
        {can('articles', 'create') && (
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Viết bài mới</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Tổng bài viết"
          value={String(stats.total)}
          icon={<Newspaper className="h-4 w-4" />}
        />
        <StatCard
          label="Kiến thức & Hướng dẫn"
          value={String(stats.guideCount)}
          tone="blue"
          icon={<BookOpen className="h-4 w-4" />}
        />
        <StatCard
          label="Tin tức nổi bật"
          value={String(stats.newsCount)}
          tone="red"
          icon={<Newspaper className="h-4 w-4" />}
        />
        <StatCard
          label="Đang xuất bản"
          value={String(stats.publishedCount)}
          tone="green"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-white p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Tất cả bài viết' },
              { id: 'guide', label: 'Kiến thức & Hướng dẫn' },
              { id: 'news', label: 'Tin tức nổi bật' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                categoryFilter === tab.id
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
            placeholder="Tìm tiêu đề, tag, tác giả..."
            className="h-9 w-full rounded-lg border border-[#D4D4D8] bg-white pr-3 pl-9 text-xs text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {loading ? (
        <LoadingState label="Đang tải danh sách bài viết..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Chưa có bài viết phù hợp"
          subtitle="Thử thay đổi bộ lọc hoặc bấm 'Viết bài mới' để thêm nội dung."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-xs">
              <thead className="bg-[#FAFAFA] font-semibold uppercase text-[#52525B]">
                <tr>
                  <th className="px-4 py-3">Hình ảnh</th>
                  <th className="px-4 py-3">Tiêu đề & Tóm tắt</th>
                  <th className="px-4 py-3">Phân loại & Tag</th>
                  <th className="px-4 py-3">Ngày đăng & Tác giả</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {filtered.map((article) => {
                  const catMeta = CATEGORY_META[article.category] ?? CATEGORY_META.guide;
                  return (
                    <tr key={article.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-3">
                        <AdminThumbnail
                          src={article.thumbnailUrl}
                          alt={article.title}
                          size="banner"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-semibold text-[#0A0A0A]">{article.title}</div>
                        <p className="mt-0.5 max-w-md truncate text-[#52525B]">
                          {article.summary || article.content[0] || '—'}
                        </p>
                        {article.relatedProductId && (
                          <div className="mt-1 text-[11px] text-[#71717A]">
                            Gắn SP:{' '}
                            <span className="font-medium text-[#0A0A0A]">
                              {productNameMap.get(article.relatedProductId) || article.relatedProductId}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#71717A]">
                          <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5 font-medium text-[#0A0A0A]">
                            {article.tag}
                          </span>
                          <span>· {article.readTime}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#71717A]">
                        <div className="font-medium text-[#0A0A0A]">{article.authorName}</div>
                        <div>Đăng: {article.publishedAt}</div>
                        <div>Cập nhật: {formatDateTimeVN(article.updatedAt)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            article.isPublished
                              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                              : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]'
                          }`}
                        >
                          {article.isPublished ? 'Đã xuất bản' : 'Bản nháp'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(article)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 font-medium hover:border-[#0A0A0A] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Xem trước</span>
                          </button>
                          {can('articles', 'edit') && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleTogglePublished(article)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:bg-[#F4F4F5] cursor-pointer"
                                title={article.isPublished ? 'Chuyển về nháp' : 'Xuất bản bài viết'}
                              >
                                {article.isPublished ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditor(article)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                                title="Chỉnh sửa bài viết"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          {can('articles', 'delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(article)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              title="Xóa bài viết"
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

      {/* Modal thêm / sửa bài viết */}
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
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <h2 className="text-base font-bold text-[#0A0A0A]">
                {editing.id ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>

            <ImageInputField
              label="Ảnh bìa bài viết (Thumbnail)"
              value={editing.thumbnailUrl ?? ''}
              onChange={(url) => setEditing({ ...editing, thumbnailUrl: url })}
              onErrorToast={(msg) => onToast('error', msg)}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">Tiêu đề bài viết *</span>
                <input
                  required
                  value={editing.title ?? ''}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setEditing({
                      ...editing,
                      title: nextTitle,
                      slug: editing.id ? editing.slug : toSlug(nextTitle),
                    });
                  }}
                  placeholder="Ví dụ: Hướng dẫn chọn máy khoan pin 18V/20V cho thợ công trình"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Đường dẫn (Slug)</span>
                <input
                  value={editing.slug ?? ''}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="huong-dan-chon-may-khoan-pin"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Chuyên mục *</span>
                <select
                  value={editing.category ?? 'guide'}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as ArticleCategoryType })
                  }
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-2.5"
                >
                  <option value="guide">Kiến thức & Hướng dẫn</option>
                  <option value="news">Tin tức nổi bật</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Thẻ Tag</span>
                <input
                  value={editing.tag ?? ''}
                  onChange={(e) => setEditing({ ...editing, tag: e.target.value })}
                  placeholder="Kỹ thuật / So sánh / Bảo dưỡng"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Thời lượng đọc</span>
                <input
                  value={editing.readTime ?? ''}
                  onChange={(e) => setEditing({ ...editing, readTime: e.target.value })}
                  placeholder="4 phút đọc"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">Mô tả tóm tắt</span>
                <textarea
                  rows={2}
                  value={editing.summary ?? ''}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  placeholder="Tóm tắt ngắn hiển thị ở thẻ bài viết ngoài trang chủ..."
                  className="w-full rounded-lg border border-[#D4D4D8] p-2.5"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block font-medium">
                  Nội dung chi tiết (mỗi đoạn phân tách bằng xuống dòng)
                </span>
                <textarea
                  rows={6}
                  value={editing.contentText ?? ''}
                  onChange={(e) => setEditing({ ...editing, contentText: e.target.value })}
                  placeholder="Nhập các đoạn nội dung chi tiết cho bài viết..."
                  className="w-full rounded-lg border border-[#D4D4D8] p-3 leading-relaxed"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Sản phẩm liên kết</span>
                <select
                  value={editing.relatedProductId ?? ''}
                  onChange={(e) => setEditing({ ...editing, relatedProductId: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-2.5"
                >
                  <option value="">-- Không gắn sản phẩm --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Tác giả</span>
                <input
                  value={editing.authorName ?? ''}
                  onChange={(e) => setEditing({ ...editing, authorName: e.target.value })}
                  placeholder="Đội ngũ kỹ thuật GPA"
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium">Ngày đăng</span>
                <input
                  type="date"
                  value={editing.publishedAt?.slice(0, 10) ?? ''}
                  onChange={(e) => setEditing({ ...editing, publishedAt: e.target.value })}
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

              <label className="flex items-center gap-2 sm:col-span-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isPublished ?? true}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                  className="h-4 w-4 accent-[#DC2626]"
                />
                <span className="font-medium text-[#0A0A0A]">Xuất bản công khai trên website</span>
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
                {saving ? 'Đang lưu...' : 'Lưu bài viết'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal xem trước bài viết */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <span className="text-xs font-semibold uppercase text-[#DC2626]">
                Xem trước: {CATEGORY_META[previewItem.category]?.label}
              </span>
              <button type="button" onClick={() => setPreviewItem(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>

            <div className="space-y-3">
              {previewItem.thumbnailUrl && isSafeMediaOrLinkUrl(previewItem.thumbnailUrl) && (
                <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]">
                  <img
                    src={previewItem.thumbnailUrl}
                    alt={previewItem.title}
                    className="max-h-64 w-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717A]">
                <span className="rounded bg-[#0A0A0A] px-2 py-0.5 text-[11px] font-semibold text-white">
                  {previewItem.tag}
                </span>
                <span>{previewItem.readTime}</span>
                <span>· {previewItem.authorName}</span>
                <span>· {previewItem.publishedAt}</span>
              </div>

              <h3 className="text-lg font-bold text-[#0A0A0A]">{previewItem.title}</h3>

              {previewItem.summary && (
                <p className="rounded-lg bg-[#FAFAFA] p-3 text-xs font-medium leading-relaxed text-[#52525B]">
                  {previewItem.summary}
                </p>
              )}

              <div className="space-y-2.5 text-sm leading-relaxed text-[#0A0A0A]">
                {previewItem.content.length > 0 ? (
                  previewItem.content.map((para, idx) => <p key={idx}>{para}</p>)
                ) : (
                  <p className="text-xs text-[#71717A]">Chưa có nội dung chi tiết.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa bài viết"
        description={`Bạn chắc chắn muốn xóa bài viết "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
