/**
 * @file frontend/src/components/catalog/CategoryExplorerPage.tsx
 * Chức năng: Hiển thị trang chọn danh mục con khi nhóm hàng có nhiều nhánh, hoặc danh sách sản phẩm đã lọc.
 * - Danh mục con có sản phẩm thật được gom thành thẻ hình ảnh và số lượng.
 * - Danh sách sản phẩm tích hợp bộ lọc và phân trang tối đa 6 sản phẩm/trang.
 * Liên quan: frontend/src/App.tsx, frontend/src/components/catalog/FilterToolbar.tsx, frontend/src/components/catalog/ProductCard.tsx, frontend/src/data/products.ts.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { STORE_PRODUCTS } from '../../data/products';
import { STORE_CATEGORIES } from '../../data/categories';
import { PUBLIC_IMAGES } from '../../data/imageAssets';
import { CATALOG_MAX_PRICE } from '../../hooks/useStoreState';
import {
  FeaturedCategoryItem,
  FilterState,
  Product,
  ProductVariant,
  VisualKind,
} from '../../types/store';
import { normalizeVietnameseText } from '../../utils/formatters';
import { ProductImage } from '../common/ProductImage';
import { CategoryLandingPage } from './CategoryLandingPage';
import { FilterToolbar } from './FilterToolbar';
import { ProductCard } from './ProductCard';
import {
  buildCategoryDirectoryItems,
  getCategoryProducts,
} from '../../utils/categoryHierarchy';

/**
 * Chức năng: Số sản phẩm tối đa hiển thị trên mỗi trang ở trang danh mục (tối đa 6 sản phẩm/trang).
 * Liên quan: Hàm phân trang `paginatedProducts` và thanh điều hướng trang `< 1 2 3 4 5 ... >`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
const ITEMS_PER_PAGE = 6;

/**
 * Chức năng: Danh sách cấu hình 3 nhóm trang chuyên mục đặc biệt (Deal hời, Combo giá tốt, Tất cả kết quả).
 * Liên quan: frontend/src/App.tsx và `CategoryExplorerPage`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
export const SPECIAL_SHOWCASE_CATEGORIES: Record<string, FeaturedCategoryItem> = {
  'deal-hoi-hom-nay': {
    id: 'deal-hoi-hom-nay',
    name: 'Deal hời mỗi ngày — Ưu đãi hot hôm nay',
    tagline: 'Tổng hợp toàn bộ thiết bị & máy móc đang giảm giá sốc tại GPA Tools',
    visualKind: 'drill',
    accentColor: '#DC2626',
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
    badgeText: 'Deal sốc',
  },
  'combo-gia-tot': {
    id: 'combo-gia-tot',
    name: 'Combo Giá tốt',
    tagline: 'Bộ 2 máy, vali kèm pin sạc & phụ kiện tiết kiệm hơn mua lẻ đến 20%',
    visualKind: 'battery',
    accentColor: '#0A0A0A',
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
    badgeText: 'Combo tiết kiệm',
  },
  'tat-ca-ket-qua': {
    id: 'tat-ca-ket-qua',
    name: 'Kết quả tìm kiếm & Lọc thiết bị',
    tagline: 'Lọc nhanh theo danh mục con, thương hiệu, mức giá và sắp xếp theo nhu cầu',
    visualKind: 'drill',
    accentColor: '#DC2626',
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
  },
};

/**
 * Chức năng: Định nghĩa cấu trúc một nút chọn danh mục con dạng icon thumbnail tròn trong trang danh mục.
 * Liên quan: `buildSubCategoryOptions` và thanh chọn danh mục con ở `FilterToolbar.quickFilterSlot`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
interface CategorySubOption {
  id: string;
  label: string;
  matches: (product: Product) => boolean;
  imageUrl?: string;
  visualKind: VisualKind;
  accentColor: string;
}

/**
 * Chức năng: Gom văn bản thông số của sản phẩm để phục vụ lọc danh mục con chính xác.
 * Liên quan: `matchesQuickFilterText` và `matchesVoltage`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
function getQuickFilterSearchText(product: Product): string {
  return normalizeVietnameseText(
    [
      product.name,
      product.subCategory,
      product.versionLabel,
      product.shortSummary,
      product.description,
      product.statusLabel,
      product.showcaseTag,
      product.highlights.powerOrVoltage,
      product.highlights.performance,
      ...product.specs.flatMap((spec) => [spec.label, spec.value]),
      ...product.variants.flatMap((variant) => [variant.label, variant.sku]),
    ]
      .filter(Boolean)
      .join(' ')
  );
}

/**
 * Chức năng: Kiểm tra sản phẩm có chứa một trong các từ khóa danh mục con hay không.
 * Liên quan: `CATEGORY_SUB_RULES`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
function matchesQuickFilterText(product: Product, ...terms: string[]): boolean {
  const searchText = getQuickFilterSearchText(product);
  return terms.some((term) => searchText.includes(normalizeVietnameseText(term)));
}

/**
 * Chức năng: Kiểm tra chính xác mức điện áp pin (12V, 18V, 20V...) trên thông số sản phẩm.
 * Liên quan: `CATEGORY_SUB_RULES`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
function matchesVoltage(product: Product, voltage: string): boolean {
  const escapedVoltage = voltage.replace('.', '\\.');
  return new RegExp(`(^|[^0-9])${escapedVoltage}v(?![0-9])`).test(
    getQuickFilterSearchText(product)
  );
}

/**
 * Chức năng: Quy tắc danh mục con riêng cho các chuyên mục máy móc nhiều biến thể (Máy hàn, Máy khoan pin, Máy siết bulong, Máy mài).
 * Liên quan: `buildSubCategoryOptions` bên dưới.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
const CATEGORY_SUB_RULES: Record<
  string,
  { id: string; label: string; matches: (product: Product) => boolean }[]
> = {
  'may-han': [
    {
      id: 'welding-stick',
      label: 'Máy hàn que',
      matches: (product) => matchesQuickFilterText(product, 'máy hàn que', 'hàn que'),
    },
    {
      id: 'welding-mig',
      label: 'Máy hàn MIG',
      matches: (product) => matchesQuickFilterText(product, 'mig'),
    },
    {
      id: 'welding-tig',
      label: 'Máy hàn TIG',
      matches: (product) => matchesQuickFilterText(product, 'tig'),
    },
    {
      id: 'welding-plasma',
      label: 'Máy hàn Plasma',
      matches: (product) => matchesQuickFilterText(product, 'plasma'),
    },
    {
      id: 'welding-transformer',
      label: 'Biến thế hàn',
      matches: (product) => matchesQuickFilterText(product, 'biến thế hàn'),
    },
    {
      id: 'welding-laser',
      label: 'Máy hàn Laser',
      matches: (product) => matchesQuickFilterText(product, 'máy hàn laser'),
    },
    {
      id: 'welding-accessories',
      label: 'Phụ kiện hàn',
      matches: (product) => product.featuredGroup === 'phu-kien-may-han',
    },
  ],
  'may-khoan-pin': [
    { id: 'voltage-12v', label: 'Khoan pin 12V', matches: (p) => matchesVoltage(p, '12') },
    { id: 'voltage-18v', label: 'Khoan pin 18V', matches: (p) => matchesVoltage(p, '18') },
    { id: 'voltage-20v', label: 'Khoan pin 20V', matches: (p) => matchesVoltage(p, '20') },
    {
      id: 'battery-hammer-drill',
      label: 'Khoan búa pin',
      matches: (product) => matchesQuickFilterText(product, 'máy khoan búa', 'khoan búa dùng pin'),
    },
  ],
  'may-siet-bulong': [
    { id: 'voltage-18v', label: 'Bulong 18V', matches: (p) => matchesVoltage(p, '18') },
    { id: 'voltage-20v', label: 'Bulong 20V', matches: (p) => matchesVoltage(p, '20') },
    {
      id: 'wrench-heavy',
      label: 'Lực siết lớn',
      matches: (p) => p.subCategory === 'Máy siết bu lông',
    },
  ],
  'may-mai': [
    {
      id: 'grinder-angle',
      label: 'Máy mài góc',
      matches: (product) => matchesQuickFilterText(product, 'mài góc'),
    },
    {
      id: 'grinder-combo',
      label: 'Combo máy mài',
      matches: (product) => product.isCombo || matchesQuickFilterText(product, 'combo'),
    },
  ],
};

/**
 * Chức năng: Tạo danh sách các mục chọn danh mục con kèm icon thumbnail sản phẩm đại diện cho mọi trang danh mục.
 * Liên quan: `CATEGORY_SUB_RULES`, `STORE_PRODUCTS`, `ProductImage`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
function buildSubCategoryOptions(
  featuredCategory: FeaturedCategoryItem,
  categoryProducts: Product[]
): CategorySubOption[] {
  const firstProduct = categoryProducts[0];
  const rootVisualKind = firstProduct?.visualKind ?? featuredCategory.visualKind;
  const rootAccent = firstProduct?.colorHex ?? featuredCategory.accentColor;

  const allOption: CategorySubOption = {
    id: '',
    label: 'Tất cả',
    matches: () => true,
    imageUrl: featuredCategory.imageUrl ?? firstProduct?.imageUrl,
    visualKind: rootVisualKind,
    accentColor: rootAccent,
  };

  const predefined = CATEGORY_SUB_RULES[featuredCategory.id];
  if (predefined) {
    const matchedOptions: CategorySubOption[] = [];
    predefined.forEach((rule) => {
      const pool =
        featuredCategory.id === 'may-han' && rule.id === 'welding-accessories'
          ? STORE_PRODUCTS.filter((p) => p.featuredGroup === 'phu-kien-may-han')
          : categoryProducts;
      const matchesList = pool.filter(rule.matches);
      if (matchesList.length === 0) return;
      const representative = matchesList.find((p) => Boolean(p.imageUrl)) ?? matchesList[0];
      matchedOptions.push({
        id: rule.id,
        label: rule.label,
        matches: rule.matches,
        imageUrl: representative.imageUrl,
        visualKind: representative.visualKind,
        accentColor: representative.colorHex ?? featuredCategory.accentColor,
      });
    });

    if (matchedOptions.length > 0) {
      return [allOption, ...matchedOptions];
    }
  }

  // Tự động gom danh mục con theo `showcaseTag` hoặc `subCategory` của các sản phẩm thuộc danh mục hiện tại
  const grouped = new Map<string, Product[]>();
  categoryProducts.forEach((p) => {
    const label = (p.showcaseTag || p.subCategory || p.brand).trim();
    if (!label) return;
    grouped.set(label, [...(grouped.get(label) ?? []), p]);
  });

  // Nếu mọi sản phẩm cùng 1 nhãn thì tách thêm theo thương hiệu để người dùng vẫn chọn nhanh bằng icon
  if (grouped.size <= 1 && categoryProducts.length > 1) {
    grouped.clear();
    categoryProducts.forEach((p) => {
      grouped.set(p.brand, [...(grouped.get(p.brand) ?? []), p]);
    });
  }

  const dynamicOptions: CategorySubOption[] = Array.from(grouped.entries())
    .slice(0, 7)
    .map(([label, items]) => {
      const representative = items.find((p) => Boolean(p.imageUrl)) ?? items[0];
      const useBrandMatch = grouped.size > 1 && items.every((p) => p.brand === label);
      return {
        id: `sub-${normalizeVietnameseText(label).replace(/\s+/g, '-')}`,
        label,
        matches: (product: Product) =>
          useBrandMatch
            ? product.brand === label
            : (product.showcaseTag || product.subCategory || product.brand).trim() === label,
        imageUrl: representative.imageUrl,
        visualKind: representative.visualKind,
        accentColor: representative.colorHex ?? featuredCategory.accentColor,
      };
    });

  return [allOption, ...dynamicOptions];
}

/**
 * Chức năng: Tính dãy số trang hiển thị kèm dấu `...` giống mẫu `< 1 2 3 4 5 ... >`.
 * Liên quan: Thanh phân trang ở cuối lưới sản phẩm trong `CategoryExplorerPage`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
function buildPaginationSequence(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', totalPages];
  }
  if (currentPage >= totalPages - 3) {
    return [
      1,
      'ellipsis',
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
}

/**
 * Chức năng: Khai báo kiểu props cho trang chuyên mục `CategoryExplorerPage` (đã loại bỏ prop cỡ chữ `easyReadMode`).
 * Liên quan: frontend/src/App.tsx và frontend/src/components/catalog/FilterToolbar.tsx.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
interface CategoryExplorerPageProps {
  featuredCategory: FeaturedCategoryItem;
  initialFilters?: Partial<FilterState>;
  compareIds: string[];
  favoriteIds: string[];
  extraViewsById: Record<string, number>;
  viewMode: 'grid' | 'list';
  onChangeViewMode: (mode: 'grid' | 'list') => void;
  onOpenFavorites: () => void;
  onSelectSubCategory: (subCategory: string) => void;
  onViewDetail: (product: Product) => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
  onBuyNow: (product: Product, variant: ProductVariant, quantity: number) => void;
  onToggleCompare: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
}

/**
 * Chức năng: Tạo bộ lọc mặc định ban đầu cho trang danh mục kết hợp các bộ lọc chuyển tiếp từ thanh tìm kiếm/menu.
 * Liên quan: `FilterState` trong frontend/src/types/store.ts.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
function createInitialCategoryFilters(overrides?: Partial<FilterState>): FilterState {
  return {
    searchQuery: '',
    categoryId: 'all',
    subCategory: '',
    brand: 'all',
    powerSource: 'all',
    priceRange: 'all',
    minPrice: 0,
    maxPrice: CATALOG_MAX_PRICE,
    sortBy: 'featured',
    ...overrides,
  };
}

/**
 * Chức năng: Render trang danh mục con hoặc trang sản phẩm với bộ lọc giá nhập tay và phân trang 6 sản phẩm/trang.
 * Liên quan: frontend/src/App.tsx, `FilterToolbar`, `ProductCard`, `buildSubCategoryOptions`, `buildPaginationSequence`.
 * Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
 */
