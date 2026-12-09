/**
 * @file src/components/catalog/CategoryMegaMenu.tsx
 * @description Cột danh mục 12 nhóm ngành hàng chuẩn theo bản vẽ mẫu + tính năng Mega-Menu kiểu CellphoneS:
 * - Rê chuột vào từng mục bên trái sẽ xổ ra ngay bảng Mega-Menu chi tiết trực quan bên phải.
 * - Nếu nhấn (click) vào 1 danh mục (ví dụ "Dụng cụ cầm tay"), bảng Mega-Menu sẽ giữ mở để xem trọn vẹn
 *   tất cả menu con (mỗi mục đều có icon/hình ảnh hiển thị), thumbnail thương hiệu và sản phẩm liên quan.
 * - Trên điện thoại / máy tính bảng, tự động chuyển thành thanh chọn chạm tay dễ thao tác.
 * [FE-10] Purpose: Displays the category tree, subcategories, brands, and related products.
 * Related: HeroShowcase.tsx, data/categories.ts, data/products.ts, BrandThumb.tsx.
*/

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Disc,
  Droplets,
  Flame,
  Gauge,
  Hammer,
  HardHat,
  Layers,
  Ruler,
  Store,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { STORE_CATEGORIES } from '../../data/categories';
import { STORE_PRODUCTS } from '../../data/products';
import { CategoryNode, FilterState, Product, VisualKind } from '../../types/store';
import { formatVND } from '../../utils/formatters';
import { getBrandUrl, getCategoryUrl, getProductUrl } from '../../utils/seoUrls';
import { BrandThumb } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-10-S01] Purpose: Defines the props contract for category mega menu.
 * Related: HeroShowcase.tsx, data/categories.ts, data/products.ts, BrandThumb.tsx.
 * File: src/components/catalog/CategoryMegaMenu.tsx.
 */
interface CategoryMegaMenuProps {
  activeCategoryId: string;
  onSelectFilter: (partial: Partial<FilterState>) => void;
  onSelectProduct: (product: Product) => void;
  onSelectBrand: (brand: string) => void;
  suppressHoverUntilExit: boolean;
  onHoverSuppressionEnd: () => void;
}

/** Ánh xạ icon đặc trưng cho từng trong 12 nhóm danh mục & menu con */
function CategoryIcon({
  kind,
  categoryId,
  className = 'h-4 w-4',
}: {
  kind: VisualKind;
  categoryId?: string;
  className?: string;
}) {
  if (categoryId === 'mua-sam-theo-thuong-hieu' || kind === 'brand') {
    return <Store className={className} aria-hidden="true" />;
  }
  if (categoryId === 'dung-cu-dung-dien') {
    return <Zap className={className} aria-hidden="true" />;
  }
  if (categoryId === 'may-can-bang-laser') {
    return <Crosshair className={className} aria-hidden="true" />;
  }
  switch (kind) {
    case 'drill':
      return <Hammer className={className} aria-hidden="true" />;
    case 'grinder':
      return <Disc className={className} aria-hidden="true" />;
    case 'saw':
      return <Disc className={className} aria-hidden="true" />;
    case 'laser':
      return <Ruler className={className} aria-hidden="true" />;
    case 'washer':
      return <Droplets className={className} aria-hidden="true" />;
    case 'compressor':
      return <Wind className={className} aria-hidden="true" />;
    case 'handtools':
      return <Wrench className={className} aria-hidden="true" />;
    case 'welder':
      return <Flame className={className} aria-hidden="true" />;
    case 'generator':
      return <Gauge className={className} aria-hidden="true" />;
    case 'ladder':
      return <Layers className={className} aria-hidden="true" />;
    case 'safety':
      return <HardHat className={className} aria-hidden="true" />;
    default:
      return <BatteryCharging className={className} aria-hidden="true" />;
  }
}

