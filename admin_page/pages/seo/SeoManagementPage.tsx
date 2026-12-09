/**
 * @file frontend/admin_page/pages/seo/SeoManagementPage.tsx
 * @description Trung tâm SEO Toàn diện GPA Tools: Cấu hình, chỉnh sửa, tinh chỉnh SEO từng trang đạt chuẩn Top 1–6,
 * phân tích từ khóa & đối thủ cùng ngách qua Google Search, Sitemap XML, Schema JSON-LD và Redirect 301/302.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  Globe,
  Loader2,
  Monitor,
  Plus,
  Search,
  Sliders,
  Smartphone,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { AdminThumbnail, ImageInputField } from '../../components/common/AdminImageField';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/common/AdminUi';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import {
  SeoEntityAuditItem,
  SeoEntityType,
  SeoFields,
  SeoGlobalConfig,
  SeoRedirectRule,
  SeoTop6Plan,
} from '../../types/admin';
import { formatDateTimeVN, normalizeTextVN, toSlug } from '../../utils/formatters';

interface SeoResponse {
  config: SeoGlobalConfig;
  redirects: SeoRedirectRule[];
  entities: SeoEntityAuditItem[];
  savedPlans: SeoTop6Plan[];
  audit: {
    duplicateTitles: { title: string; targets: string[] }[];
    missingDescriptions: { id: string; name: string; type: string }[];
    missingImageAlt: { id: string; name: string }[];
    invalidSlugs: { id: string; name: string; slug: string }[];
    totalIndexedPages: number;
    summary: {
      avgScore: number;
      top6ReadyCount: number;
      needsTuningCount: number;
      weakCount: number;
    };
  };
}

type SeoTab = 'tuner' | 'research' | 'global' | 'redirects';

const ENTITY_TYPE_LABELS: Record<SeoEntityType, { label: string; badgeClass: string }> = {
  product: { label: 'Sản phẩm', badgeClass: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]' },
  category: { label: 'Danh mục', badgeClass: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]' },
  brand: { label: 'Thương hiệu', badgeClass: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]' },
  article: { label: 'Bài viết', badgeClass: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]' },
};

const INTENT_LABELS: Record<'transactional' | 'commercial' | 'informational', string> = {
  transactional: 'Mua hàng ngay',
  commercial: 'So sánh / Đánh giá',
  informational: 'Tìm hiểu kỹ thuật',
};

function computeLiveChecks(draft: SeoFields, hasImage: boolean) {
  const title = draft.seoTitle.trim();
  const desc = draft.metaDescription.trim();
  const focusKeywords = draft.focusKeywords.map((k) => k.trim()).filter(Boolean);
  const mainKw = normalizeTextVN(focusKeywords[0] || '');
  const slug = draft.slug.trim();

  const titleLengthOk = title.length >= 30 && title.length <= 65;
  const metaDescLengthOk = desc.length >= 110 && desc.length <= 165;
  const hasFocusKeywords = focusKeywords.length >= 2;
  const keywordInTitle = mainKw ? normalizeTextVN(title).includes(mainKw) : false;
  const keywordInSlug =
    /^[a-z0-9-]+$/.test(slug) &&
    (mainKw ? slug.includes(toSlug(mainKw).slice(0, 12)) || slug.length >= 4 : true);
  const hasImageAlt = !hasImage || Boolean(draft.imageAlt.trim());
  const hasOpenGraph = Boolean(draft.ogTitle.trim() && draft.ogDescription.trim());

  let score = 0;
  if (titleLengthOk) score += 20;
  else if (title.length >= 15) score += 10;

  if (metaDescLengthOk) score += 20;
  else if (desc.length >= 50) score += 10;

  if (hasFocusKeywords) score += 15;
  else if (focusKeywords.length === 1) score += 8;

  if (keywordInTitle) score += 15;
  if (keywordInSlug) score += 10;
  if (hasImageAlt) score += 10;
  if (hasOpenGraph) score += 10;

  return {
    score,
    titleLengthOk,
    metaDescLengthOk,
    hasFocusKeywords,
    keywordInTitle,
    keywordInSlug,
    hasImageAlt,
    hasOpenGraph,
  };
}

export const SeoManagementPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<SeoTab>('tuner');
  const [data, setData] = useState<SeoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Tab 1: Entity SEO Tuner state
  const [entitySearch, setEntitySearch] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState<'all' | SeoEntityType>('all');
  const [readinessFilter, setReadinessFilter] = useState<'all' | 'needs_fix' | 'ready'>('all');
  const [editingEntity, setEditingEntity] = useState<SeoEntityAuditItem | null>(null);
  const [seoDraft, setSeoDraft] = useState<SeoFields | null>(null);
  const [keywordInput, setKeywordInput] = useState('');
  const [serpMode, setSerpMode] = useState<'desktop' | 'mobile'>('desktop');
  const [savingEntity, setSavingEntity] = useState(false);

  // Tab 2: Competitor & Keyword Research state
  const [researchTargetKey, setResearchTargetKey] = useState('global');
  const [researchKeyword, setResearchKeyword] = useState('máy khoan pin chính hãng');
  const [researchNiche, setResearchNiche] = useState(
    'Dụng cụ điện cầm tay, máy khoan, máy mài và thiết bị công nghiệp tại Việt Nam'
  );
  const [researchLoading, setResearchLoading] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string>('');

  // Tab 3: Global Config & Sitemap state
  const [configDraft, setConfigDraft] = useState<SeoGlobalConfig | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [sitemapPreview, setSitemapPreview] = useState<{ xml: string; urlCount: number } | null>(
    null
  );
  const [loadingSitemap, setLoadingSitemap] = useState(false);

  // Tab 4: Redirects state
  const [redirectForm, setRedirectForm] = useState({
    fromPath: '',
    toPath: '',
    statusCode: 301 as 301 | 302,
  });

  const loadSeo = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<SeoResponse>('/seo');
      setData(res);
      setConfigDraft(res.config);
      if (res.savedPlans.length > 0) {
        setActivePlanId((prev) => prev || res.savedPlans[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu SEO.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSeo();
  }, [loadSeo]);

  const entities = data?.entities ?? [];
  const savedPlans = data?.savedPlans ?? [];
  const activePlan = useMemo(
    () => savedPlans.find((p) => p.id === activePlanId) ?? savedPlans[0] ?? null,
    [savedPlans, activePlanId]
  );

  const filteredEntities = useMemo(() => {
    const q = normalizeTextVN(entitySearch);
    return entities.filter((e) => {
      if (entityTypeFilter !== 'all' && e.entityType !== entityTypeFilter) return false;
      if (readinessFilter === 'ready' && e.score < 85) return false;
      if (readinessFilter === 'needs_fix' && e.score >= 85) return false;
      if (!q) return true;
      const hay = normalizeTextVN(
        `${e.name} ${e.subLabel} ${e.urlPath} ${e.seo.seoTitle} ${e.seo.focusKeywords.join(' ')}`
      );
      return hay.includes(q);
    });
  }, [entities, entitySearch, entityTypeFilter, readinessFilter]);

  const openEntityTuner = (entity: SeoEntityAuditItem) => {
    setEditingEntity(entity);
    setSeoDraft({
      ...entity.seo,
      focusKeywords: [...(entity.seo.focusKeywords ?? [])],
    });
    setKeywordInput('');
  };

  const openEntityById = (id: string) => {
    const found = entities.find((e) => e.id === id);
    if (found) {
      setActiveTab('tuner');
      openEntityTuner(found);
    }
  };

  const handleAddFocusKeyword = () => {
    if (!seoDraft) return;
    const kw = keywordInput.trim();
    if (!kw) return;
    if (!seoDraft.focusKeywords.includes(kw)) {
      setSeoDraft({
        ...seoDraft,
        focusKeywords: [...seoDraft.focusKeywords, kw],
      });
    }
    setKeywordInput('');
  };

  const handleSaveEntitySeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntity || !seoDraft) return;
    setSavingEntity(true);
    try {
      const res = await adminFetch<{
        entity: SeoEntityAuditItem;
        audit: SeoResponse['audit'];
      }>(`/seo/entity/${editingEntity.entityType}/${editingEntity.id}`, {
        method: 'PUT',
        body: seoDraft,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              entities: prev.entities.map((item) =>
                item.entityType === res.entity.entityType && item.id === res.entity.id
                  ? res.entity
                  : item
              ),
              audit: res.audit,
            }
          : prev
      );
      onToast(
        'success',
        `Đã cập nhật SEO cho "${res.entity.name}" (Điểm Top 6: ${res.entity.score}/100).`
      );
      setEditingEntity(null);
      setSeoDraft(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu cấu hình SEO.');
    } finally {
      setSavingEntity(false);
    }
  };

  const handleJumpToResearch = (entity: SeoEntityAuditItem) => {
    setResearchTargetKey(`${entity.entityType}:${entity.id}`);
    setResearchKeyword(entity.seo.focusKeywords[0] || entity.name);
    setEditingEntity(null);
    setSeoDraft(null);
    setActiveTab('research');
  };

  const handleRunResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchKeyword.trim()) return;
    setResearchLoading(true);
    try {
      let targetType: 'global' | SeoEntityType = 'global';
      let targetId: string | undefined;
      if (researchTargetKey !== 'global' && researchTargetKey.includes(':')) {
        const [typePart, idPart] = researchTargetKey.split(':');
        targetType = typePart as SeoEntityType;
        targetId = idPart;
      }

      const res = await adminFetch<{ plan: SeoTop6Plan; plans: SeoTop6Plan[] }>('/seo/research', {
        method: 'POST',
        body: {
          keyword: researchKeyword.trim(),
          niche: researchNiche.trim(),
          targetType,
          targetId,
        },
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              savedPlans: res.plans,
            }
          : prev
      );
      setActivePlanId(res.plan.id);
      onToast(
        'success',
        `Đã phân tích xong "${res.plan.targetKeyword}" và ${res.plan.competitors.length} đối thủ cùng ngách.`
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể chạy phân tích SEO.');
    } finally {
      setResearchLoading(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    try {
      const res = await adminFetch<{ plans: SeoTop6Plan[] }>(`/seo/plans/${planId}`, {
        method: 'DELETE',
      });
      setData((prev) => (prev ? { ...prev, savedPlans: res.plans } : prev));
      if (activePlanId === planId) {
        setActivePlanId(res.plans[0]?.id ?? '');
      }
      onToast('success', 'Đã xóa bản phân tích SEO.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa bản phân tích.');
    }
  };

  const handleApplyPlanToTarget = (plan: SeoTop6Plan) => {
    const kws = [
      plan.targetKeyword,
      ...plan.primaryKeywords.slice(0, 3).map((k) => k.keyword),
      ...plan.longTailKeywords.slice(0, 2),
    ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);

    if (plan.targetType !== 'global' && plan.targetId) {
      const matched = entities.find(
        (e) => e.entityType === plan.targetType && e.id === plan.targetId
      );
      if (matched) {
        setActiveTab('tuner');
        setEditingEntity(matched);
        setSeoDraft({
          ...matched.seo,
          seoTitle: plan.recommendedTitle || matched.seo.seoTitle,
          metaDescription: plan.recommendedMetaDescription || matched.seo.metaDescription,
          slug: plan.recommendedSlug || matched.seo.slug,
          ogTitle: plan.recommendedTitle || matched.seo.ogTitle,
          ogDescription: plan.recommendedMetaDescription || matched.seo.ogDescription,
          focusKeywords: kws,
        });
        onToast('success', `Đã nạp gợi ý Top 6 vào trình tinh chỉnh "${matched.name}".`);
        return;
      }
    }

    if (configDraft) {
      setConfigDraft({
        ...configDraft,
        titleTemplate: plan.recommendedTitle
          ? `${plan.recommendedTitle} | %s`
          : configDraft.titleTemplate,
        defaultDescription: plan.recommendedMetaDescription || configDraft.defaultDescription,
        savedKeywords: Array.from(new Set([...(configDraft.savedKeywords ?? []), ...kws])),
      });
      setActiveTab('global');
      onToast('success', 'Đã nạp gợi ý Top 6 vào cấu hình SEO toàn trang.');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configDraft) return;
    setSavingConfig(true);
    try {
      const res = await adminFetch<{ config: SeoGlobalConfig }>('/seo/config', {
        method: 'PUT',
        body: configDraft,
      });
      setConfigDraft(res.config);
      setData((prev) => (prev ? { ...prev, config: res.config } : prev));
      onToast('success', 'Đã lưu cấu hình SEO toàn trang, Schema.org & Robots.txt.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu cấu hình SEO.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleLoadSitemap = async () => {
    setLoadingSitemap(true);
    try {
      const res = await adminFetch<{ xml: string; urlCount: number }>('/seo/sitemap-preview');
      setSitemapPreview(res);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể tạo Sitemap XML.');
    } finally {
      setLoadingSitemap(false);
    }
  };

  const handleDownloadSitemap = () => {
    if (!sitemapPreview) return;
    const blob = new Blob([sitemapPreview.xml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('success', `Đã sao chép ${label}.`);
    } catch {
      onToast('error', 'Không thể sao chép vào bộ nhớ tạm.');
    }
  };

  const handleAddRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch<{ item: SeoRedirectRule }>('/seo/redirects', {
        method: 'POST',
        body: redirectForm,
      });
      setData((prev) =>
        prev ? { ...prev, redirects: [res.item, ...prev.redirects] } : prev
      );
      setRedirectForm({ fromPath: '', toPath: '', statusCode: 301 });
      onToast('success', `Đã thêm luật chuyển hướng ${res.item.statusCode}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể thêm Redirect.');
    }
  };

  const handleDeleteRedirect = async (id: string) => {
    try {
      await adminFetch(`/seo/redirects/${id}`, { method: 'DELETE' });
      setData((prev) =>
        prev ? { ...prev, redirects: prev.redirects.filter((r) => r.id !== id) } : prev
      );
      onToast('success', 'Đã xóa quy tắc chuyển hướng.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa Redirect.');
    }
  };

  const liveChecks = useMemo(() => {
    if (!seoDraft || !editingEntity) return null;
    return computeLiveChecks(seoDraft, Boolean(editingEntity.imageUrl));
  }, [seoDraft, editingEntity]);

  const orgSchemaJson = useMemo(() => {
    if (!configDraft) return '';
    const siteUrl = (configDraft.siteUrl || 'https://gpa-tools-ecommerce.vercel.app').replace(
      /\/+$/,
      ''
    );
    return JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'HardwareStore',
        name: configDraft.organizationSchema?.legalName || configDraft.siteName,
        url: siteUrl,
        telephone: configDraft.organizationSchema?.hotline || '1800-6868',
        address: {
          '@type': 'PostalAddress',
          addressLocality: configDraft.organizationSchema?.address || 'TP. Hồ Chí Minh',
          addressCountry: 'VN',
        },
        priceRange: configDraft.organizationSchema?.priceRange || '250.000₫ - 25.000.000₫',
      },
      null,
      2
    );
  }, [configDraft]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">
            Trung tâm SEO Top 6 & Phân tích Đối thủ
          </h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Cấu hình, tinh chỉnh On-Page từng trang, gợi ý từ khóa SEO và phân tích đối thủ cùng ngách
            để đưa website lên từ vị trí số 6 trở lên.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('research')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Nghiên cứu từ khóa & Đối thủ</span>
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadSeo} />}
      {loading && !data ? (
        <LoadingState label="Đang chấm điểm SEO toàn bộ website..." />
      ) : (
        data &&
        configDraft && (
          <>
            {/* KPI Strip */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <StatCard
                label="Điểm SEO trung bình"
                value={`${data.audit.summary?.avgScore ?? 0}/100`}
                subText="Mục tiêu Top 6: ≥ 85 điểm"
                tone={(data.audit.summary?.avgScore ?? 0) >= 85 ? 'green' : 'amber'}
                icon={<Award className="h-4 w-4" />}
              />
              <StatCard
                label="Đạt chuẩn Top 6 (≥85đ)"
                value={String(data.audit.summary?.top6ReadyCount ?? 0)}
                subText={`Trên tổng ${entities.length} trang`}
                tone="green"
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <StatCard
                label="Cần tinh chỉnh SEO"
                value={String(
                  (data.audit.summary?.needsTuningCount ?? 0) + (data.audit.summary?.weakCount ?? 0)
                )}
                subText={`${data.audit.missingDescriptions.length} thiếu mô tả`}
                tone={
                  (data.audit.summary?.needsTuningCount ?? 0) +
                    (data.audit.summary?.weakCount ?? 0) >
                  0
                    ? 'red'
                    : 'green'
                }
                icon={<Sliders className="h-4 w-4" />}
              />
              <StatCard
                label="URL đang lập chỉ mục"
                value={String(data.audit.totalIndexedPages)}
                subText="Sản phẩm, Danh mục, Hãng, Bài viết"
                icon={<Globe className="h-4 w-4" />}
              />
              <StatCard
                label="Chiến dịch Top 6 đã lưu"
                value={String(savedPlans.length)}
                subText="Phân tích đối thủ Google Search"
                tone="blue"
                icon={<Target className="h-4 w-4" />}
              />
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E4E4E7] bg-white p-1.5">
              {(
                [
                  { id: 'tuner', label: '1. Tinh chỉnh SEO từng trang', icon: Sliders },
                  { id: 'research', label: '2. Gợi ý từ khóa & Đối thủ ngách', icon: Target },
                  { id: 'global', label: '3. Cấu hình toàn trang, Schema & Sitemap', icon: Globe },
                  { id: 'redirects', label: '4. Redirect 301/302 & Audit lỗi', icon: AlertTriangle },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#0A0A0A] text-white'
                        : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#0A0A0A]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: ON-PAGE SEO TUNER */}
            {activeTab === 'tuner' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-white p-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Tất cả (${entities.length})` },
                        { id: 'product', label: 'Sản phẩm' },
                        { id: 'category', label: 'Danh mục' },
                        { id: 'brand', label: 'Thương hiệu' },
                        { id: 'article', label: 'Bài viết' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setEntityTypeFilter(f.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          entityTypeFilter === f.id
                            ? 'bg-[#0A0A0A] text-white'
                            : 'bg-[#F4F4F5] text-[#52525B] hover:text-[#0A0A0A]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={readinessFilter}
                      onChange={(e) =>
                        setReadinessFilter(e.target.value as 'all' | 'needs_fix' | 'ready')
                      }
                      className="h-9 rounded-lg border border-[#D4D4D8] bg-white px-2.5 text-xs text-[#0A0A0A]"
                    >
                      <option value="all">Mọi mức điểm SEO</option>
                      <option value="needs_fix">Cần tinh chỉnh (&lt; 85đ)</option>
                      <option value="ready">Sẵn sàng Top 6 (≥ 85đ)</option>
                    </select>

                    <div className="relative w-64">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
                      <input
                        type="text"
                        value={entitySearch}
                        onChange={(e) => setEntitySearch(e.target.value)}
                        placeholder="Tìm trang, slug, từ khóa..."
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] bg-white pr-3 pl-9 text-xs text-[#0A0A0A]"
                      />
                    </div>
                  </div>
                </div>

                {filteredEntities.length === 0 ? (
                  <EmptyState
                    title="Không tìm thấy trang phù hợp"
                    subtitle="Thử thay đổi bộ lọc loại trang hoặc từ khóa tìm kiếm."
                  />
                ) : (
                  <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-xs">
                        <thead className="bg-[#FAFAFA] font-semibold uppercase text-[#52525B]">
                          <tr>
                            <th className="px-4 py-3">Hình ảnh</th>
                            <th className="px-4 py-3">Trang & Đường dẫn URL</th>
                            <th className="px-4 py-3">Từ khóa mục tiêu</th>
                            <th className="px-4 py-3">Điểm Top 6</th>
                            <th className="px-4 py-3">Điểm cần cải thiện</th>
                            <th className="px-4 py-3 text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F4F4F5]">
                          {filteredEntities.map((item) => {
                            const typeMeta = ENTITY_TYPE_LABELS[item.entityType];
                            const barColor =
                              item.score >= 85
                                ? 'bg-[#15803D]'
                                : item.score >= 60
                                  ? 'bg-[#B45309]'
                                  : 'bg-[#DC2626]';
                            return (
                              <tr key={`${item.entityType}-${item.id}`} className="hover:bg-[#FAFAFA]">
                                <td className="px-4 py-3">
                                  <AdminThumbnail
                                    src={item.imageUrl}
                                    alt={item.name}
                                    size="sm"
                                    fit={item.entityType === 'brand' ? 'contain' : 'cover'}
                                  />
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${typeMeta.badgeClass}`}
                                    >
                                      {typeMeta.label}
                                    </span>
                                    <span className="text-[11px] text-[#71717A]">
                                      {item.subLabel}
                                    </span>
                                  </div>
                                  <div className="mt-1 font-semibold text-[#0A0A0A]">
                                    {item.name}
                                  </div>
                                  <div className="mt-0.5 font-mono text-[11px] text-[#15803D]">
                                    {item.urlPath}
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex max-w-[220px] flex-wrap gap-1">
                                    {item.seo.focusKeywords.length > 0 ? (
                                      item.seo.focusKeywords.slice(0, 3).map((kw, i) => (
                                        <span
                                          key={i}
                                          className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#0A0A0A]"
                                        >
                                          {kw}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-[#DC2626]">Chưa gắn từ khóa</span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="w-28 space-y-1">
                                    <div className="flex items-center justify-between font-bold tabular-nums">
                                      <span
                                        className={
                                          item.score >= 85
                                            ? 'text-[#15803D]'
                                            : item.score >= 60
                                              ? 'text-[#B45309]'
                                              : 'text-[#DC2626]'
                                        }
                                      >
                                        {item.score}/100
                                      </span>
                                      <span className="text-[10px] font-medium text-[#71717A]">
                                        {item.top6Readiness}
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
                                      <div
                                        className={`h-full rounded-full ${barColor}`}
                                        style={{ width: `${item.score}%` }}
                                      />
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  {item.issues.length === 0 ? (
                                    <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Chuẩn On-Page Top 6
                                    </span>
                                  ) : (
                                    <ul className="space-y-0.5 text-[11px] text-[#B45309]">
                                      {item.issues.slice(0, 2).map((iss, idx) => (
                                        <li key={idx}>• {iss}</li>
                                      ))}
                                      {item.issues.length > 2 && (
                                        <li className="text-[#71717A]">
                                          +{item.issues.length - 2} mục khác
                                        </li>
                                      )}
                                    </ul>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex shrink-0 items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEntityTuner(item)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#0A0A0A] px-3 py-1.5 font-medium text-white hover:bg-[#27272A] cursor-pointer"
                                    >
                                      <Sliders className="h-3.5 w-3.5" />
                                      <span>Tinh chỉnh SEO</span>
                                    </button>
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
              </div>
            )}

            {/* TAB 2: KEYWORD & NICHE COMPETITOR RESEARCH */}
            {activeTab === 'research' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleRunResearch}
                  className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0A0A0A]">
                      <Target className="h-4 w-4 text-[#DC2626]" />
                      <span>
                        Phân tích Từ khóa & Đối thủ cùng ngách (Mục tiêu Top 1–6 Google Việt Nam)
                      </span>
                    </div>
                    <span className="rounded bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#DC2626]">
                      Kết nối Google Search trực tiếp
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <label className="block md:col-span-4">
                      <span className="mb-1 block font-medium">Trang đích cần đẩy Top 6</span>
                      <select
                        value={researchTargetKey}
                        onChange={(e) => {
                          const val = e.target.value;
                          setResearchTargetKey(val);
                          if (val !== 'global') {
                            const [t, id] = val.split(':');
                            const ent = entities.find((x) => x.entityType === t && x.id === id);
                            if (ent) {
                              setResearchKeyword(ent.seo.focusKeywords[0] || ent.name);
                            }
                          }
                        }}
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] bg-white px-2.5"
                      >
                        <option value="global">Toàn trang chủ / Thương hiệu GPA Tools</option>
                        {entities.map((ent) => (
                          <option
                            key={`${ent.entityType}:${ent.id}`}
                            value={`${ent.entityType}:${ent.id}`}
                          >
                            [{ENTITY_TYPE_LABELS[ent.entityType].label}] {ent.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block md:col-span-4">
                      <span className="mb-1 block font-medium">Từ khóa hạt giống mục tiêu *</span>
                      <input
                        required
                        value={researchKeyword}
                        onChange={(e) => setResearchKeyword(e.target.value)}
                        placeholder="Ví dụ: máy khoan pin không chổi than 20v"
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                      />
                    </label>

                    <label className="block md:col-span-4">
                      <span className="mb-1 block font-medium">Ngách sản phẩm / Thị trường</span>
                      <input
                        value={researchNiche}
                        onChange={(e) => setResearchNiche(e.target.value)}
                        placeholder="Dụng cụ điện cầm tay, thiết bị công nghiệp Việt Nam"
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                      />
                    </label>
                  </div>

                  {configDraft.savedKeywords && configDraft.savedKeywords.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-[#71717A]">Từ khóa nhanh:</span>
                      {configDraft.savedKeywords.slice(0, 8).map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => setResearchKeyword(kw)}
                          className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-medium text-[#0A0A0A] hover:border-[#DC2626] cursor-pointer"
                        >
                          {kw}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F4F5] pt-3">
                    <p className="text-[11px] text-[#71717A]">
                      Hệ thống truy vấn Google Search để tìm các trang đang xếp hạng hàng đầu trong
                      cùng ngách, chỉ ra điểm mạnh của đối thủ và tạo bộ từ khóa + tiêu đề giúp GPA
                      vào Top 6.
                    </p>
                    {can('seo', 'edit') && (
                      <button
                        type="submit"
                        disabled={researchLoading}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
                      >
                        {researchLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                        <span>
                          {researchLoading
                            ? 'Đang quét đối thủ Google Search...'
                            : 'Phân tích Top 6 & Đối thủ'}
                        </span>
                      </button>
                    )}
                  </div>
                </form>

                {/* Saved Research Plan Switcher */}
                {savedPlans.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#52525B]">
                      Lịch sử phân tích:
                    </span>
                    {savedPlans.map((p) => (
                      <div
                        key={p.id}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                          activePlan?.id === p.id
                            ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                            : 'border-[#E4E4E7] bg-white text-[#0A0A0A]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActivePlanId(p.id)}
                          className="font-medium cursor-pointer"
                        >
                          {p.targetKeyword}
                        </button>
                        {can('seo', 'delete') && (
                          <button
                            type="button"
                            onClick={() => handleDeletePlan(p.id)}
                            title="Xóa bản phân tích"
                            className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {activePlan ? (
                  <div className="space-y-5">
                    {/* Top-6 Action Blueprint */}
                    <div className="rounded-xl border border-[#FECACA] bg-white p-5 space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F4F5] pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                              Kế hoạch Top 1–6
                            </span>
                            <span className="text-sm font-bold text-[#0A0A0A]">
                              Từ khóa: &ldquo;{activePlan.targetKeyword}&rdquo;
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-[#71717A]">
                            Trang đích: {activePlan.targetName || 'Trang chủ GPA'} · Phân tích lúc{' '}
                            {formatDateTimeVN(activePlan.analyzedAt)} bởi {activePlan.analyzedBy}
                          </div>
                        </div>

                        {can('seo', 'edit') && (
                          <button
                            type="button"
                            onClick={() => handleApplyPlanToTarget(activePlan)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A0A0A] px-3.5 py-2 font-semibold text-white hover:bg-[#27272A] cursor-pointer"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                            <span>Áp dụng cấu hình Top 6 vào trang</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="lg:col-span-7 space-y-3">
                          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold uppercase text-[#71717A]">
                                Đề xuất hiển thị Google chuẩn Top 6
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyText(
                                    `${activePlan.recommendedTitle}\n${activePlan.recommendedMetaDescription}`,
                                    'Title & Meta đề xuất'
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0A0A0A] hover:text-[#DC2626] cursor-pointer"
                              >
                                <Copy className="h-3 w-3" />
                                Sao chép
                              </button>
                            </div>
                            <div className="text-xs text-[#15803D]">
                              https://gpa-tools-ecommerce.vercel.app/{activePlan.recommendedSlug}
                            </div>
                            <div className="text-sm font-semibold text-[#1D4ED8]">
                              {activePlan.recommendedTitle}
                            </div>
                            <p className="text-xs leading-relaxed text-[#52525B]">
                              {activePlan.recommendedMetaDescription}
                            </p>
                            <div className="pt-1 text-[11px] text-[#0A0A0A]">
                              <span className="font-semibold">Thẻ H1 đề xuất:</span>{' '}
                              {activePlan.recommendedH1}
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2">
                          <div className="text-[11px] font-semibold uppercase text-[#71717A]">
                            Lộ trình hành động vượt lên Top 1–6
                          </div>
                          <ul className="space-y-1.5 text-xs text-[#0A0A0A]">
                            {activePlan.actionChecklistForTop6.map((step, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-[10px] font-bold text-white">
                                  {i + 1}
                                </span>
                                <span className="leading-relaxed">{step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Competitors Table */}
                    <div className="rounded-xl border border-[#E4E4E7] bg-white overflow-hidden">
                      <div className="border-b border-[#E4E4E7] px-5 py-3.5">
                        <h3 className="text-sm font-bold text-[#0A0A0A]">
                          Đối thủ cùng ngách đang đứng Top Google ({activePlan.competitors.length})
                        </h3>
                        <p className="text-[11px] text-[#71717A]">
                          Phân tích cấu trúc nội dung của đối thủ trực tiếp và khe hở để GPA Tools
                          chiếm vị trí số 6 trở lên.
                        </p>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-xs">
                          <thead className="bg-[#FAFAFA] font-semibold uppercase text-[#52525B]">
                            <tr>
                              <th className="px-4 py-3">Top</th>
                              <th className="px-4 py-3">Đối thủ / Domain</th>
                              <th className="px-4 py-3">Điểm mạnh SEO hiện tại</th>
                              <th className="px-4 py-3">Khe hở GPA cần khai thác để vượt Top 6</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F4F4F5]">
                            {activePlan.competitors.map((comp, idx) => (
                              <tr key={idx} className="hover:bg-[#FAFAFA]">
                                <td className="px-4 py-3 font-bold tabular-nums text-[#DC2626]">
                                  #{comp.estimatedRank}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-[#0A0A0A]">{comp.name}</div>
                                  <div className="text-[11px] text-[#71717A]">{comp.domain}</div>
                                  {comp.url && (
                                    <a
                                      href={comp.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] hover:underline"
                                    >
                                      <span>Xem trang đối thủ</span>
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <ul className="space-y-1 text-[#52525B]">
                                    {comp.strengths.map((s, si) => (
                                      <li key={si}>• {s}</li>
                                    ))}
                                  </ul>
                                </td>
                                <td className="px-4 py-3 font-medium text-[#0A0A0A]">
                                  {comp.contentGapToBeat}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Suggested Keywords */}
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                      <div className="lg:col-span-8 rounded-xl border border-[#E4E4E7] bg-white overflow-hidden">
                        <div className="border-b border-[#E4E4E7] px-5 py-3.5">
                          <h3 className="text-sm font-bold text-[#0A0A0A]">
                            Bộ từ khóa SEO gợi ý ưu tiên Top 6
                          </h3>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-xs">
                            <thead className="bg-[#FAFAFA] font-semibold uppercase text-[#52525B]">
                              <tr>
                                <th className="px-4 py-2.5">Từ khóa SEO</th>
                                <th className="px-4 py-2.5">Ý định & Độ khó</th>
                                <th className="px-4 py-2.5">Tiêu đề gợi ý & Góc triển khai</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F4F4F5]">
                              {activePlan.primaryKeywords.map((kw, idx) => (
                                <tr key={idx} className="hover:bg-[#FAFAFA]">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-semibold text-[#0A0A0A]">
                                        {kw.keyword}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText(kw.keyword, 'từ khóa')}
                                        title="Sao chép từ khóa"
                                        className="text-[#71717A] hover:text-[#0A0A0A] cursor-pointer"
                                      >
                                        <Copy className="h-3 w-3" />
                                      </button>
                                    </div>
                                    <span
                                      className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                        kw.priority === 'high'
                                          ? 'bg-[#FEF2F2] text-[#DC2626]'
                                          : 'bg-[#F4F4F5] text-[#52525B]'
                                      }`}
                                    >
                                      {kw.priority === 'high' ? 'Ưu tiên cao' : 'Bổ trợ'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-[11px]">
                                    <div className="font-medium text-[#0A0A0A]">
                                      {INTENT_LABELS[kw.intent]}
                                    </div>
                                    <div className="text-[#15803D]">{kw.difficulty}</div>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="font-medium text-[#1D4ED8]">
                                      {kw.suggestedTitle}
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-[#52525B]">
                                      {kw.searchAngle}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="lg:col-span-4 space-y-4">
                        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-3 text-xs">
                          <h3 className="text-sm font-bold text-[#0A0A0A]">
                            Từ khóa đuôi dài (Dễ lên Top 6 nhanh)
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {activePlan.longTailKeywords.map((lt, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleCopyText(lt, 'từ khóa đuôi dài')}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-1.5 text-[11px] font-medium text-[#0A0A0A] hover:border-[#DC2626] cursor-pointer"
                              >
                                <span>{lt}</span>
                                <Copy className="h-3 w-3 text-[#71717A]" />
                              </button>
                            ))}
                          </div>
                        </div>

                        {activePlan.groundingSources.length > 0 && (
                          <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-2.5 text-xs">
                            <h3 className="text-sm font-bold text-[#0A0A0A]">
                              Nguồn kết quả Google Search thực tế
                            </h3>
                            <ul className="space-y-1.5">
                              {activePlan.groundingSources.slice(0, 6).map((src, idx) => (
                                <li key={idx}>
                                  <a
                                    href={src.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-start gap-1 text-[11px] text-[#1D4ED8] hover:underline"
                                  >
                                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                                    <span className="line-clamp-2">{src.title}</span>
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    title="Chưa có báo cáo phân tích đối thủ & từ khóa"
                    subtitle="Nhập từ khóa hạt giống ở biểu mẫu phía trên và bấm 'Phân tích Top 6 & Đối thủ' để nhận gợi ý từ khóa và chiến lược vượt đối thủ cùng ngách."
                  />
                )}
              </div>
            )}

            {/* TAB 3: GLOBAL CONFIG, SCHEMA & SITEMAP */}
            {activeTab === 'global' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSaveConfig}
                  className="lg:col-span-7 rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-4 text-xs"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0A0A0A]">
                    <Globe className="h-4 w-4 text-[#DC2626]" />
                    <span>Cấu hình SEO tổng thể, OpenGraph & Robots.txt</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block font-medium">Tên website (Site Name)</span>
                      <input
                        value={configDraft.siteName}
                        onChange={(e) =>
                          setConfigDraft({ ...configDraft, siteName: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-medium">Domain chính (Canonical Base URL)</span>
                      <input
                        value={configDraft.siteUrl ?? ''}
                        onChange={(e) =>
                          setConfigDraft({ ...configDraft, siteUrl: e.target.value })
                        }
                        placeholder="https://gpa-tools-ecommerce.vercel.app"
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="mb-1 block font-medium">
                      Mẫu SEO Title (%s = tên trang)
                    </span>
                    <input
                      value={configDraft.titleTemplate}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, titleTemplate: e.target.value })
                      }
                      className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium">Meta Description mặc định</span>
                      <span
                        className={`tabular-nums ${
                          configDraft.defaultDescription.length >= 120 &&
                          configDraft.defaultDescription.length <= 160
                            ? 'text-[#15803D]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {configDraft.defaultDescription.length}/160 ký tự
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      value={configDraft.defaultDescription}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, defaultDescription: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#D4D4D8] p-2.5"
                    />
                  </label>

                  <ImageInputField
                    label="Ảnh chia sẻ OpenGraph mặc định (og:image)"
                    value={configDraft.defaultOgImage ?? ''}
                    onChange={(url) => setConfigDraft({ ...configDraft, defaultOgImage: url })}
                    onErrorToast={(msg) => onToast('error', msg)}
                  />

                  {/* SERP Preview */}
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-1">
                    <div className="text-[11px] font-semibold uppercase text-[#71717A]">
                      Xem trước kết quả tìm kiếm Google (SERP Preview)
                    </div>
                    <div className="text-xs text-[#15803D]">
                      {configDraft.siteUrl || 'https://gpa-tools-ecommerce.vercel.app'}
                    </div>
                    <div className="text-base font-medium text-[#1D4ED8]">
                      {configDraft.titleTemplate.replace('%s', 'Trang chủ')}
                    </div>
                    <p className="text-xs text-[#52525B]">{configDraft.defaultDescription}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block font-medium">
                        Mã xác minh Google Search Console
                      </span>
                      <input
                        value={configDraft.googleSiteVerification ?? ''}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            googleSiteVerification: e.target.value,
                          })
                        }
                        placeholder="google-site-verification token"
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block font-medium">Hotline Schema.org</span>
                      <input
                        value={configDraft.organizationSchema?.hotline ?? '1800-6868'}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            organizationSchema: {
                              legalName:
                                configDraft.organizationSchema?.legalName || configDraft.siteName,
                              hotline: e.target.value,
                              address:
                                configDraft.organizationSchema?.address || 'TP. Hồ Chí Minh',
                              priceRange:
                                configDraft.organizationSchema?.priceRange ||
                                '250.000₫ - 25.000.000₫',
                            },
                          })
                        }
                        className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="mb-1 block font-medium">Nội dung Robots.txt</span>
                    <textarea
                      rows={4}
                      value={configDraft.robotsTxt}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, robotsTxt: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#D4D4D8] p-2.5 font-mono text-xs"
                    />
                  </label>

                  <label className="flex items-center gap-2 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={configDraft.sitemapEnabled}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, sitemapEnabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#DC2626]"
                    />
                    <span>Tự động tạo Sitemap XML cho sản phẩm, danh mục, thương hiệu & bài viết</span>
                  </label>

                  {can('seo', 'edit') && (
                    <button
                      type="submit"
                      disabled={savingConfig}
                      className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
                    >
                      {savingConfig ? 'Đang lưu...' : 'Lưu cấu hình SEO'}
                    </button>
                  )}
                </form>

                <div className="lg:col-span-5 space-y-5 text-xs">
                  {/* Schema.org JSON-LD */}
                  <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#0A0A0A]">
                        <Code2 className="h-4 w-4 text-[#DC2626]" />
                        <span>Dữ liệu có cấu trúc Schema.org (JSON-LD)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyText(orgSchemaJson, 'Schema JSON-LD')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1 font-medium hover:border-[#0A0A0A] cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Sao chép</span>
                      </button>
                    </div>
                    <pre className="max-h-60 overflow-auto rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3 font-mono text-[11px] text-[#0A0A0A]">
                      {orgSchemaJson}
                    </pre>
                  </div>

                  {/* Sitemap XML Generator */}
                  <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#0A0A0A]">
                        <FileCode className="h-4 w-4 text-[#DC2626]" />
                        <span>Trình tạo & Kiểm tra Sitemap XML</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleLoadSitemap}
                        disabled={loadingSitemap}
                        className="rounded-lg bg-[#0A0A0A] px-3 py-1.5 font-medium text-white hover:bg-[#27272A] cursor-pointer"
                      >
                        {loadingSitemap ? 'Đang tạo...' : 'Xem Sitemap XML'}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#71717A]">
                      Lần cập nhật gần nhất: {formatDateTimeVN(configDraft.lastSitemapGeneratedAt)}
                    </p>
                    {sitemapPreview && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#15803D]">
                            Tổng cộng {sitemapPreview.urlCount} URL hợp lệ
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyText(sitemapPreview.xml, 'Sitemap XML')}
                              className="inline-flex items-center gap-1 font-medium text-[#0A0A0A] hover:text-[#DC2626] cursor-pointer"
                            >
                              <Copy className="h-3 w-3" />
                              Copy
                            </button>
                            <button
                              type="button"
                              onClick={handleDownloadSitemap}
                              className="inline-flex items-center gap-1 font-medium text-[#DC2626] cursor-pointer"
                            >
                              <Download className="h-3 w-3" />
                              Tải sitemap.xml
                            </button>
                          </div>
                        </div>
                        <pre className="max-h-56 overflow-auto rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3 font-mono text-[10px] text-[#0A0A0A]">
                          {sitemapPreview.xml}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: REDIRECTS & TECHNICAL AUDIT */}
            {activeTab === 'redirects' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-6 rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-[#0A0A0A]">
                    Chuyển hướng Redirect 301 / 302 (Giữ thứ hạng SEO khi đổi URL)
                  </h3>
                  {can('seo', 'create') && (
                    <form onSubmit={handleAddRedirect} className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          placeholder="/duong-dan-cu"
                          value={redirectForm.fromPath}
                          onChange={(e) =>
                            setRedirectForm({ ...redirectForm, fromPath: e.target.value })
                          }
                          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5"
                        />
                        <input
                          required
                          placeholder="/duong-dan-moi"
                          value={redirectForm.toPath}
                          onChange={(e) =>
                            setRedirectForm({ ...redirectForm, toPath: e.target.value })
                          }
                          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5"
                        />
                      </div>
                      <div className="flex gap-2">
                        <select
                          value={redirectForm.statusCode}
                          onChange={(e) =>
                            setRedirectForm({
                              ...redirectForm,
                              statusCode: Number(e.target.value) as 301 | 302,
                            })
                          }
                          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5"
                        >
                          <option value={301}>301 (Chuyển hướng vĩnh viễn)</option>
                          <option value={302}>302 (Chuyển hướng tạm thời)</option>
                        </select>
                        <button
                          type="submit"
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#0A0A0A] px-3 font-medium text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Thêm Redirect
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="divide-y divide-[#F4F4F5]">
                    {data.redirects.map((r) => (
                      <div key={r.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <span className="mr-2 rounded bg-[#F4F4F5] px-1.5 py-0.5 font-semibold">
                            {r.statusCode}
                          </span>
                          <span>{r.fromPath}</span> → <strong>{r.toPath}</strong>
                        </div>
                        {can('seo', 'delete') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRedirect(r.id)}
                            className="text-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-3 text-xs">
                  <h3 className="text-sm font-bold text-[#0A0A0A]">
                    Báo cáo lỗi kỹ thuật SEO toàn website
                  </h3>
                  {data.audit.duplicateTitles.length === 0 &&
                  data.audit.missingDescriptions.length === 0 &&
                  data.audit.missingImageAlt.length === 0 &&
                  data.audit.invalidSlugs.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-lg bg-[#F0FDF4] p-3 text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        Không phát hiện lỗi trùng tiêu đề, thiếu mô tả, thiếu Alt ảnh hoặc slug sai
                        chuẩn.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {data.audit.duplicateTitles.map((d, idx) => (
                        <div
                          key={`dup-${idx}`}
                          className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[#B45309]"
                        >
                          <div className="font-semibold">
                            Trùng SEO Title: &ldquo;{d.title}&rdquo;
                          </div>
                          <div className="mt-0.5 text-[11px]">Ảnh hưởng: {d.targets.join(', ')}</div>
                        </div>
                      ))}

                      {data.audit.missingDescriptions.map((m) => (
                        <div
                          key={`desc-${m.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[#B45309]"
                        >
                          <div>
                            <span className="font-semibold">Thiếu Meta Description:</span> {m.name}{' '}
                            ({m.type})
                          </div>
                          <button
                            type="button"
                            onClick={() => openEntityById(m.id)}
                            className="shrink-0 rounded bg-[#0A0A0A] px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                          >
                            Sửa ngay
                          </button>
                        </div>
                      ))}

                      {data.audit.missingImageAlt.map((a) => (
                        <div
                          key={`alt-${a.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[#B45309]"
                        >
                          <div>
                            <span className="font-semibold">Thiếu thẻ Alt ảnh:</span> {a.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => openEntityById(a.id)}
                            className="shrink-0 rounded bg-[#0A0A0A] px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                          >
                            Sửa ngay
                          </button>
                        </div>
                      ))}

                      {data.audit.invalidSlugs.map((s) => (
                        <div
                          key={`slug-${s.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-[#DC2626]"
                        >
                          <div>
                            <span className="font-semibold">Slug sai chuẩn:</span> {s.name} (
                            {s.slug})
                          </div>
                          <button
                            type="button"
                            onClick={() => openEntityById(s.id)}
                            className="shrink-0 rounded bg-[#0A0A0A] px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                          >
                            Sửa ngay
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )
      )}

      {/* MODAL: LIVE SEO TUNER FOR ENTITY */}
      {editingEntity && seoDraft && liveChecks && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => {
            setEditingEntity(null);
            setSeoDraft(null);
          }}
        >
          <form
            onSubmit={handleSaveEntitySeo}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F4F5] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                      ENTITY_TYPE_LABELS[editingEntity.entityType].badgeClass
                    }`}
                  >
                    {ENTITY_TYPE_LABELS[editingEntity.entityType].label}
                  </span>
                  <h2 className="text-base font-bold text-[#0A0A0A]">{editingEntity.name}</h2>
                </div>
                <p className="mt-0.5 text-[11px] text-[#71717A]">{editingEntity.urlPath}</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1.5 text-right">
                  <div className="text-[10px] uppercase text-[#71717A]">Điểm chuẩn Top 6</div>
                  <div
                    className={`text-sm font-bold tabular-nums ${
                      liveChecks.score >= 85
                        ? 'text-[#15803D]'
                        : liveChecks.score >= 60
                          ? 'text-[#B45309]'
                          : 'text-[#DC2626]'
                    }`}
                  >
                    {liveChecks.score}/100
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntity(null);
                    setSeoDraft(null);
                  }}
                  className="cursor-pointer"
                >
                  <X className="h-5 w-5 text-[#71717A]" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: Editable Fields */}
              <div className="lg:col-span-7 space-y-3.5">
                <label className="block">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-medium">SEO Title (Chuẩn Top 6: 35–60 ký tự) *</span>
                    <span
                      className={`tabular-nums font-semibold ${
                        liveChecks.titleLengthOk ? 'text-[#15803D]' : 'text-[#B45309]'
                      }`}
                    >
                      {seoDraft.seoTitle.length}/60
                    </span>
                  </div>
                  <input
                    required
                    value={seoDraft.seoTitle}
                    onChange={(e) =>
                      setSeoDraft({
                        ...seoDraft,
                        seoTitle: e.target.value,
                        ogTitle: seoDraft.ogTitle || e.target.value,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-medium">
                      Meta Description (Chuẩn Top 6: 120–160 ký tự)
                    </span>
                    <span
                      className={`tabular-nums font-semibold ${
                        liveChecks.metaDescLengthOk ? 'text-[#15803D]' : 'text-[#B45309]'
                      }`}
                    >
                      {seoDraft.metaDescription.length}/160
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={seoDraft.metaDescription}
                    onChange={(e) =>
                      setSeoDraft({
                        ...seoDraft,
                        metaDescription: e.target.value,
                        ogDescription: seoDraft.ogDescription || e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[#D4D4D8] p-2.5"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium">Đường dẫn Slug *</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSeoDraft({
                            ...seoDraft,
                            slug: toSlug(seoDraft.focusKeywords[0] || editingEntity.name),
                          })
                        }
                        className="text-[11px] font-medium text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Tạo slug chuẩn
                      </button>
                    </div>
                    <input
                      required
                      value={seoDraft.slug}
                      onChange={(e) => setSeoDraft({ ...seoDraft, slug: e.target.value })}
                      className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3 font-mono"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-medium">Canonical URL</span>
                    <input
                      value={seoDraft.canonicalUrl}
                      onChange={(e) => setSeoDraft({ ...seoDraft, canonicalUrl: e.target.value })}
                      className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3 font-mono"
                    />
                  </label>
                </div>

                {/* Focus Keywords */}
                <div className="space-y-1.5">
                  <span className="block font-medium">
                    Từ khóa mục tiêu (Focus Keywords — từ khóa đầu tiên là từ khóa chính)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {seoDraft.focusKeywords.map((kw, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                          idx === 0
                            ? 'bg-[#DC2626] text-white'
                            : 'border border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A]'
                        }`}
                      >
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSeoDraft({
                              ...seoDraft,
                              focusKeywords: seoDraft.focusKeywords.filter((_, i) => i !== idx),
                            })
                          }
                          className="cursor-pointer opacity-80 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddFocusKeyword();
                        }
                      }}
                      placeholder="Nhập từ khóa SEO mới và bấm Thêm..."
                      className="h-8 flex-1 rounded-lg border border-[#D4D4D8] px-3"
                    />
                    <button
                      type="button"
                      onClick={handleAddFocusKeyword}
                      className="rounded-lg border border-[#D4D4D8] px-3 font-medium hover:border-[#0A0A0A] cursor-pointer"
                    >
                      Thêm
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-medium">Thẻ Alt ảnh sản phẩm / trang</span>
                    <input
                      value={seoDraft.imageAlt}
                      onChange={(e) => setSeoDraft({ ...seoDraft, imageAlt: e.target.value })}
                      className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-medium">Meta Robots & Schema</span>
                    <div className="flex gap-2">
                      <select
                        value={seoDraft.metaRobots}
                        onChange={(e) =>
                          setSeoDraft({
                            ...seoDraft,
                            metaRobots: e.target.value as SeoFields['metaRobots'],
                          })
                        }
                        className="h-9 flex-1 rounded-lg border border-[#D4D4D8] px-2"
                      >
                        <option value="index,follow">index,follow</option>
                        <option value="noindex,follow">noindex,follow</option>
                        <option value="noindex,nofollow">noindex,nofollow</option>
                      </select>
                      <select
                        value={seoDraft.schemaType}
                        onChange={(e) =>
                          setSeoDraft({
                            ...seoDraft,
                            schemaType: e.target.value as SeoFields['schemaType'],
                          })
                        }
                        className="h-9 w-32 rounded-lg border border-[#D4D4D8] px-2"
                      >
                        <option value="Product">Product</option>
                        <option value="CollectionPage">CollectionPage</option>
                        <option value="Article">Article</option>
                        <option value="WebPage">WebPage</option>
                      </select>
                    </div>
                  </label>
                </div>

                <ImageInputField
                  label="Ảnh OpenGraph chia sẻ (og:image)"
                  value={seoDraft.ogImage}
                  onChange={(url) => setSeoDraft({ ...seoDraft, ogImage: url })}
                  onErrorToast={(msg) => onToast('error', msg)}
                />
              </div>

              {/* Right: Live SERP Preview + Top 6 Checklist */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase text-[#71717A]">
                      Xem trước Google SERP
                    </span>
                    <div className="flex gap-1 rounded-lg border border-[#E4E4E7] bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setSerpMode('desktop')}
                        className={`rounded px-2 py-1 cursor-pointer ${
                          serpMode === 'desktop' ? 'bg-[#0A0A0A] text-white' : 'text-[#71717A]'
                        }`}
                      >
                        <Monitor className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSerpMode('mobile')}
                        className={`rounded px-2 py-1 cursor-pointer ${
                          serpMode === 'mobile' ? 'bg-[#0A0A0A] text-white' : 'text-[#71717A]'
                        }`}
                      >
                        <Smartphone className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div
                    className={`rounded-lg border border-[#E4E4E7] bg-white p-3.5 space-y-1 ${
                      serpMode === 'mobile' ? 'max-w-[320px]' : ''
                    }`}
                  >
                    <div className="truncate text-[11px] text-[#15803D]">
                      {(configDraft?.siteUrl || 'https://gpa-tools-ecommerce.vercel.app').replace(
                        /\/+$/,
                        ''
                      )}
                      /{seoDraft.slug}
                    </div>
                    <div className="text-sm font-semibold leading-snug text-[#1D4ED8]">
                      {seoDraft.seoTitle || editingEntity.name}
                    </div>
                    <p className="text-xs leading-relaxed text-[#52525B]">
                      {seoDraft.metaDescription ||
                        'Chưa có mô tả Meta Description. Hãy bổ sung 120–160 ký tự chứa từ khóa chính.'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase text-[#0A0A0A]">
                    Bảng kiểm tra chuẩn Top 1–6 (Cập nhật trực tiếp)
                  </div>
                  <div className="space-y-1.5">
                    {[
                      {
                        ok: liveChecks.titleLengthOk,
                        label: 'SEO Title đạt 30–65 ký tự tối ưu hiển thị',
                      },
                      {
                        ok: liveChecks.metaDescLengthOk,
                        label: 'Meta Description đạt 110–165 ký tự thu hút nhấp chuột',
                      },
                      {
                        ok: liveChecks.hasFocusKeywords,
                        label: 'Có ít nhất 2 từ khóa SEO mục tiêu',
                      },
                      {
                        ok: liveChecks.keywordInTitle,
                        label: 'Từ khóa chính xuất hiện trong SEO Title',
                      },
                      {
                        ok: liveChecks.keywordInSlug,
                        label: 'URL Slug không dấu, chứa từ khóa chuẩn SEO',
                      },
                      {
                        ok: liveChecks.hasImageAlt,
                        label: 'Có thẻ Alt mô tả ảnh cho Google Image',
                      },
                      {
                        ok: liveChecks.hasOpenGraph,
                        label: 'Đủ thẻ OpenGraph (og:title, og:description)',
                      },
                    ].map((chk, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[11px]">
                        {chk.ok ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                        )}
                        <span className={chk.ok ? 'text-[#0A0A0A]' : 'text-[#B45309]'}>
                          {chk.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleJumpToResearch(editingEntity)}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 font-semibold text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Gợi ý từ khóa & Quét đối thủ cho trang này</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#F4F4F5] pt-3">
              <button
                type="button"
                onClick={() => {
                  setEditingEntity(null);
                  setSeoDraft(null);
                }}
                className="rounded-lg border border-[#D4D4D8] px-4 py-2 cursor-pointer"
              >
                Hủy
              </button>
              {can('seo', 'edit') && (
                <button
                  type="submit"
                  disabled={savingEntity}
                  className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
                >
                  {savingEntity ? 'Đang lưu...' : 'Lưu tinh chỉnh SEO'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