export const CategoryExplorerPage: React.FC<CategoryExplorerPageProps> = ({
  featuredCategory,
  initialFilters,
  compareIds,
  favoriteIds,
  extraViewsById,
  viewMode,
  onChangeViewMode,
  onOpenFavorites,
  onSelectSubCategory,
  onViewDetail,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onToggleFavorite,
}) => {
  const [localFilters, setLocalFilters] = useState<FilterState>(() =>
    createInitialCategoryFilters(initialFilters)
  );
  const [selectedQuickFilter, setSelectedQuickFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const productGridAnchorRef = useRef<HTMLDivElement | null>(null);

  // Chức năng: Đặt lại bộ lọc và trang hiện tại về trang 1 mỗi khi đổi danh mục hoặc tiêu chí tìm kiếm mới.
  // Liên quan: `featuredCategory.id`, `initialFilters`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  useEffect(() => {
    setLocalFilters(createInitialCategoryFilters(initialFilters));
    setSelectedQuickFilter('');
    setCurrentPage(1);
  }, [featuredCategory.id, initialFilters]);

  // Chức năng: Quay về trang 1 mỗi khi người dùng thay đổi điều kiện lọc hoặc danh mục con.
  // Liên quan: `localFilters`, `selectedQuickFilter`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  useEffect(() => {
    setCurrentPage(1);
  }, [localFilters, selectedQuickFilter]);

  // Chức năng: Lấy toàn bộ sản phẩm gốc thuộc chuyên mục đang xem.
  // Liên quan: `STORE_PRODUCTS`, `featuredCategory`, `selectedQuickFilter`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  const baseCategoryProducts = useMemo(() => {
    const products = getCategoryProducts(featuredCategory);
    if (
      featuredCategory.id === 'tat-ca-ket-qua' &&
      initialFilters?.brand &&
      initialFilters.brand !== 'all'
    ) {
      return products.filter((p) => p.brand === initialFilters.brand);
    }
    return products;
  }, [featuredCategory, initialFilters?.brand]);

  // Chức năng: Chuyển đổi tập sản phẩm khi người dùng chọn mục con Phụ kiện hàn trong chuyên mục Máy hàn.
  // Liên quan: `baseCategoryProducts`, `selectedQuickFilter`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  const categoryProducts = useMemo(() => {
    if (featuredCategory.id === 'may-han' && selectedQuickFilter === 'welding-accessories') {
      return STORE_PRODUCTS.filter((product) => product.featuredGroup === 'phu-kien-may-han');
    }
    return baseCategoryProducts;
  }, [baseCategoryProducts, featuredCategory.id, selectedQuickFilter]);

  // Chức năng: Danh sách các nút icon thumbnail tròn chọn danh mục con (như ảnh 1) cho chuyên mục đang xem.
  // Liên quan: `buildSubCategoryOptions` ở trên và `FilterToolbar.quickFilterSlot`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  const subCategoryOptions = useMemo(
    () => buildSubCategoryOptions(featuredCategory, baseCategoryProducts),
    [featuredCategory, baseCategoryProducts]
  );
  const categoryDirectoryItems = useMemo(
    () => buildCategoryDirectoryItems(baseCategoryProducts),
    [baseCategoryProducts]
  );
  const showCategoryLanding =
    !initialFilters?.subCategory &&
    !initialFilters?.searchQuery &&
    !['deal-hoi-hom-nay', 'combo-gia-tot', 'tat-ca-ket-qua'].includes(featuredCategory.id) &&
    categoryDirectoryItems.length > 1;

  const selectedQuickFilterOption = subCategoryOptions.find(
    (option) => option.id === selectedQuickFilter && option.id !== ''
  );

  // Tổng hợp thương hiệu có trong danh mục
  const brandsInCategory = useMemo(
    () => Array.from(new Set(categoryProducts.map((p) => p.brand))).sort(),
    [categoryProducts]
  );

  // Chức năng: Lọc sản phẩm theo danh mục con, thương hiệu, khoảng giá, từ khóa và sắp xếp.
  // Liên quan: `FilterToolbar`, `subCategoryOptions`, `localFilters`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  const visibleProducts = useMemo(() => {
    const queryNorm = normalizeVietnameseText(localFilters.searchQuery);
    const matched = categoryProducts.filter((p) => {
      if (localFilters.subCategory && p.subCategory !== localFilters.subCategory) return false;
      if (localFilters.brand !== 'all' && p.brand !== localFilters.brand) return false;
      if (selectedQuickFilterOption && !selectedQuickFilterOption.matches(p)) return false;

      if (localFilters.priceRange === 'custom') {
        if (p.price < localFilters.minPrice || p.price > localFilters.maxPrice) return false;
      } else if (localFilters.priceRange !== 'all') {
        if (localFilters.priceRange === 'under-1m' && p.price >= 1000000) return false;
        if (
          localFilters.priceRange === '1m-3m' &&
          (p.price < 1000000 || p.price > 3000000)
        ) {
          return false;
        }
        if (
          localFilters.priceRange === '3m-6m' &&
          (p.price <= 3000000 || p.price > 6000000)
        ) {
          return false;
        }
        if (localFilters.priceRange === 'over-6m' && p.price <= 6000000) return false;
      }

      if (queryNorm) {
        const skuText = p.variants.map((v) => v.sku).join(' ');
        const hay = normalizeVietnameseText(
          `${p.name} ${p.brand} ${p.sku} ${skuText} ${p.subCategory} ${p.shortSummary} ${p.recommendedFor}`
        );
        if (!hay.includes(queryNorm)) return false;
      }

      return true;
    });

    const sorted = [...matched];
    if (localFilters.sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (localFilters.sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (localFilters.sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    }
    return sorted;
  }, [categoryProducts, localFilters, selectedQuickFilterOption]);

  // Chức năng: Tự động tính tổng số trang (tối đa 6 sản phẩm/trang) và cắt danh sách sản phẩm hiển thị cho trang hiện tại.
  // Liên quan: `ITEMS_PER_PAGE`, `currentPage`, `buildPaginationSequence`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedProducts = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return visibleProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [visibleProducts, safeCurrentPage]);

  const paginationTokens = useMemo(
    () => buildPaginationSequence(safeCurrentPage, totalPages),
    [safeCurrentPage, totalPages]
  );

  // Chức năng: Chuyển sang trang mới và cuộn nhẹ về đầu lưới sản phẩm để người dùng dễ theo dõi.
  // Liên quan: `productGridAnchorRef`, `setCurrentPage`.
  // Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx
  const handleGoToPage = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setCurrentPage(clamped);
    productGridAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetCategoryFilters = () => {
    setLocalFilters(
      createInitialCategoryFilters(
        initialFilters?.subCategory || (initialFilters?.brand && initialFilters.brand !== 'all')
          ? {
              categoryId: initialFilters?.categoryId ?? 'all',
              subCategory: initialFilters?.subCategory ?? '',
              brand: initialFilters?.brand ?? 'all',
            }
          : undefined
      )
    );
    setSelectedQuickFilter('');
    setCurrentPage(1);
  };

  const categoryOverview = STORE_CATEGORIES.find(
    (category) => category.id === (featuredCategory.categoryId ?? featuredCategory.id)
  )?.description;

  if (showCategoryLanding) {
    return (
      <CategoryLandingPage
        category={featuredCategory}
        overview={
          categoryOverview && categoryOverview !== featuredCategory.tagline
            ? categoryOverview
            : undefined
        }
        subCategories={categoryDirectoryItems}
        onSelectSubCategory={onSelectSubCategory}
      />
    );
  }

  const pageTitle = initialFilters?.subCategory
    ? `${featuredCategory.name} / ${initialFilters.subCategory}`
    : featuredCategory.name;

  return (
    <section
      aria-label={`Trang sản phẩm ${featuredCategory.name}`}
      className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* Chức năng: Thanh bộ lọc tích hợp mục chọn danh mục con bằng icon thumbnail tròn (như ảnh 1) và ô tự nhập số tiền. */}
      {/* Liên quan: `FilterToolbar`, `subCategoryOptions`, `selectedQuickFilter`. */}
      {/* Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx */}
      <FilterToolbar
        filters={localFilters}
        availableBrands={brandsInCategory}
        totalResults={visibleProducts.length}
        viewMode={viewMode}
        favoriteCount={favoriteIds.length}
        headingTitle={pageTitle}
        sectionIdOverride={`explorer-${featuredCategory.id}`}
        maxPriceLimit={CATALOG_MAX_PRICE}
        hasExtraActiveFilters={selectedQuickFilter !== ''}
        ignoreSubCategoryFilter={Boolean(initialFilters?.subCategory)}
        availableSubCategories={categoryDirectoryItems.map((item) => item.subCategory)}
        selectedSubCategory={initialFilters?.subCategory}
        onSelectSubCategory={onSelectSubCategory}
        quickFilterSlot={
          initialFilters?.subCategory
            ? undefined
            : (
              <div
                role="tablist"
                aria-label={`Chọn danh mục con trong ${featuredCategory.name}`}
                className="flex flex-wrap items-start justify-center gap-4 sm:gap-7"
              >
                {subCategoryOptions.map((option) => {
                  const selected =
                    option.id === '' ? selectedQuickFilter === '' : selectedQuickFilter === option.id;
                  return (
                    <button
                      key={option.id || 'all-sub'}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() =>
                        setSelectedQuickFilter((current) =>
                          option.id === '' || current === option.id ? '' : option.id
                        )
                      }
                      className="group flex w-[76px] sm:w-[92px] flex-col items-center text-center cursor-pointer"
                    >
                      <span
                        className={`flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center overflow-hidden rounded-full bg-white p-1.5 transition-all duration-200 ${
                          selected
                            ? 'border-2 border-[#DC2626] shadow-[0_6px_16px_rgba(220,38,38,0.18)] ring-4 ring-[#DC2626]/10'
                            : 'border border-[#E4E4E7] shadow-[0_2px_10px_rgba(10,10,10,0.08)] group-hover:-translate-y-0.5 group-hover:border-[#DC2626] group-hover:shadow-[0_6px_14px_rgba(10,10,10,0.12)]'
                        }`}
                      >
                        <ProductImage
                          src={option.imageUrl}
                          alt={option.label}
                          visualKind={option.visualKind}
                          accentColor={option.accentColor}
                          compact
                          surface="white"
                          loading="lazy"
                          className="h-full w-full rounded-full"
                        />
                      </span>
                      <span
                        className={`mt-2 line-clamp-2 text-xs leading-snug transition-colors ${
                          selected
                            ? 'font-bold text-[#DC2626]'
                            : 'font-medium text-[#27272A] group-hover:text-[#0A0A0A]'
                        }`}
                      >
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )
        }
        onChangeViewMode={onChangeViewMode}
        onOpenFavorites={onOpenFavorites}
        onChangeFilter={setLocalFilters}
        onResetFilters={handleResetCategoryFilters}
        extraFilterSlot={
          localFilters.searchQuery.trim() !== '' ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#52525B]">
                <Search className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                <span>Đang lọc theo từ khóa:</span>
              </span>
              <button
                type="button"
                onClick={() => setLocalFilters((prev) => ({ ...prev, searchQuery: '' }))}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 font-semibold text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
              >
                <span>“{localFilters.searchQuery.trim()}”</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : undefined
        }
      />

      {visibleProducts.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#D4D4D8] bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-[#0A0A0A]">
            Chưa có sản phẩm khớp với điều kiện lọc hiện tại
          </h2>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Bạn hãy thử mở rộng khoảng giá lọc nhanh hoặc nhấn nút xóa lọc để xem lại toàn bộ sản
            phẩm trong mục này.
          </p>
          <button
            type="button"
            onClick={handleResetCategoryFilters}
            className="mt-4 min-h-[44px] rounded-lg bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DC2626] cursor-pointer"
          >
            Hiển thị tất cả trong mục này
          </button>
        </div>
      ) : (
        <>
          {/* Chức năng: Lưới sản phẩm phân trang tự động tối đa 6 sản phẩm mỗi trang kèm chỉ số trang hiện tại. */}
          {/* Liên quan: `paginatedProducts`, `safeCurrentPage`, `totalPages`, `ProductCard`. */}
          {/* Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx */}
          <div ref={productGridAnchorRef} className="mt-6 scroll-mt-[132px]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0A0A0A]">
                Sản phẩm liên quan ({visibleProducts.length})
              </h2>
              <span className="text-xs font-medium text-[#52525B]">
                Trang <strong className="font-mono text-[#0A0A0A]">{safeCurrentPage}</strong>/
                <strong className="font-mono text-[#0A0A0A]">{totalPages}</strong> · Hiển thị{' '}
                {paginatedProducts.length} / {visibleProducts.length} sản phẩm (tối đa{' '}
                {ITEMS_PER_PAGE} sp/trang)
              </span>
            </div>

            <div
              className={
                viewMode === 'list'
                  ? 'grid grid-cols-1 gap-4'
                  : 'grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-5 md:grid-cols-3'
              }
            >
              {paginatedProducts.map((product) => {
                const baseViews = product.viewCount ?? product.reviewCount * 16 + 340;
                const liveViews = baseViews + (extraViewsById[product.id] ?? 0);
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    viewMode={viewMode}
                    isCompared={compareIds.includes(product.id)}
                    isFavorite={favoriteIds.includes(product.id)}
                    viewCount={liveViews}
                    onViewDetail={onViewDetail}
                    onAddToCart={(item, qty) => onAddToCart(item, item.variants[0], qty)}
                    onBuyNow={(item, qty) => onBuyNow(item, item.variants[0], qty)}
                    onToggleCompare={onToggleCompare}
                    onToggleFavorite={onToggleFavorite}
                  />
                );
              })}
            </div>

            {/* Chức năng: Thanh phân trang dạng `< 1 2 3 4 5 ... >` giống ảnh mẫu thứ 3 để chuyển trang sản phẩm. */}
            {/* Liên quan: `paginationTokens`, `safeCurrentPage`, `totalPages`, `handleGoToPage`. */}
            {/* Vị trí: frontend/src/components/catalog/CategoryExplorerPage.tsx */}
            <nav
              aria-label="Phân trang danh sách sản phẩm"
              className="mt-7 flex items-center justify-center gap-1.5 sm:gap-2"
            >
              <button
                type="button"
                onClick={() => handleGoToPage(safeCurrentPage - 1)}
                disabled={safeCurrentPage <= 1}
                aria-label="Trang trước"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E4E7] bg-white text-[#52525B] transition-colors hover:border-[#DC2626] hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              {paginationTokens.map((token, idx) =>
                token === 'ellipsis' ? (
                  <span
                    key={`ellipsis-${idx}`}
                    aria-hidden="true"
                    className="inline-flex h-9 min-w-[28px] items-center justify-center text-sm font-semibold text-[#71717A]"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={token}
                    type="button"
                    onClick={() => handleGoToPage(token)}
                    aria-label={`Trang ${token}`}
                    aria-current={safeCurrentPage === token ? 'page' : undefined}
                    className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-full px-2 font-mono text-sm font-bold transition-all cursor-pointer ${
                      safeCurrentPage === token
                        ? 'bg-[#DC2626] text-white shadow-sm'
                        : 'border border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#DC2626] hover:text-[#DC2626]'
                    }`}
                  >
                    {token}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => handleGoToPage(safeCurrentPage + 1)}
                disabled={safeCurrentPage >= totalPages}
                aria-label="Trang tiếp theo"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E4E7] bg-white text-[#52525B] transition-colors hover:border-[#DC2626] hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          </div>

        </>
      )}
    </section>
  );
};
