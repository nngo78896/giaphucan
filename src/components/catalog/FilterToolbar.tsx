/**
 * @file frontend/src/components/catalog/FilterToolbar.tsx
 * Chức năng: Thanh bộ lọc trang sản phẩm gồm danh mục con, thương hiệu, mức giá nhập tay, sắp xếp, chế độ xem và yêu thích.
 * Liên quan: frontend/src/components/catalog/CategoryExplorerPage.tsx, frontend/src/types/store.ts, frontend/src/hooks/useStoreState.ts, frontend/src/components/common/BrandThumb.tsx.
 * Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Heart,
  LayoutGrid,
  List,
  RotateCcw,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import { STORE_CATEGORIES } from '../../data/categories';
import { CATALOG_MAX_PRICE, getPriceBoundsForRange } from '../../hooks/useStoreState';
import { FilterState } from '../../types/store';
import { formatVND } from '../../utils/formatters';
import { BrandLogoMark, getBrandMeta } from '../common/BrandThumb';

/**
 * Chức năng: Khai báo kiểu props cho thanh bộ lọc `FilterToolbar` (đã loại bỏ `easyReadMode`/`onToggleEasyRead` sau khi xóa phần chọn cỡ chữ).
 * Liên quan: frontend/src/components/catalog/CategoryExplorerPage.tsx.
 * Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
 */
interface FilterToolbarProps {
  filters: FilterState;
  availableBrands: string[];
  totalResults: number;
  viewMode: 'grid' | 'list';
  favoriteCount: number;
  arrivalKey?: number;
  headingTitle?: string;
  sectionIdOverride?: string;
  maxPriceLimit?: number;
  hasExtraActiveFilters?: boolean;
  ignoreSubCategoryFilter?: boolean;
  availableSubCategories?: string[];
  selectedSubCategory?: string;
  onSelectSubCategory?: (subCategory: string) => void;
  quickFilterSlot?: React.ReactNode;
  extraFilterSlot?: React.ReactNode;
  onChangeViewMode: (mode: 'grid' | 'list') => void;
  onOpenFavorites: () => void;
  onChangeFilter: (updater: (prev: FilterState) => FilterState) => void;
  onResetFilters: () => void;
}

/**
 * Chức năng: Giới hạn số tiền nhập tay tối đa hợp lệ (1 tỷ đồng) để tránh nhập số quá lớn vô nghĩa.
 * Liên quan: Hàm `sanitizeCurrencyInput` trong `FilterToolbar`.
 * Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
 */
const MAX_MANUAL_PRICE = 1_000_000_000;

/**
 * Chức năng: Làm sạch chuỗi người dùng nhập vào ô số tiền, loại bỏ hoàn toàn dấu âm, chữ cái, dấu câu hoặc ký tự vô nghĩa.
 * Liên quan: Hai ô nhập "Từ (₫)" và "Đến (₫)" trong `FilterToolbar`.
 * Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
 */
function sanitizeCurrencyInput(raw: string): {
  digits: string;
  numericValue: number | null;
  hadInvalidChars: boolean;
} {
  const digitsOnly = raw.replace(/\D+/g, '');
  const hadInvalidChars = digitsOnly !== raw;
  if (!digitsOnly) {
    return { digits: '', numericValue: null, hadInvalidChars };
  }
  const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '');
  const parsed = Math.min(MAX_MANUAL_PRICE, Number.parseInt(normalizedDigits, 10));
  return {
    digits: String(parsed),
    numericValue: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
    hadInvalidChars,
  };
}

/**
 * Chức năng: Component thanh bộ lọc trang sản phẩm với chọn danh mục con, hãng, giá nhập tay và sắp xếp.
 * Liên quan: frontend/src/components/catalog/CategoryExplorerPage.tsx.
 * Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
 */
