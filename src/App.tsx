/**
 * @file src/App.tsx
 * @description Giao diện chính (Storefront) của GPA (Gia Phúc Ân) Tools:
 * - Tông màu Đỏ - Đen - Trắng, Responsive đa thiết bị
 * - Bố cục theo đúng thứ tự phác thảo 1 -> 2 -> 3 -> 4 -> 5:
 *   Header -> Hero 3 cột & 8 Thương hiệu -> Deal hời mỗi ngày -> Khám phá Danh mục nổi bật (14 mục)
 *   -> Combo Giá tốt -> Máy hàn / Phụ kiện hàn -> Máy khoan pin -> Máy siết bulong
 *   -> Máy hút bụi -> Dụng cụ, Đồ nghề -> Bộ lọc & Lưới sản phẩm -> Giải pháp cho người thợ
 *   -> Kiến thức & Hướng dẫn -> Review thực tế (TikTok) & Tin tức nổi bật -> Hỗ trợ & Footer (kèm bản đồ).
 * [FE-01] Purpose: Coordinates the storefront, URL routing, shared state, and page composition.
 * Related: Header, Breadcrumbs, catalog components, useStoreState, category and product data.
*/

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Compass, PhoneCall, ShieldCheck } from 'lucide-react';
import { AccountModal } from './components/account/AccountModal';
import { AccountPage } from './components/account/AccountPage';
import { TechnicalAdvisorModal } from './components/advisor/TechnicalAdvisorModal';
import { CartDrawer } from './components/cart/CartDrawer';
import {
  CategoryExplorerPage,
  SPECIAL_SHOWCASE_CATEGORIES,
} from './components/catalog/CategoryExplorerPage';
// Chức năng: Nạp hai khối giao diện Giới thiệu GPA Tools và Banner Đặc quyền thành viên cho trang chủ.
// Liên quan: MemberPrivilegeBanner.tsx (trên FeaturedCategoryGrid) và AboutGpaSection.tsx (dưới FeaturedCategoryGrid).
// Vị trí: frontend/src/App.tsx
import { BrandCatalogLanding } from './components/catalog/BrandCatalogLanding';
import { CommunityMediaSection } from './components/catalog/CommunityMediaSection';
import { DailyDealsCarousel } from './components/catalog/DailyDealsCarousel';
import { FeaturedCategoryGrid } from './components/catalog/FeaturedCategoryGrid';
import { HeroShowcase } from './components/catalog/HeroShowcase';
import { MemberPrivilegeBanner } from './components/catalog/MemberPrivilegeBanner';
import { ProductDetailModal } from './components/catalog/ProductDetailModal';
import { ProductShowcaseSections } from './components/catalog/ProductShowcaseSections';
import { ProductImage } from './components/common/ProductImage';
import { CompareDrawer } from './components/compare/CompareDrawer';
import { CompareSelectionBar } from './components/compare/CompareSelectionBar';
import { FavoritesDrawer } from './components/favorites/FavoritesDrawer';
import { Footer } from './components/layout/Footer';
import { BreadcrumbItem, Breadcrumbs } from './components/layout/Breadcrumbs';
import { FloatingSupportActions } from './components/layout/FloatingSupportActions';
import { Header } from './components/layout/Header';
import { MobileQuickActions } from './components/layout/MobileQuickActions';
import { WarrantyLookupModal } from './components/warranty/WarrantyLookupModal';
import { PromoPopupModal } from './components/promotions/PromoPopupModal';
import { PromotionsPage } from './components/promotions/PromotionsPage';
import { NewsListingPage } from './components/catalog/NewsListingPage';
import { OrderDetailPage } from './components/orders/OrderDetailPage';
import { OrderLookupPage } from './components/orders/OrderLookupPage';
import { STORE_CATEGORIES } from './data/categories';
import { STORE_PRODUCTS } from './data/products';
import { FEATURED_CATEGORIES_16, FEATURED_NEWS, KNOWLEDGE_GUIDES } from './data/storeShowcase';
import { ActiveSeoArticle, useStorefrontSeo } from './hooks/useStorefrontSeo';
import { useStoreState } from './hooks/useStoreState';
import { FeaturedCategoryItem, FilterState, NewsArticleItem, OrderRecord, Product } from './types/store';
import { getCategoryProducts } from './utils/categoryHierarchy';
import { formatVND, normalizeVietnameseText } from './utils/formatters';
import {
  getArticleUrl,
  getBrandUrl,
  getCategoryChildUrl,
  getFeaturedCategoryUrl,
  getProductUrl,
  toSeoSlug,
} from './utils/seoUrls';
import { smoothScrollToElement } from './utils/scroll';

/**
 * [FE-01-S01] Purpose: Converts values using the to path slug mapping.
 * Related: Header, Breadcrumbs, catalog components, useStoreState, category and product data.
 * File: src/App.tsx.
 */