/** Chuyển đổi khoảng giá thành khóa bộ lọc chuẩn */
function mapBracketToPriceRange(min: number, max: number | null): FilterState['priceRange'] {
  if (min === 0 && max === 1000000) return 'under-1m';
  if (min === 1000000 && max === 3000000) return '1m-3m';
  if (min === 3000000 && max === 6000000) return '3m-6m';
  if (min >= 6000000) return 'over-6m';
  return 'all';
}

/**
 * [FE-10-S02] Purpose: Renders the category mega menu interface and connects its props to storefront behavior.
 * Related: HeroShowcase.tsx, data/categories.ts, data/products.ts, BrandThumb.tsx.
 * File: src/components/catalog/CategoryMegaMenu.tsx.
 */
export const CategoryMegaMenu: React.FC<CategoryMegaMenuProps> = ({
  activeCategoryId,
  onSelectFilter,
  onSelectProduct,
  onSelectBrand,
  suppressHoverUntilExit,
  onHoverSuppressionEnd,
}) => {
  const [hoveredCategory, setHoveredCategory] = useState<CategoryNode | null>(null);
  const [pinnedCategory, setPinnedCategory] = useState<CategoryNode | null>(null);
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(null);
  const [hoverSuppressed, setHoverSuppressed] = useState(suppressHoverUntilExit);
  const hoverCloseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (suppressHoverUntilExit) setHoverSuppressed(true);
  }, [suppressHoverUntilExit]);

  useEffect(
    () => () => {
      if (hoverCloseTimerRef.current !== null) {
        window.clearTimeout(hoverCloseTimerRef.current);
      }
    },
    []
  );

  const cancelHoverClose = () => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const scheduleHoverClose = () => {
    cancelHoverClose();
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setHoveredCategory(null);
      setPinnedCategory(null);
      if (hoverSuppressed) {
        setHoverSuppressed(false);
        onHoverSuppressionEnd();
      }
      hoverCloseTimerRef.current = null;
    }, 350);
  };

  const visiblePanelCategory = pinnedCategory ?? hoveredCategory;

  const handleAction = (partial: Partial<FilterState>) => {
    setHoveredCategory(null);
    setPinnedCategory(null);
    setMobileExpandedId(null);
    onSelectFilter(partial);
  };

  const handlePickProduct = (product: Product) => {
    setHoveredCategory(null);
    setPinnedCategory(null);
    setMobileExpandedId(null);
    onSelectProduct(product);
  };

  const handlePickBrand = (brand: string) => {
    setHoveredCategory(null);
    setPinnedCategory(null);
    setMobileExpandedId(null);
    onSelectBrand(brand);
  };

  const mobileActiveCategory = STORE_CATEGORIES.find((c) => c.id === mobileExpandedId) ?? null;
  const relatedProducts = useMemo(() => {
    if (!visiblePanelCategory || visiblePanelCategory.id === 'mua-sam-theo-thuong-hieu') return [];
    return STORE_PRODUCTS.filter((product) => product.categoryId === visiblePanelCategory.id).slice(0, 3);
  }, [visiblePanelCategory]);
  const mobileRelatedProducts = useMemo(() => {
    if (!mobileActiveCategory || mobileActiveCategory.id === 'mua-sam-theo-thuong-hieu') return [];
    return STORE_PRODUCTS.filter((product) => product.categoryId === mobileActiveCategory.id).slice(0, 3);
  }, [mobileActiveCategory]);

  return (
    <div
      id="danh-muc"
      className="relative h-full"
      onMouseEnter={cancelHoverClose}
      onMouseLeave={scheduleHoverClose}
    >
      {/* Phiên bản Desktop: Cột danh mục 12 nhóm bên trái theo đúng bản vẽ mẫu */}
      <div className="hidden h-full flex-col rounded-xl border border-[#E4E4E7] bg-white p-1.5 lg:flex">
        <ul className="flex flex-1 flex-col" role="menu" aria-label="12 danh mục sản phẩm">
          {STORE_CATEGORIES.map((category) => {
            const isHovered = visiblePanelCategory?.id === category.id;
            const isSelected = activeCategoryId === category.id;
            return (
              <li
                key={category.id}
                className="flex-1"
                onMouseEnter={() => {
                  cancelHoverClose();
                  if (hoverSuppressed) return;
                  if (!pinnedCategory) {
                    setHoveredCategory(category);
                  } else {
                    setPinnedCategory(category);
                  }
                }}
                role="none"
              >
                <button
                  type="button"
                  role="menuitem"
                  aria-expanded={isHovered}
                  onFocus={() => {
                    cancelHoverClose();
                    if (!hoverSuppressed) setHoveredCategory(category);
                  }}
                  onClick={() => {
                    // Nhấn vào 1 mục danh mục sẽ giữ mở toàn bộ menu con trực quan (đóng nếu nhấn lại)
                    setPinnedCategory((prev) =>
                      prev?.id === category.id ? null : category
                    );
                  }}
                  className={`flex h-full w-full min-h-[32px] items-center justify-between gap-2 rounded-lg px-2.5 py-1 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                    isHovered || isSelected
                      ? 'bg-[#FEF2F2] text-[#DC2626]'
                      : 'text-[#171717] hover:bg-[#F4F4F5]'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <CategoryIcon
                      kind={category.visualKind}
                      categoryId={category.id}
                      className={`h-4 w-4 shrink-0 ${
                        isHovered || isSelected ? 'text-[#DC2626]' : 'text-[#52525B]'
                      }`}
                    />
                    <span className="truncate">{category.name}</span>
                  </span>
                  <ChevronRight
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                      isHovered ? 'translate-x-0.5 text-[#DC2626]' : 'text-[#A1A1AA]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Bảng Mega-Menu xổ ngang phủ sang khu vực Hero Banner khi rê chuột hoặc click trên Desktop */}
      {visiblePanelCategory && (
        <div
          role="region"
          aria-label={`Chi tiết danh mục ${visiblePanelCategory.name}`}
          className="absolute inset-y-0 left-full z-30 hidden pl-3 transition-opacity duration-200 lg:block"
          onMouseEnter={cancelHoverClose}
          onMouseLeave={scheduleHoverClose}
        >
          <div className="h-full w-[700px] overflow-y-auto rounded-xl border border-[#E4E4E7] bg-white p-5 shadow-2xl xl:w-[960px] xl:p-6">
            {/* Tiêu đề danh mục + Nút Xem tất cả & Đóng (khi đang ghim) */}
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <CategoryIcon
                    kind={visiblePanelCategory.visualKind}
                    categoryId={visiblePanelCategory.id}
                    className="h-5 w-5 text-[#DC2626]"
                  />
                  <h3 className="text-lg font-bold text-[#0A0A0A]">
                    {visiblePanelCategory.name}
                  </h3>
                </div>
                <p className="mt-0.5 text-sm text-[#52525B]">{visiblePanelCategory.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={
                    visiblePanelCategory.id === 'mua-sam-theo-thuong-hieu'
                      ? '/mua-sam-theo-thuong-hieu'
                      : getCategoryUrl(visiblePanelCategory.id)
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    if (visiblePanelCategory.id === 'mua-sam-theo-thuong-hieu') {
                      handlePickBrand('all');
                    } else {
                      handleAction({ categoryId: visiblePanelCategory.id });
                    }
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
                >
                  <span>
                    {visiblePanelCategory.id === 'mua-sam-theo-thuong-hieu'
                      ? 'Xem tất cả thương hiệu'
                      : 'Xem tất cả sản phẩm'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                {pinnedCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setPinnedCategory(null);
                      setHoveredCategory(null);
                    }}
                    aria-label="Đóng bảng danh mục"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#27272A] hover:bg-[#F4F4F5] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Thân bảng Mega-Menu: Mọi mục menu con đều có icon hình ảnh trực quan */}
            <div
              className={`mt-4 grid gap-5 ${
                visiblePanelCategory.id === 'mua-sam-theo-thuong-hieu'
                  ? 'grid-cols-9'
                  : 'grid-cols-12'
              }`}
            >
              {/* Cột 1–5: Các nhóm sản phẩm con có icon hình ảnh từng dòng */}
              <div className="col-span-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {visiblePanelCategory.subGroups.map((group) => (
                  <div key={group.title} className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                      {group.title}
                    </h4>
                    <ul className="space-y-1.5">
                      {group.items.map((item) => (
                        <li key={item.label}>
                          <a
                            href={
                              visiblePanelCategory.id === 'mua-sam-theo-thuong-hieu' && item.keyword
                                ? getBrandUrl(item.keyword)
                                : getCategoryUrl(visiblePanelCategory.id, item.subCategory)
                            }
                            onClick={(e) => {
                              e.preventDefault();
                              if (
                                visiblePanelCategory.id === 'mua-sam-theo-thuong-hieu' &&
                                item.keyword
                              ) {
                                handlePickBrand(item.keyword);
                              } else {
                                handleAction({
                                  categoryId: visiblePanelCategory.id,
                                  subCategory: item.subCategory ?? '',
                                  searchQuery: item.keyword ?? '',
                                });
                              }
                            }}
                            className="group flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left text-[13px] font-medium text-[#171717] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors cursor-pointer"
                          >
                            {/* Icon hình ảnh nhỏ đi kèm từng mục menu con */}
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E4E4E7] bg-[#FAFAFA] text-[#0A0A0A] group-hover:border-[#DC2626] group-hover:text-[#DC2626]">
                              <CategoryIcon
                                kind={item.visualKind ?? visiblePanelCategory.visualKind}
                                className="h-3.5 w-3.5"
                              />
                            </span>
                            <span className="leading-snug">{item.label}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Cột 6–9: Lưới Thumbnail Thương hiệu chính hãng */}
              <div className="col-span-4 space-y-2.5 border-l border-[#F4F4F5] pl-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                  Thương hiệu nổi bật
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {visiblePanelCategory.featuredBrands.map((brand) => (
                    <BrandThumb
                      key={brand}
                      brand={brand}
                      onClick={() => handlePickBrand(brand)}
                    />
                  ))}
                </div>
              </div>

              {visiblePanelCategory.id !== 'mua-sam-theo-thuong-hieu' && (
                <div className="col-span-3 space-y-2.5 border-l border-[#F4F4F5] pl-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    Chọn theo mức giá
                  </h4>
                  <ul className="space-y-1.5">
                    {visiblePanelCategory.priceBrackets.map((bracket) => (
                      <li key={bracket.label}>
                        <button
                          type="button"
                          onClick={() =>
                            handleAction({
                              categoryId: visiblePanelCategory.id,
                              priceRange: mapBracketToPriceRange(bracket.min, bracket.max),
                            })
                          }
                          className="flex w-full items-center justify-between rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-left text-xs font-semibold text-[#0A0A0A] hover:border-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors cursor-pointer"
                        >
                          <span>{bracket.label}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {visiblePanelCategory.id !== 'mua-sam-theo-thuong-hieu' &&
              relatedProducts.length > 0 && (
                <div className="mt-5 border-t border-[#E4E4E7] pt-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                      Sản phẩm liên quan trong nhóm {visiblePanelCategory.shortName}
                    </h4>
                    <a
                      href={getCategoryUrl(visiblePanelCategory.id)}
                      onClick={(event) => {
                        event.preventDefault();
                        handleAction({ categoryId: visiblePanelCategory.id });
                      }}
                      className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                    >
                      Xem tất cả →
                    </a>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {relatedProducts.map((product) => (
                      <a
                        key={product.id}
                        href={getProductUrl(product)}
                        onClick={(event) => {
                          event.preventDefault();
                          handlePickProduct(product);
                        }}
                        className="group flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-2.5 text-left transition-all hover:border-[#DC2626] hover:bg-white hover:shadow-sm cursor-pointer"
                      >
                        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-white">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            visualKind={product.visualKind}
                            brand={product.brand}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-semibold uppercase text-[#52525B]">
                            {product.brand}
                          </div>
                          <div className="line-clamp-2 text-xs font-semibold leading-snug text-[#0A0A0A] group-hover:text-[#DC2626]">
                            {product.name}
                          </div>
                          <div className="mt-1 font-mono text-xs font-bold text-[#DC2626] tabular-nums">
                            {formatVND(product.price)}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* Phiên bản Mobile & Tablet (< lg): Thanh trượt danh mục chạm tay + bảng mở rộng kèm icon & thumbnail */}
      <div className="space-y-2.5 lg:hidden">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleAction({ categoryId: 'all' })}
            className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              activeCategoryId === 'all' && !mobileExpandedId
                ? 'border-[#DC2626] bg-[#DC2626] text-white'
                : 'border-[#E4E4E7] bg-white text-[#0A0A0A]'
            }`}
          >
            Tất cả
          </button>
          {STORE_CATEGORIES.map((category) => {
            const isActive = activeCategoryId === category.id || mobileExpandedId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-expanded={mobileExpandedId === category.id}
                onClick={() =>
                  setMobileExpandedId((prev) => (prev === category.id ? null : category.id))
                }
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                    : 'border-[#E4E4E7] bg-white text-[#0A0A0A]'
                }`}
              >
                <CategoryIcon
                  kind={category.visualKind}
                  categoryId={category.id}
                  className="h-4 w-4 shrink-0"
                />
                <span>{category.shortName}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    mobileExpandedId === category.id ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Bảng con trực quan cho màn hình cảm ứng (Mobile/Tablet) */}
        {mobileActiveCategory && (
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0A0A0A]">{mobileActiveCategory.name}</h3>
                <p className="text-xs text-[#52525B]">{mobileActiveCategory.description}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (mobileActiveCategory.id === 'mua-sam-theo-thuong-hieu') {
                    handlePickBrand('all');
                  } else {
                    handleAction({ categoryId: mobileActiveCategory.id });
                  }
                }}
                className="min-h-[40px] rounded-lg bg-[#DC2626] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                {mobileActiveCategory.id === 'mua-sam-theo-thuong-hieu'
                  ? 'Xem tất cả thương hiệu'
                  : 'Xem tất cả'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {mobileActiveCategory.subGroups.map((group) => (
                <div key={group.title} className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    {group.title}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          if (
                            mobileActiveCategory.id === 'mua-sam-theo-thuong-hieu' &&
                            item.keyword
                          ) {
                            handlePickBrand(item.keyword);
                          } else {
                            handleAction({
                              categoryId: mobileActiveCategory.id,
                              subCategory: item.subCategory ?? '',
                              searchQuery: item.keyword ?? '',
                            });
                          }
                        }}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1.5 text-left text-xs font-medium text-[#0A0A0A] hover:border-[#DC2626] hover:text-[#DC2626]"
                      >
                        <CategoryIcon
                          kind={item.visualKind ?? mobileActiveCategory.visualKind}
                          className="h-3.5 w-3.5 text-[#DC2626]"
                        />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#E4E4E7] pt-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                Thương hiệu nổi bật
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {mobileActiveCategory.featuredBrands.map((brand) => (
                  <BrandThumb
                    key={brand}
                    brand={brand}
                    compact
                    onClick={() => handlePickBrand(brand)}
                  />
                ))}
              </div>
            </div>

            {mobileActiveCategory.id !== 'mua-sam-theo-thuong-hieu' &&
              mobileRelatedProducts.length > 0 && (
                <div className="space-y-2 border-t border-[#E4E4E7] pt-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    Sản phẩm liên quan
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {mobileRelatedProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handlePickProduct(product)}
                        className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-2.5 text-left"
                      >
                        <div className="h-14 w-18 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-white">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            visualKind={product.visualKind}
                            brand={product.brand}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="line-clamp-2 text-xs font-semibold text-[#0A0A0A]">
                            {product.name}
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-bold text-[#DC2626] tabular-nums">
                            {formatVND(product.price)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
};