export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  filters,
  availableBrands,
  totalResults,
  viewMode,
  favoriteCount,
  arrivalKey = 0,
  headingTitle,
  sectionIdOverride,
  maxPriceLimit = CATALOG_MAX_PRICE,
  hasExtraActiveFilters = false,
  ignoreSubCategoryFilter = false,
  availableSubCategories = [],
  selectedSubCategory,
  onSelectSubCategory,
  quickFilterSlot,
  extraFilterSlot,
  onChangeViewMode,
  onOpenFavorites,
  onChangeFilter,
  onResetFilters,
}) => {
  // Chức năng: Quản lý dropdown thương hiệu, giá tối đa đang nhập và thông báo kiểm tra đầu vào.
  // Liên quan: `sanitizeCurrencyInput`, `onChangeFilter` và vùng lọc giá bên dưới.
  // Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [maxPriceText, setMaxPriceText] = useState(() =>
    filters.priceRange === 'custom' && filters.maxPrice < maxPriceLimit
      ? String(filters.maxPrice)
      : ''
  );
  const [priceInputNotice, setPriceInputNotice] = useState<string | null>(null);
  const brandDropdownRef = useRef<HTMLDivElement | null>(null);

  const effectiveMaxLimit = Math.max(maxPriceLimit, 1_000_000);

  // Chức năng: Đồng bộ giá tối đa đang nhập khi người dùng chọn mốc giá hoặc nhấn Xóa lọc.
  // Liên quan: `filters.maxPrice`, `filters.priceRange`.
  // Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
  useEffect(() => {
    setMaxPriceText(
      filters.priceRange === 'custom' && filters.maxPrice < effectiveMaxLimit
        ? String(filters.maxPrice)
        : ''
    );
  }, [filters.maxPrice, filters.priceRange, effectiveMaxLimit]);

  // Chức năng: Đóng menu thương hiệu khi nhấp ra ngoài hoặc nhấn Escape.
  // Liên quan: `brandDropdownRef`, state `brandMenuOpen`.
  // Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
  useEffect(() => {
    if (!brandMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (brandDropdownRef.current && !brandDropdownRef.current.contains(e.target as Node)) {
        setBrandMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBrandMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [brandMenuOpen]);

  // Chức năng: Chặn trực tiếp phím nhập dấu âm (-), dấu cộng (+), chữ e hoặc ký tự không phải số ngay khi gõ vào ô số tiền.
  // Liên quan: Ô input `#filter-max-price-input`.
  // Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
  const handleCurrencyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const allowedControlKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'Enter',
      'Escape',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
    ];
    if (allowedControlKeys.includes(e.key)) return;
    if (!/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      setPriceInputNotice('Chỉ được nhập số tiền dương (không nhập dấu âm, chữ hoặc ký tự đặc biệt).');
    }
  };

  // Chức năng: Xử lý giá tối đa nhập tay và cập nhật bộ lọc sản phẩm trực tiếp.
  // Liên quan: `sanitizeCurrencyInput`, `onChangeFilter`, `setPriceInputNotice`.
  // Vị trí: frontend/src/components/catalog/FilterToolbar.tsx
  const handleMaxPriceChange = (raw: string) => {
    const { digits, numericValue, hadInvalidChars } = sanitizeCurrencyInput(raw);
    setMaxPriceText(digits);
    const nextMax = numericValue === null ? effectiveMaxLimit : numericValue;

    if (hadInvalidChars) {
      setPriceInputNotice('Đã tự loại bỏ ký tự không hợp lệ (chỉ nhận số nguyên dương).');
    } else {
      setPriceInputNotice(null);
    }

    onChangeFilter((prev) => ({
      ...prev,
      priceRange: numericValue === null ? 'all' : 'custom',
      minPrice: 0,
      maxPrice: nextMax,
    }));
  };

  const activeCategoryName =
    headingTitle ??
    (filters.categoryId === 'all'
      ? 'Tất cả thiết bị & công cụ'
      : STORE_CATEGORIES.find((c) => c.id === filters.categoryId)?.name ?? 'Danh mục');

  const hasActiveFilters =
    hasExtraActiveFilters ||
    (!headingTitle && filters.categoryId !== 'all') ||
    (filters.subCategory !== '' && !ignoreSubCategoryFilter) ||
    filters.brand !== 'all' ||
    filters.powerSource !== 'all' ||
    filters.priceRange !== 'all' ||
    filters.minPrice > 0 ||
    filters.maxPrice < effectiveMaxLimit ||
    filters.searchQuery.trim() !== '';

  const sectionId =
    sectionIdOverride ??
    (filters.categoryId !== 'all' ? `khu-vuc-${filters.categoryId}` : 'khu-vuc-tat-ca');

  return (
    <div
      id={sectionId}
      key={arrivalKey}
      className={`scroll-mt-[132px] space-y-4 rounded-xl border border-[#E4E4E7] bg-white p-4 sm:p-5 transition-colors ${
        arrivalKey > 0 ? 'animate-category-arrive' : ''
      }`}
    >
      {/* Chức năng: Khu vực chọn danh mục con dạng icon thumbnail tròn (thay thế hoàn toàn thanh Tất cả nguồn cũ ở ảnh 2). */}
      {/* Liên quan: `quickFilterSlot` truyền từ frontend/src/components/catalog/CategoryExplorerPage.tsx. */}
      {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
      {quickFilterSlot && (
        <div className="border-b border-[#F4F4F5] pb-4">{quickFilterSlot}</div>
      )}

      {/* Chức năng: Hàng tiêu đề bộ lọc, chế độ xem Lưới/Danh sách và nút Yêu thích (đã xóa mục chọn cỡ chữ). */}
      {/* Liên quan: `viewMode`, `onChangeViewMode`, `favoriteCount`, `onOpenFavorites`. */}
      {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#52525B]">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bộ lọc tìm kiếm</span>
            {filters.subCategory && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#DC2626]">{filters.subCategory}</span>
              </>
            )}
          </div>
          <h2 className="mt-0.5 text-xl font-bold text-[#0A0A0A] sm:text-2xl">
            {activeCategoryName}{' '}
            <span className="font-mono text-base font-medium text-[#52525B] tabular-nums">
              ({totalResults})
            </span>
          </h2>
        </div>

        {/* Chức năng: Cụm nút chuyển Dạng lưới / Danh sách và mở danh sách Yêu thích. */}
        {/* Liên quan: `onChangeViewMode`, `onOpenFavorites`. */}
        {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chế độ xem sản phẩm"
            className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F5] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dạng lưới</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Danh sách</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenFavorites}
            className="inline-flex min-h-[42px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0A] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                favoriteCount > 0 ? 'fill-[#DC2626] text-[#DC2626]' : 'text-[#DC2626]'
              }`}
              aria-hidden="true"
            />
            <span>Yêu thích ({favoriteCount})</span>
          </button>
        </div>
      </div>

      {/* Chức năng: Hàng chọn Thương hiệu, Mức giá, Sắp xếp, danh mục con và nút Xóa lọc. */}
      {/* Liên quan: `brandDropdownRef`, `#filter-price`, `#filter-sort`, `onResetFilters`. */}
      {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
      <div className="flex flex-col gap-3 border-t border-[#E4E4E7] pt-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center">
            {/* Chức năng: Dropdown chọn Thương hiệu hiển thị logo nhận diện của từng hãng. */}
            {/* Liên quan: `availableBrands`, `BrandLogoMark`, `brandMenuOpen`. */}
            {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
            <div ref={brandDropdownRef} className="relative w-full lg:w-auto">
              <button
                id="filter-brand"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={brandMenuOpen}
                onClick={() => setBrandMenuOpen((prev) => !prev)}
                className="flex min-h-[42px] w-full lg:min-w-[205px] items-center justify-between gap-2 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-medium text-[#0A0A0A] hover:border-[#0A0A0A] focus:border-[#DC2626] focus:outline-none cursor-pointer"
              >
                <span className="flex min-w-0 items-center gap-2">
                  {filters.brand === 'all' ? (
                    <>
                      <Store className="h-4 w-4 shrink-0 text-[#52525B]" aria-hidden="true" />
                      <span className="truncate">Tất cả thương hiệu</span>
                    </>
                  ) : (
                    <>
                      <BrandLogoMark brand={filters.brand} size="xs" />
                      <span className="truncate font-semibold">Hãng {filters.brand}</span>
                    </>
                  )}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#52525B] transition-transform ${
                    brandMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {brandMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Danh sách thương hiệu có hình thumbnail"
                  className="absolute left-0 top-[calc(100%+6px)] z-40 max-h-80 w-full min-w-[240px] overflow-y-auto rounded-xl border border-[#E4E4E7] bg-white p-1.5 shadow-[0_18px_40px_rgba(10,10,10,0.18)]"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={filters.brand === 'all'}
                    onClick={() => {
                      onChangeFilter((prev) => ({ ...prev, brand: 'all' }));
                      setBrandMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                      filters.brand === 'all'
                        ? 'bg-[#FEF2F2] font-semibold text-[#DC2626]'
                        : 'text-[#0A0A0A] hover:bg-[#F4F4F5]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0A0A0A] text-white">
                        <Store className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>Tất cả thương hiệu</span>
                    </span>
                    {filters.brand === 'all' && <Check className="h-4 w-4 shrink-0" />}
                  </button>

                  <div className="my-1 border-t border-[#F4F4F5]" />

                  {availableBrands.map((brand) => {
                    const isSelected = filters.brand === brand;
                    const meta = getBrandMeta(brand);
                    return (
                      <button
                        key={brand}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChangeFilter((prev) => ({ ...prev, brand }));
                          setBrandMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#FEF2F2] text-[#DC2626]'
                            : 'text-[#0A0A0A] hover:bg-[#F4F4F5]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <BrandLogoMark brand={brand} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              Hãng {brand}
                            </span>
                            <span className="block truncate text-[11px] text-[#52525B]">
                              {meta.tagline}
                            </span>
                          </span>
                        </span>
                        {isSelected && <Check className="h-4 w-4 shrink-0 text-[#DC2626]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chức năng: Dropdown chọn mức giá nhanh (Tất cả mức giá, các khoảng giá cố định và Tự nhập số tiền). */}
            {/* Liên quan: `getPriceBoundsForRange` trong frontend/src/hooks/useStoreState.ts và ô giá tối đa bên dưới. */}
            {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
            <label className="sr-only" htmlFor="filter-price">
              Chọn khoảng giá
            </label>
            <select
              id="filter-price"
              value={filters.priceRange}
              onChange={(e) => {
                const nextRange = e.target.value as FilterState['priceRange'];
                setPriceInputNotice(null);
                if (nextRange === 'custom') {
                  setMaxPriceText('');
                  onChangeFilter((prev) => ({
                    ...prev,
                    priceRange: 'custom',
                    minPrice: 0,
                    maxPrice: effectiveMaxLimit,
                  }));
                  return;
                }
                const bounds = getPriceBoundsForRange(nextRange);
                onChangeFilter((prev) => ({
                  ...prev,
                  priceRange: nextRange,
                  ...bounds,
                }));
              }}
              className="min-h-[42px] w-full lg:w-auto rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-medium text-[#0A0A0A] focus:border-[#DC2626] focus:outline-none"
            >
              <option value="all">Tất cả mức giá</option>
              <option value="under-1m">Dưới 1 triệu</option>
              <option value="1m-3m">Từ 1 – 3 triệu</option>
              <option value="3m-6m">Từ 3 – 6 triệu</option>
              <option value="over-6m">Trên 6 triệu</option>
              <option value="custom">Tự nhập số tiền</option>
            </select>

            {/* Chức năng: Dropdown sắp xếp danh sách sản phẩm theo tiêu chí nổi bật, giá hoặc đánh giá. */}
            {/* Liên quan: `filters.sortBy` và `visibleProducts` trong CategoryExplorerPage. */}
            {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
            <label className="sr-only" htmlFor="filter-sort">
              Sắp xếp sản phẩm
            </label>
            <select
              id="filter-sort"
              value={filters.sortBy}
              onChange={(e) =>
                onChangeFilter((prev) => ({
                  ...prev,
                  sortBy: e.target.value as FilterState['sortBy'],
                }))
              }
              className="min-h-[42px] w-full lg:w-auto rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-medium text-[#0A0A0A] focus:border-[#DC2626] focus:outline-none"
            >
              <option value="featured">Sắp xếp: Nổi bật</option>
              <option value="price-asc">Giá: Thấp đến cao</option>
              <option value="price-desc">Giá: Cao đến thấp</option>
              <option value="rating">Đánh giá cao nhất</option>
            </select>

            {onSelectSubCategory &&
              selectedSubCategory &&
              availableSubCategories.length > 1 && (
                <>
                  <label className="sr-only" htmlFor="filter-subcategory">
                    Chọn danh mục con
                  </label>
                  <select
                    id="filter-subcategory"
                    value={selectedSubCategory}
                    onChange={(event) => onSelectSubCategory(event.target.value)}
                    className="min-h-[42px] w-full lg:w-auto lg:min-w-[210px] rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-medium text-[#0A0A0A] focus:border-[#DC2626] focus:outline-none"
                  >
                    {availableSubCategories.map((subCategory) => (
                      <option key={subCategory} value={subCategory}>
                        Danh mục con: {subCategory}
                      </option>
                    ))}
                  </select>
                </>
              )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setPriceInputNotice(null);
                onResetFilters();
              }}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D4D4D8] px-3 py-2 text-sm font-medium text-[#27272A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Xóa lọc</span>
            </button>
          )}
        </div>

        {/* Chức năng: Một trường tự nhập giá tối đa, chặn số âm và ký tự vô nghĩa. */}
        {/* Liên quan: `handleCurrencyKeyDown`, `handleMaxPriceChange`. */}
        {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
        <div className="rounded-xl border border-[#F4F4F5] bg-[#FAFAFA] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#0A0A0A] sm:text-sm">
              Tự nhập mức giá (₫):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <label htmlFor="filter-max-price-input" className="sr-only">
                  Nhập giá tối đa
                </label>
                <input
                  id="filter-max-price-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={maxPriceText}
                  onKeyDown={handleCurrencyKeyDown}
                  onChange={(e) => handleMaxPriceChange(e.target.value)}
                  placeholder="Nhập giá tối đa"
                  aria-label="Giá tối đa (VNĐ)"
                  className="h-9 w-36 rounded-lg border border-[#D4D4D8] bg-white px-2.5 pr-6 font-mono text-xs font-semibold text-[#0A0A0A] placeholder:font-sans placeholder:font-normal placeholder:text-[#A1A1AA] focus:border-[#DC2626] focus:outline-none sm:w-44"
                />
                <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[11px] font-semibold text-[#71717A]">
                  ₫
                </span>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF2F2] px-2.5 py-1 font-mono text-xs font-bold text-[#DC2626] tabular-nums">
              <span>{filters.priceRange === 'custom' ? 'Tối đa' : formatVND(filters.minPrice)}</span>
              {filters.priceRange !== 'custom' && (
                <span aria-hidden="true" className="text-[#52525B]">
                  –
                </span>
              )}
              <span>{formatVND(filters.maxPrice)}</span>
            </span>
          </div>

          {priceInputNotice && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#DC2626]">
              {priceInputNotice}
            </p>
          )}
        </div>
      </div>

      {/* Chức năng: Hàng mở rộng tùy chọn (bộ lọc từ khóa trên trang danh mục). */}
      {/* Liên quan: `extraFilterSlot` truyền từ frontend/src/components/catalog/CategoryExplorerPage.tsx. */}
      {/* Vị trí: frontend/src/components/catalog/FilterToolbar.tsx */}
      {extraFilterSlot && (
        <div className="border-t border-[#F4F4F5] pt-3.5">{extraFilterSlot}</div>
      )}
    </div>
  );
};