function toPathSlug(value: string): string {
  return normalizeVietnameseText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * [FE-01-S02] Purpose: Implements the app behavior.
 * Related: Header, Breadcrumbs, catalog components, useStoreState, category and product data.
 * File: src/App.tsx.
 */
export default function App() {
  const {
    cartItems,
    totalCartItems,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
    orders,
    compareIds,
    compareProducts,
    toggleCompare,
    clearCompare,
    favoriteIds,
    favoriteProducts,
    toggleFavorite,
    currentUser,
    setCurrentUser,
    resolveProfileByPhone,
    filters,
    setFilters,
    applyQuickFilter,
  } = useStoreState();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeFeaturedCategory, setActiveFeaturedCategory] =
    useState<FeaturedCategoryItem | null>(null);
  const [newsArchiveOpen, setNewsArchiveOpen] = useState(false);
  const [promotionsPageOpen, setPromotionsPageOpen] = useState(false);
  const [accountPageOpen, setAccountPageOpen] = useState(false);
  const [orderLookupOpen, setOrderLookupOpen] = useState(false);
  const [activeOrderCode, setActiveOrderCode] = useState<string | null>(null);
  const [verifiedOrderCode, setVerifiedOrderCode] = useState<string | null>(null);
  const [orderLookupPhone, setOrderLookupPhone] = useState('');
  const [activeBrandPage, setActiveBrandPage] = useState<string | null>(null);
  const [activeBrandCategory, setActiveBrandCategory] = useState<string | null>(null);
  const [activeArticle, setActiveArticle] = useState<
    (ActiveSeoArticle & { content: string[]; relatedProductId?: string }) | null
  >(null);
  const [explorerInitialFilters, setExplorerInitialFilters] = useState<
    Partial<FilterState> | undefined
  >(undefined);
  const [cartOpen, setCartOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [warrantyOpen, setWarrantyOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [promoPopupOpen, setPromoPopupOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [extraViewsById, setExtraViewsById] = useState<Record<string, number>>({});
  const [suppressCategoryHover, setSuppressCategoryHover] = useState(false);
  const productReturnPathRef = useRef<string | null>(null);
  const lastRoutePathRef = useRef(window.location.pathname);
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const selectedOrder =
    activeOrderCode && verifiedOrderCode === activeOrderCode
      ? orders.find((order) => order.orderCode === activeOrderCode) ?? null
      : null;
  const activeArticleIsNews = activeArticle
    ? FEATURED_NEWS.some((news) => toSeoSlug(news.title) === activeArticle.slug)
    : false;

  useStorefrontSeo({
    selectedProduct,
    activeBrandPage,
    activeBrandCategory,
    activeFeaturedCategory,
    explorerInitialFilters,
    activeArticle,
    promotionsPageOpen,
    accountPageOpen: accountPageOpen && Boolean(currentUser),
  });

  const updatePath = (path: string, replace = false) => {
    if (`${window.location.pathname}${window.location.search}` === path) {
      lastRoutePathRef.current = window.location.pathname;
      return;
    }
    if (replace) {
      window.history.replaceState(null, '', path);
    } else {
      window.history.pushState(null, '', path);
    }
    lastRoutePathRef.current = path.split('?')[0];
  };

  const categoryPath = (
    category: FeaturedCategoryItem,
    initialFilters?: Partial<FilterState>
  ) => {
    if (initialFilters?.subCategory) {
      const categoryId = category.categoryId ?? category.id;
      return `/${toPathSlug(categoryId)}/${toPathSlug(initialFilters.subCategory)}`;
    }
    if (initialFilters?.searchQuery && category.id === 'tat-ca-ket-qua') {
      return `/?q=${encodeURIComponent(initialFilters.searchQuery)}`;
    }
    return getFeaturedCategoryUrl(category);
  };

  const handleOpenProduct = (product: Product) => {
    productReturnPathRef.current = `${window.location.pathname}${window.location.search}`;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    updatePath(getProductUrl(product));
    setExtraViewsById((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] ?? 0) + 1,
    }));
    setSelectedProduct(product);
    setActiveArticle(null);
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    window.requestAnimationFrame(() => {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    });
  };

  const handleCloseProduct = () => {
    const returnPath = productReturnPathRef.current;
    productReturnPathRef.current = null;
    if (returnPath && returnPath !== window.location.pathname) {
      window.history.back();
      return;
    }
    setSelectedProduct(null);
    const product = selectedProduct;
    if (product) {
      const category = STORE_CATEGORIES.find((item) => item.id === product.categoryId);
      if (category) {
        const categoryItem: FeaturedCategoryItem = {
          id: category.id,
          name: category.name,
          tagline: category.description,
          visualKind: category.visualKind,
          accentColor: '#DC2626',
          categoryId: category.id,
        };
        const parentFilters = { categoryId: category.id, subCategory: product.subCategory };
        updatePath(categoryPath(categoryItem, parentFilters), true);
        setActiveFeaturedCategory(categoryItem);
        setExplorerInitialFilters(parentFilters);
      } else {
        updatePath('/', true);
      }
    }
  };

  const handleGoHome = () => {
    productReturnPathRef.current = null;
    setSuppressCategoryHover(true);
    applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all', searchQuery: '' });
    updatePath('/');
    setSelectedProduct(null);
    setActiveArticle(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setVerifiedOrderCode(null);
    setExplorerInitialFilters(undefined);
    setCartOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAccountPage = () => {
    if (!currentUser) {
      setAccountOpen(true);
      return;
    }
    productReturnPathRef.current = null;
    updatePath('/tai-khoan');
    setCartOpen(false);
    setSelectedProduct(null);
    setActiveArticle(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    setExplorerInitialFilters(undefined);
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setWarrantyOpen(false);
    setAccountPageOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPromotionsPage = () => {
    productReturnPathRef.current = null;
    updatePath('/uu-dai-noi-bat');
    setCartOpen(false);
    setSelectedProduct(null);
    setActiveArticle(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    setExplorerInitialFilters(undefined);
    setNewsArchiveOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setPromotionsPageOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewsArchive = () => {
    productReturnPathRef.current = null;
    updatePath('/tin-tuc');
    setCartOpen(false);
    setSelectedProduct(null);
    setActiveArticle(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    setExplorerInitialFilters(undefined);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setNewsArchiveOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectNews = (news: NewsArticleItem) => {
    const slug = toSeoSlug(news.title);
    productReturnPathRef.current = null;
    updatePath(getArticleUrl(slug));
    setSelectedProduct(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    setExplorerInitialFilters(undefined);
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setActiveArticle({
      title: news.title,
      slug,
      categoryLabel: news.category,
      publishedAt: news.publishedAt,
      summary: news.summary,
      content: news.content,
      imageUrl: news.imageUrl,
      relatedProductId: news.relatedProductId,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOrderLookup = () => {
    productReturnPathRef.current = null;
    updatePath('/tra-cuu-don-hang');
    setCartOpen(false);
    setSelectedProduct(null);
    setActiveArticle(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    setExplorerInitialFilters(undefined);
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(true);
    setActiveOrderCode(null);
    setVerifiedOrderCode(null);
    setOrderLookupPhone('');
    setWarrantyOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOrder = (order: OrderRecord) => {
    setVerifiedOrderCode(order.orderCode);
    setActiveOrderCode(order.orderCode);
    setAccountPageOpen(false);
    setOrderLookupOpen(true);
    updatePath(`/tra-cuu-don-hang/${encodeURIComponent(order.orderCode)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFeaturedCategory = (
    category: FeaturedCategoryItem,
    initialFilterOverrides?: Partial<FilterState>
  ) => {
    productReturnPathRef.current = null;
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveArticle(null);
    updatePath(categoryPath(category, initialFilterOverrides));
    setSelectedProduct(null);
    setExplorerInitialFilters(initialFilterOverrides);
    setActiveFeaturedCategory(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubCategory = (subCategory: string) => {
    if (activeBrandPage && activeBrandPage !== 'all') {
      handleOpenBrandPage(activeBrandPage, subCategory);
      return;
    }
    if (!activeFeaturedCategory) return;
    updatePath(getCategoryChildUrl(activeFeaturedCategory, subCategory));
    setExplorerInitialFilters({
      categoryId: activeFeaturedCategory.categoryId ?? activeFeaturedCategory.id,
      subCategory,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBrandPage = (brand: string, brandSubCategory?: string) => {
    productReturnPathRef.current = null;
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setSelectedProduct(null);
    setActiveArticle(null);

    if (brand === 'all') {
      updatePath('/mua-sam-theo-thuong-hieu');
      setActiveBrandPage('all');
      setActiveBrandCategory(null);
      setActiveFeaturedCategory(null);
      setExplorerInitialFilters(undefined);
      setFilters((prev) => ({ ...prev, brand: 'all', subCategory: '' }));
    } else {
      const canonicalBrand = STORE_PRODUCTS.find(
        (product) => toPathSlug(product.brand) === toPathSlug(brand)
      )?.brand;
      if (!canonicalBrand) {
        updatePath('/', true);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      const canonicalSubCategory = brandSubCategory
        ? STORE_PRODUCTS.find(
            (product) =>
              product.brand === canonicalBrand &&
              toPathSlug(product.subCategory) === toPathSlug(brandSubCategory)
          )?.subCategory
        : undefined;

      if (canonicalSubCategory) {
        updatePath(getBrandUrl(canonicalBrand, canonicalSubCategory));
        setActiveBrandPage(canonicalBrand);
        setActiveBrandCategory(canonicalSubCategory);
        setActiveFeaturedCategory({
          ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
          name: `Thương hiệu ${canonicalBrand}`,
          tagline: `Sản phẩm ${canonicalSubCategory} chính hãng ${canonicalBrand} tại GPA Tools`,
        });
        setExplorerInitialFilters({ brand: canonicalBrand, subCategory: canonicalSubCategory });
        setFilters((prev) => ({ ...prev, brand: canonicalBrand, subCategory: canonicalSubCategory }));
      } else {
        updatePath(getBrandUrl(canonicalBrand));
        setActiveBrandPage(canonicalBrand);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        setFilters((prev) => ({ ...prev, brand: canonicalBrand, subCategory: '' }));
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const showCurrentRoute = () => {
      const currentPath = window.location.pathname;
      const querySearch = new URLSearchParams(window.location.search).get('q')?.trim() || '';
      const previousPath = lastRoutePathRef.current;
      lastRoutePathRef.current = currentPath;
      const segments = currentPath.split('/').filter(Boolean);
      const firstSegment = segments[0] ?? '';
      if (firstSegment !== 'tin-tuc') {
        setNewsArchiveOpen(false);
      }
      if (
        firstSegment !== 'uu-dai-noi-bat' &&
        firstSegment !== 'khuyen-mai' &&
        firstSegment !== 'promotions'
      ) {
        setPromotionsPageOpen(false);
      }
      if (firstSegment !== 'tra-cuu-don-hang') {
        setOrderLookupOpen(false);
        setActiveOrderCode(null);
      }
      if (firstSegment !== 'tai-khoan') {
        setAccountPageOpen(false);
      }

      if (firstSegment !== 'mua-sam-theo-thuong-hieu') {
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
      }

      if (firstSegment === 'tai-khoan') {
        if (!currentUserRef.current) {
          updatePath('/', true);
          setAccountPageOpen(false);
          setAccountOpen(true);
          return;
        }
        productReturnPathRef.current = null;
        setCartOpen(false);
        setSelectedProduct(null);
        setActiveArticle(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        setOrderLookupOpen(false);
        setNewsArchiveOpen(false);
        setPromotionsPageOpen(false);
        setAccountPageOpen(true);
        return;
      }

      if (
        firstSegment === 'uu-dai-noi-bat' ||
        firstSegment === 'khuyen-mai' ||
        firstSegment === 'promotions'
      ) {
        productReturnPathRef.current = null;
        setCartOpen(false);
        setSelectedProduct(null);
        setActiveArticle(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        setOrderLookupOpen(false);
        setNewsArchiveOpen(false);
        setPromotionsPageOpen(true);
        return;
      }

      if (firstSegment === 'tin-tuc') {
        productReturnPathRef.current = null;
        setCartOpen(false);
        setSelectedProduct(null);
        setActiveArticle(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        setOrderLookupOpen(false);
        setPromotionsPageOpen(false);
        setNewsArchiveOpen(true);
        return;
      }

      if (firstSegment === 'tra-cuu-don-hang') {
        productReturnPathRef.current = null;
        setCartOpen(false);
        setSelectedProduct(null);
        setActiveArticle(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        setNewsArchiveOpen(false);
        setOrderLookupOpen(true);
        setActiveOrderCode(segments[1] ?? null);
        return;
      }

      if (!firstSegment) {
        if (querySearch) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveArticle(null);
          setActiveBrandPage(null);
          setActiveBrandCategory(null);
          setFilters((prev) => ({ ...prev, searchQuery: querySearch }));
          setActiveFeaturedCategory({
            ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
            name: `Kết quả tìm kiếm cho “${querySearch}”`,
          });
          setExplorerInitialFilters({ searchQuery: querySearch });
          return;
        }

        if (previousPath !== '/') {
          setSuppressCategoryHover(true);
          applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all' });
        }
        productReturnPathRef.current = null;
        setSelectedProduct(null);
        setActiveArticle(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      if (firstSegment === 'bai-viet' && segments[1]) {
        const slug = toSeoSlug(segments[1]);
        const matchedGuide = KNOWLEDGE_GUIDES.find((g) => toSeoSlug(g.title) === slug);
        const matchedNews = FEATURED_NEWS.find((n) => toSeoSlug(n.title) === slug);
        if (matchedGuide) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage(null);
          setActiveBrandCategory(null);
          setActiveFeaturedCategory(null);
          setExplorerInitialFilters(undefined);
          setActiveArticle({
            title: matchedGuide.title,
            slug,
            categoryLabel: `${matchedGuide.tag} · ${matchedGuide.readTime}`,
            summary: matchedGuide.summary,
            content: matchedGuide.bulletPoints,
          });
          return;
        }
        if (matchedNews) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage(null);
          setActiveBrandCategory(null);
          setActiveFeaturedCategory(null);
          setExplorerInitialFilters(undefined);
          setActiveArticle({
            title: matchedNews.title,
            slug,
            categoryLabel: matchedNews.category,
            publishedAt: matchedNews.publishedAt,
            summary: matchedNews.summary,
            content: matchedNews.content,
            imageUrl: matchedNews.imageUrl,
            relatedProductId: matchedNews.relatedProductId,
          });
          return;
        }
      }

      if (firstSegment === 'mua-sam-theo-thuong-hieu') {
        if (segments.length === 1) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage('all');
          setActiveBrandCategory(null);
          setActiveFeaturedCategory(null);
          setExplorerInitialFilters(undefined);
          setFilters((prev) => ({ ...prev, brand: 'all', subCategory: '' }));
          return;
        }

        const brand = STORE_PRODUCTS.find(
          (item) => toPathSlug(item.brand) === toPathSlug(segments[1])
        )?.brand;
        if (segments.length === 2 && brand) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage(brand);
          setActiveBrandCategory(null);
          setActiveFeaturedCategory(null);
          setExplorerInitialFilters(undefined);
          setFilters((prev) => ({ ...prev, brand, subCategory: '' }));
          return;
        }

        if (segments.length === 3 && brand) {
          const brandSubCategory = STORE_PRODUCTS.find(
            (item) =>
              item.brand === brand &&
              toPathSlug(item.subCategory) === toPathSlug(segments[2])
          )?.subCategory;
          if (brandSubCategory) {
            productReturnPathRef.current = null;
            setSelectedProduct(null);
            setActiveBrandPage(brand);
            setActiveBrandCategory(brandSubCategory);
            setActiveFeaturedCategory({
              ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
              name: `Thương hiệu ${brand}`,
              tagline: `Sản phẩm ${brandSubCategory} chính hãng ${brand} tại GPA Tools`,
            });
            setExplorerInitialFilters({ brand, subCategory: brandSubCategory });
            setFilters((prev) => ({ ...prev, brand, subCategory: brandSubCategory }));
            return;
          }
          updatePath(getBrandUrl(brand), true);
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage(brand);
          setActiveBrandCategory(null);
          setActiveFeaturedCategory(null);
          setExplorerInitialFilters(undefined);
          return;
        }

        updatePath('/', true);
        setSelectedProduct(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      const lastSegment = segments[segments.length - 1];
      const product = STORE_PRODUCTS.find((item) => toPathSlug(item.slug) === lastSegment);
      if (product) {
        productReturnPathRef.current = null;
        setSelectedProduct(product);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      const category = STORE_CATEGORIES.find((item) => item.id === firstSegment);
      if (category) {
        const matchedFeaturedRoute =
          segments.length >= 2
            ? FEATURED_CATEGORIES_16.find(
                (item) =>
                  (item.categoryId ?? item.id) === category.id &&
                  toPathSlug(item.routeSegment ?? item.id) === toPathSlug(segments[1])
              )
            : undefined;
        const routedFeaturedCategory =
          matchedFeaturedRoute &&
          (matchedFeaturedRoute.routeSegment !== undefined || segments.length >= 3)
            ? matchedFeaturedRoute
            : undefined;
        if (routedFeaturedCategory) {
          const routedSubCategory = segments[2]
            ? getCategoryProducts(routedFeaturedCategory).find(
                (item) => toPathSlug(item.subCategory) === toPathSlug(segments[2])
              )?.subCategory
            : undefined;
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage(null);
          setActiveFeaturedCategory(routedFeaturedCategory);
          setExplorerInitialFilters(
            routedSubCategory
              ? { categoryId: category.id, subCategory: routedSubCategory }
              : undefined
          );
          return;
        }

        const subCategory = segments[1]
          ? STORE_PRODUCTS.find(
              (item) =>
                item.categoryId === category.id &&
                toPathSlug(item.subCategory) === segments[1]
            )?.subCategory
          : undefined;
        const categoryItem: FeaturedCategoryItem = {
          id: category.id,
          name: category.name,
          tagline: category.description,
          visualKind: category.visualKind,
          accentColor: '#DC2626',
          categoryId: category.id,
        };
        productReturnPathRef.current = null;
        setSelectedProduct(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(categoryItem);
        setExplorerInitialFilters(
          subCategory ? { categoryId: category.id, subCategory } : undefined
        );
        return;
      }

      const featuredCategory =
        FEATURED_CATEGORIES_16.find((item) => item.id === firstSegment) ??
        SPECIAL_SHOWCASE_CATEGORIES[firstSegment];
      if (featuredCategory) {
        productReturnPathRef.current = null;
        setSelectedProduct(null);
        setActiveBrandPage(null);
        setActiveBrandCategory(null);
        setActiveFeaturedCategory(featuredCategory);
        setExplorerInitialFilters(undefined);
        return;
      }

      updatePath('/', true);
      setSelectedProduct(null);
      setActiveBrandPage(null);
      setActiveFeaturedCategory(null);
      setExplorerInitialFilters(undefined);
    };

    showCurrentRoute();
    window.addEventListener('popstate', showCurrentRoute);
    return () => window.removeEventListener('popstate', showCurrentRoute);
  }, []);

  const handleExploreGroupById = (
    featuredGroupId: string,
    initialFilterOverrides?: Partial<FilterState>
  ) => {
    const special = SPECIAL_SHOWCASE_CATEGORIES[featuredGroupId];
    if (special) {
      handleOpenFeaturedCategory(special, initialFilterOverrides);
      return;
    }
    const featured = FEATURED_CATEGORIES_16.find((c) => c.id === featuredGroupId);
    if (featured) {
      handleOpenFeaturedCategory(featured, initialFilterOverrides);
      return;
    }
    const storeCat = STORE_CATEGORIES.find((c) => c.id === featuredGroupId);
    if (storeCat) {
      handleOpenFeaturedCategory(
        {
          id: storeCat.id,
          name: storeCat.name,
          tagline: storeCat.description,
          visualKind: storeCat.visualKind,
          accentColor: '#DC2626',
          categoryId: storeCat.id,
        },
        initialFilterOverrides
      );
      return;
    }
    handleOpenFeaturedCategory(FEATURED_CATEGORIES_16[0], initialFilterOverrides);
  };

  const scrollToCatalog = (targetCategoryId?: string) => {
    if (targetCategoryId && targetCategoryId !== 'all') {
      handleExploreGroupById(targetCategoryId);
      return;
    }
    productReturnPathRef.current = null;
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setSuppressCategoryHover(true);
    applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all' });
    updatePath('/');
    setSelectedProduct(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    window.setTimeout(() => {
      smoothScrollToElement('danh-muc');
    }, 40);
  };

  const handleNavigateSection = (sectionId: string) => {
    productReturnPathRef.current = null;
    setNewsArchiveOpen(false);
    setPromotionsPageOpen(false);
    setAccountPageOpen(false);
    setOrderLookupOpen(false);
    setActiveOrderCode(null);
    setSuppressCategoryHover(true);
    applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all' });
    updatePath('/');
    setSelectedProduct(null);
    setActiveBrandPage(null);
    setActiveBrandCategory(null);
    setActiveFeaturedCategory(null);
    window.setTimeout(() => {
      if (sectionId === 'danh-muc') {
        smoothScrollToElement('danh-muc');
        return;
      }
      if (sectionId === 'thuong-hieu') {
        smoothScrollToElement('thuong-hieu');
        return;
      }
      if (sectionId === 'showrooms') {
        smoothScrollToElement('showrooms');
        return;
      }
      if (sectionId === 'san-pham') {
        smoothScrollToElement('danh-muc');
      }
    }, 40);
  };

  const breadcrumbItems: BreadcrumbItem[] = [{ label: 'Trang chủ', href: '/' }];
  if (accountPageOpen && currentUser) {
    breadcrumbItems.push({ label: 'Tài khoản' });
  } else if (promotionsPageOpen) {
    breadcrumbItems.push({ label: 'Ưu đãi nổi bật & Khuyến mãi' });
  } else if (newsArchiveOpen) {
    breadcrumbItems.push({ label: 'Tin tức' });
  } else if (orderLookupOpen) {
    breadcrumbItems.push({ label: 'Tra cứu đơn hàng', href: '/tra-cuu-don-hang' });
    if (selectedOrder) {
      breadcrumbItems.push({ label: 'Chi tiết đơn hàng' });
    }
  } else if (selectedProduct) {
    const category = STORE_CATEGORIES.find((item) => item.id === selectedProduct.categoryId);
    if (category) {
      const categoryPath = `/${toPathSlug(category.id)}`;
      breadcrumbItems.push({ label: category.name, href: categoryPath });
      breadcrumbItems.push({
        label: selectedProduct.subCategory,
        href: `${categoryPath}/${toPathSlug(selectedProduct.subCategory)}`,
      });
    }
    breadcrumbItems.push({ label: selectedProduct.name });
  } else if (activeArticle) {
    if (activeArticleIsNews) {
      breadcrumbItems.push({ label: 'Tin tức', href: '/tin-tuc' });
    }
    breadcrumbItems.push({ label: activeArticle.title });
  } else if (activeBrandPage) {
    breadcrumbItems.push({
      label: 'Mua sắm theo thương hiệu',
      href: '/mua-sam-theo-thuong-hieu',
    });
    if (activeBrandPage === 'all') {
      breadcrumbItems.push({ label: 'Tất cả thương hiệu ủy quyền' });
    } else if (activeBrandCategory) {
      breadcrumbItems.push({
        label: activeBrandPage,
        href: getBrandUrl(activeBrandPage),
      });
      breadcrumbItems.push({ label: activeBrandCategory });
    } else {
      breadcrumbItems.push({ label: activeBrandPage });
    }
  } else if (activeFeaturedCategory) {
    const category = STORE_CATEGORIES.find(
      (item) =>
        item.id === activeFeaturedCategory.categoryId ||
        item.id === activeFeaturedCategory.id
    );
    if (category) {
      const hasFeaturedParent = activeFeaturedCategory.id !== category.id;
      breadcrumbItems.push({
        label: hasFeaturedParent ? activeFeaturedCategory.name : category.name,
        href: hasFeaturedParent
          ? getFeaturedCategoryUrl(activeFeaturedCategory)
          : `/${toPathSlug(category.id)}`,
      });
      if (explorerInitialFilters?.subCategory) {
        breadcrumbItems.push({ label: explorerInitialFilters.subCategory });
      }
    } else {
      breadcrumbItems.push({ label: activeFeaturedCategory.name });
    }
  }

  const handleBreadcrumbNavigate = (path: string) => {
    if (window.location.pathname === path) return;
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-[#FAFAFA] text-[#0A0A0A] flex flex-col pb-16 md:pb-0">
      {/* 1. Promo Banner + Dải tiện ích & Header tìm kiếm nâng cao + Tài khoản + Giỏ hàng */}
      <Header
        totalCartItems={totalCartItems}
        cartSubtotal={cartSubtotal}
        compareCount={compareIds.length}
        favoriteCount={favoriteIds.length}
        searchQuery={filters.searchQuery}
        currentUser={currentUser}
        onSearchChange={(q) => setFilters((prev) => ({ ...prev, searchQuery: q }))}
        onSearchSubmit={(q) => {
          const trimmed = q.trim();
          setFilters((prev) => ({ ...prev, searchQuery: trimmed }));
          handleOpenFeaturedCategory(
            {
              ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
              name: trimmed
                ? `Kết quả tìm kiếm cho “${trimmed}”`
                : 'Tất cả sản phẩm theo bộ lọc',
            },
            { searchQuery: trimmed }
          );
        }}
        onSelectProduct={handleOpenProduct}
        onSelectCategory={(categoryId) => {
          applyQuickFilter({ categoryId });
          handleExploreGroupById(categoryId);
        }}
        onSelectBrand={(brand) => {
          handleOpenBrandPage(brand);
        }}
        onOpenCart={() => setCartOpen(true)}
        onOpenOrderLookup={handleOpenOrderLookup}
        onGoHome={handleGoHome}
        onOpenAccount={handleOpenAccountPage}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenFavorites={() => setFavoritesOpen(true)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
        onOpenWarranty={() => setWarrantyOpen(true)}
        onNavigateSection={handleNavigateSection}
        onQuickDeals={handleOpenPromotionsPage}
      />

      {breadcrumbItems.length > 1 && (
        <Breadcrumbs items={breadcrumbItems} onNavigate={handleBreadcrumbNavigate} />
      )}

      {cartOpen ? (
        <CartDrawer
          open={cartOpen}
          items={cartItems}
          subtotal={cartSubtotal}
          currentUser={currentUser}
          orders={orders}
          onClose={() => setCartOpen(false)}
          onAddToCart={addToCart}
          onSelectProduct={handleOpenProduct}
          onUpdateQuantity={updateCartQuantity}
          onRemoveItem={removeFromCart}
          onPlaceOrder={placeOrder}
          onRequestLogin={() => setAccountOpen(true)}
        />
      ) : selectedProduct ? (
        <ProductDetailModal
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={handleCloseProduct}
          onSelectProduct={handleOpenProduct}
          onAddToCart={(product, variant, qty) => addToCart(product, variant, qty)}
          onBuyNow={(product, variant, qty) => {
            addToCart(product, variant, qty);
            setCartOpen(true);
          }}
        />
      ) : (
      <main className="min-w-0 w-full flex-1">
        {accountPageOpen && currentUser ? (
          <AccountPage
            currentUser={currentUser}
            orders={orders}
            favoriteProducts={favoriteProducts}
            onOpenLoginModal={() => setAccountOpen(true)}
            onUpdateProfile={(profile) => setCurrentUser(profile)}
            onLogout={() => {
              setCurrentUser(null);
              handleGoHome();
            }}
            onViewOrder={handleSelectOrder}
            onSelectProduct={handleOpenProduct}
            onAddToCart={(product) => addToCart(product, product.variants[0], 1)}
            onRemoveFavorite={toggleFavorite}
            onOpenPromotions={handleOpenPromotionsPage}
            onGoHome={handleGoHome}
          />
        ) : promotionsPageOpen ? (
          <PromotionsPage
            compareIds={compareIds}
            favoriteIds={favoriteIds}
            extraViewsById={extraViewsById}
            onSelectProduct={handleOpenProduct}
            onAddToCart={(product, variant, qty) => addToCart(product, variant, qty)}
            onBuyNow={(product, variant, qty) => {
              addToCart(product, variant, qty);
              setCartOpen(true);
            }}
            onToggleCompare={toggleCompare}
            onToggleFavorite={toggleFavorite}
            onSelectCategory={(catId) => handleExploreGroupById(catId)}
            onSelectBrand={handleOpenBrandPage}
          />
        ) : newsArchiveOpen ? (
          <NewsListingPage articles={FEATURED_NEWS} onSelectNews={handleSelectNews} />
        ) : orderLookupOpen ? (
          selectedOrder ? (
            <OrderDetailPage order={selectedOrder} />
          ) : (
            <OrderLookupPage
              orders={orders}
              initialPhone={orderLookupPhone}
              verificationMessage={
                activeOrderCode
                  ? 'Để bảo vệ thông tin đơn hàng, vui lòng tra cứu bằng số điện thoại đã dùng khi đặt hàng.'
                  : undefined
              }
              onPhoneChange={setOrderLookupPhone}
              onSelectOrder={handleSelectOrder}
            />
          )
        ) : activeArticle ? (
          <article className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F4F5] pb-4">
                <a
                  href={activeArticleIsNews ? '/tin-tuc' : '/'}
                  onClick={(e) => {
                    e.preventDefault();
                    if (activeArticleIsNews) {
                      handleOpenNewsArchive();
                    } else {
                      handleGoHome();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{activeArticleIsNews ? 'Quay lại tin tức' : 'Về trang chủ GPA Tools'}</span>
                </a>
                <span className="inline-flex items-center gap-1.5 rounded bg-[#FEF2F2] px-2.5 py-1 text-xs font-bold text-[#DC2626]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {activeArticle.categoryLabel}
                    {activeArticle.publishedAt ? ` · ${activeArticle.publishedAt}` : ''}
                  </span>
                </span>
              </div>

              <h1 className="mt-5 text-2xl font-bold leading-snug text-[#0A0A0A] sm:text-3xl">
                {activeArticle.title}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#52525B]">
                {activeArticle.summary}
              </p>

              {activeArticle.imageUrl && (
                <div className="mt-5 aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F4F4F5]">
                  <ProductImage
                    src={activeArticle.imageUrl}
                    alt={activeArticle.title}
                    visualKind={
                      (activeArticle.relatedProductId
                        ? STORE_PRODUCTS.find((p) => p.id === activeArticle.relatedProductId)?.visualKind
                        : undefined) ?? 'drill'
                    }
                    className="h-full w-full"
                  />
                </div>
              )}

              <div className="mt-6 space-y-3 text-[15px] leading-relaxed text-[#27272A]">
                {activeArticle.content.map((para, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-[#F4F4F5] bg-[#FAFAFA] p-3.5"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    <p>{para}</p>
                  </div>
                ))}
              </div>

              {(() => {
                const linked = activeArticle.relatedProductId
                  ? STORE_PRODUCTS.find((p) => p.id === activeArticle.relatedProductId)
                  : undefined;
                if (!linked) return null;
                return (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E4E4E7] bg-[#FEF2F2]/40 p-4">
                    <div>
                      <div className="text-xs font-bold uppercase text-[#DC2626]">
                        Thiết bị liên quan trong bài viết
                      </div>
                      <div className="mt-1 text-sm font-bold text-[#0A0A0A]">{linked.name}</div>
                      <div className="mt-0.5 font-mono text-base font-bold text-[#DC2626]">
                        {formatVND(linked.price)}
                      </div>
                    </div>
                    <a
                      href={getProductUrl(linked)}
                      onClick={(e) => {
                        e.preventDefault();
                        handleOpenProduct(linked);
                      }}
                      className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                    >
                      Xem chi tiết sản phẩm →
                    </a>
                  </div>
                );
              })()}
            </div>
          </article>
        ) : activeBrandPage && !activeBrandCategory ? (
          <BrandCatalogLanding
            brand={activeBrandPage === 'all' ? undefined : activeBrandPage}
            onSelectBrand={handleOpenBrandPage}
            onSelectBrandCategory={handleOpenBrandPage}
            onSelectProduct={handleOpenProduct}
          />
        ) : activeFeaturedCategory ? (
          <>
            {activeBrandPage && activeBrandPage !== 'all' && (
              <BrandCatalogLanding
                brand={activeBrandPage}
                selectedCategory={activeBrandCategory}
                onSelectBrand={handleOpenBrandPage}
                onSelectBrandCategory={handleOpenBrandPage}
                onSelectProduct={handleOpenProduct}
              />
            )}
            {/* Danh sách sản phẩm theo thương hiệu hoặc chuyên mục */}
            <CategoryExplorerPage
              key={`${activeBrandPage ?? ''}:${activeFeaturedCategory.id}:${explorerInitialFilters?.subCategory ?? ''}`}
              featuredCategory={activeFeaturedCategory}
              initialFilters={explorerInitialFilters}
              compareIds={compareIds}
              favoriteIds={favoriteIds}
              extraViewsById={extraViewsById}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              onOpenFavorites={() => setFavoritesOpen(true)}
              onSelectSubCategory={handleSelectSubCategory}
              onViewDetail={handleOpenProduct}
              onAddToCart={(product, variant, qty) => addToCart(product, variant, qty)}
              onBuyNow={(product, variant, qty) => {
                addToCart(product, variant, qty);
                setCartOpen(true);
              }}
              onToggleCompare={toggleCompare}
              onToggleFavorite={toggleFavorite}
            />
          </>
        ) : (
          <>
            {/* 2. Hero 2 cột + Dải 8 thương hiệu tự động chạy ngang */}
            <HeroShowcase
              activeCategoryId={filters.categoryId}
              activeBrand={filters.brand}
              suppressCategoryHover={suppressCategoryHover}
              onCategoryHoverSuppressionEnd={() => setSuppressCategoryHover(false)}
              onSelectBrand={handleOpenBrandPage}
              onSelectFilter={(partial) => {
                applyQuickFilter(partial);
                if (partial.brand !== undefined) {
                  handleOpenBrandPage(partial.brand);
                } else if (partial.categoryId && partial.categoryId !== 'all') {
                  handleExploreGroupById(partial.categoryId, partial);
                }
              }}
              onSelectProduct={handleOpenProduct}
              onOpenAdvisor={() => setAdvisorOpen(true)}
              onScrollToCatalog={(targetCat) => {
                if (!targetCat || targetCat === 'all') {
                  handleExploreGroupById('deal-hoi-hom-nay');
                } else {
                  scrollToCatalog(targetCat);
                }
              }}
            />

            {/* 3. Ảnh 2 (Trên): Deal hời mỗi ngày - Ưu đãi hot hôm nay */}
            <DailyDealsCarousel
              compareIds={compareIds}
              favoriteIds={favoriteIds}
              extraViewsById={extraViewsById}
              onSelectProduct={handleOpenProduct}
              onAddToCart={(product, qty) => addToCart(product, product.variants[0], qty)}
              onBuyNow={(product, qty) => {
                addToCart(product, product.variants[0], qty);
                setCartOpen(true);
              }}
              onToggleCompare={toggleCompare}
              onToggleFavorite={toggleFavorite}
              onViewAllDeals={() => handleExploreGroupById('deal-hoi-hom-nay')}
            />

            {/* Chức năng: Banner Đặc quyền thành viên (ảnh 2) đặt ngay trên mục Khám phá Danh mục nổi bật. */}
            {/* Liên quan: frontend/src/components/catalog/MemberPrivilegeBanner.tsx, FeaturedCategoryGrid, AccountModal (`setAccountOpen`) và nhóm deal. */}
            {/* Vị trí: frontend/src/App.tsx */}
            <MemberPrivilegeBanner
              onOpenAccount={handleOpenAccountPage}
              onViewDeals={() => handleExploreGroupById('deal-hoi-hom-nay')}
            />

            {/* 4. Ảnh 2 (Giữa): Khám phá Danh mục nổi bật (14 danh mục kèm thumbnails) */}
            <FeaturedCategoryGrid onSelectFeaturedCategory={handleOpenFeaturedCategory} />

            {/* Chức năng: Chuỗi khối sản phẩm nổi bật (banner máy khoan pin ảnh 1 nằm ngay trên mục Máy siết bulong). */}
            {/* Liên quan: frontend/src/components/catalog/ProductShowcaseSections.tsx. */}
            {/* Vị trí: frontend/src/App.tsx */}
            <ProductShowcaseSections
              compareIds={compareIds}
              favoriteIds={favoriteIds}
              extraViewsById={extraViewsById}
              onSelectProduct={handleOpenProduct}
              onAddToCart={(product, qty) => addToCart(product, product.variants[0], qty)}
              onBuyNow={(product, qty) => {
                addToCart(product, product.variants[0], qty);
                setCartOpen(true);
              }}
              onToggleCompare={toggleCompare}
              onToggleFavorite={toggleFavorite}
              onExploreGroup={handleExploreGroupById}
            />

            {/* 6. Ảnh 5 + image_d59d845d.png: Giải pháp cho người thợ -> Kiến thức & Hướng dẫn -> Review thực tế (TikTok) + Tin tức nổi bật */}
            <CommunityMediaSection
              onExploreGroup={handleExploreGroupById}
              onSelectProduct={handleOpenProduct}
              onShowAllNews={handleOpenNewsArchive}
              onBuyNow={(product) => {
                addToCart(product, product.variants[0], 1);
                setCartOpen(true);
              }}
            />

            {/* 8. Khu vực Tiêu chuẩn chọn máy & Hỗ trợ sau bán hàng */}
            <section
              id="lien-he"
              aria-label="Hỗ trợ chọn thiết bị và chính sách kỹ thuật"
              className="mx-auto max-w-[1360px] px-4 py-10 sm:py-12 sm:px-6 lg:px-8"
            >
              <div className="grid grid-cols-1 gap-8 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
                <div className="space-y-4 lg:col-span-7">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                    Hỗ trợ kỹ thuật tận tâm · GPA (Gia Phúc Ân) Tools
                  </p>
                  <h2
                    className="text-2xl font-bold tracking-tight text-[#0A0A0A] sm:text-3xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Chưa chắc nên chọn máy pin hay máy điện, công suất bao nhiêu là vừa tay?
                  </h2>
                  <p className="text-[15px] leading-relaxed text-[#52525B]">
                    Mua sai công suất vừa tốn chi phí, vừa dễ gây mỏi tay hoặc mất an toàn khi thi
                    công. GPA (Gia Phúc Ân) Tools cung cấp bảng so sánh thông số trực quan, công cụ
                    tư vấn kỹ thuật theo vật liệu thực tế và tổng đài hướng dẫn chi tiết cho người
                    lớn tuổi.
                  </p>
                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => setAdvisorOpen(true)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
                    >
                      <Compass className="h-4 w-4" aria-hidden="true" />
                      <span>Mở công cụ tư vấn chọn máy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWarrantyOpen(true)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                      <span>Tra cứu đơn & Bảo hành</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                    <div className="font-mono text-2xl font-bold text-[#0A0A0A] tabular-nums">
                      100%
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0A0A0A]">
                      Hàng chính hãng có tem chống giả
                    </div>
                    <p className="mt-1 text-xs text-[#52525B]">
                      Đền bù 200% giá trị nếu phát hiện hàng nhái, hàng kém chất lượng.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                    <div className="font-mono text-2xl font-bold text-[#DC2626] tabular-nums">
                      15 ngày
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0A0A0A]">
                      Đổi mới tận nơi nếu lỗi kỹ thuật
                    </div>
                    <p className="mt-1 text-xs text-[#52525B]">
                      Thủ tục đơn giản theo số điện thoại, không cần giữ hộp giấy phức tạp.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:col-span-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0A0A]">
                      <PhoneCall className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <span>Kỹ thuật viên trực tổng đài: 1800-6868 (Miễn phí)</span>
                    </div>
                    <p className="mt-1 text-xs text-[#52525B]">
                      Hướng dẫn lắp mũi khoan, thay đá cắt và bảo quản pin đúng cách qua điện thoại.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
      )}

      {/* Chân trang theo mẫu 4 cột + Bản đồ Showroom tương tác */}
      {!cartOpen && <Footer
        onSearchKeyword={(keyword) => {
          setFilters((prev) => ({ ...prev, searchQuery: keyword }));
          handleOpenFeaturedCategory(
            {
              ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
              name: `Thiết bị liên quan đến “${keyword}”`,
            },
            { searchQuery: keyword }
          );
        }}
        onOpenWarranty={() => setWarrantyOpen(true)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
      />}

      {!cartOpen && !selectedProduct && (
        <CompareSelectionBar
          products={compareProducts}
          onAddProduct={(product) => toggleCompare(product.id)}
          onRemoveProduct={toggleCompare}
          onClearAll={clearCompare}
          onCompare={() => setCompareOpen(true)}
        />
      )}

      {/* Các hộp thoại chức năng */}
      <CompareDrawer
        open={compareOpen}
        products={compareProducts}
        onClose={() => setCompareOpen(false)}
        onRemoveProduct={toggleCompare}
        onClearAll={clearCompare}
        onAddToCart={(product) => {
          addToCart(product, product.variants[0], 1);
          setCartOpen(true);
        }}
      />

      <FavoritesDrawer
        open={favoritesOpen}
        products={favoriteProducts}
        onClose={() => setFavoritesOpen(false)}
        onSelectProduct={handleOpenProduct}
        onAddToCart={(product) => addToCart(product, product.variants[0], 1)}
        onRemoveFavorite={toggleFavorite}
      />

      <TechnicalAdvisorModal
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        onSelectProduct={handleOpenProduct}
      />

      <WarrantyLookupModal
        open={warrantyOpen}
        orders={orders}
        onClose={() => setWarrantyOpen(false)}
      />

      <AccountModal
        open={accountOpen}
        currentUser={currentUser}
        onClose={() => setAccountOpen(false)}
        onLogin={(user) => setCurrentUser(user)}
        onLogout={() => {
          setCurrentUser(null);
          if (accountPageOpen) {
            handleGoHome();
          }
        }}
        resolveProfileByPhone={resolveProfileByPhone}
      />

      {/* Thanh công cụ nổi Quick Actions cố định phía dưới màn hình trên điện thoại */}
      {!cartOpen && !selectedProduct && (
        <MobileQuickActions
          currentUser={currentUser}
          onGoHome={handleGoHome}
          onNavigateToCategories={() => handleNavigateSection('danh-muc')}
          onOpenNotifications={handleOpenPromotionsPage}
          onOpenAccount={handleOpenAccountPage}
        />
      )}
      <PromoPopupModal
        suppressed={
          cartOpen ||
          Boolean(selectedProduct) ||
          promotionsPageOpen ||
          accountPageOpen ||
          compareOpen ||
          favoritesOpen ||
          advisorOpen ||
          warrantyOpen ||
          accountOpen
        }
        onVisibilityChange={setPromoPopupOpen}
        onExploreDeals={handleOpenPromotionsPage}
      />

      <FloatingSupportActions
        visible={
          !cartOpen &&
          !selectedProduct &&
          !compareOpen &&
          !favoritesOpen &&
          !advisorOpen &&
          !warrantyOpen &&
          !accountOpen &&
          !promoPopupOpen
        }
      />
    </div>
  );
}
