/**
 * [FE-07] Purpose: Displays the brand directory, brand categories landing page, or compact brand-category header.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 */
import React, { useMemo } from 'react';
import { ArrowRight, BadgeCheck, LayoutGrid, PackageSearch } from 'lucide-react';
import { FEATURED_8_BRANDS, STORE_CATEGORIES } from '../../data/categories';
import { STORE_PRODUCTS } from '../../data/products';
import { Product } from '../../types/store';
import { buildCategoryDirectoryItems } from '../../utils/categoryHierarchy';
import { getBrandUrl } from '../../utils/seoUrls';
import { BrandLogoMark, getBrandMeta } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-07-S01] Purpose: Defines the props contract for brand catalog landing.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
interface BrandCatalogLandingProps {
  brand?: string;
  selectedCategory?: string | null;
  onSelectBrand: (brand: string) => void;
  onSelectBrandCategory?: (brand: string, subCategory: string) => void;
  onSelectProduct: (product: Product) => void;
}

/**
 * [FE-07-S02] Purpose: Provides the brand descriptions configuration or data used by this module.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
const BRAND_DESCRIPTIONS: Record<string, string> = {
  Makita: 'Thương hiệu dụng cụ điện Nhật Bản với danh mục máy pin, máy điện và phụ kiện phục vụ công việc chuyên nghiệp.',
  Total: 'Thương hiệu dụng cụ đa dụng, cung cấp nhiều lựa chọn thiết thực cho gia đình và công trình với mức giá hợp lý.',
  DCK: 'Thương hiệu dụng cụ công trình nổi bật với các dòng máy khoan, máy mài và thiết bị phục vụ thi công.',
  Dekton: 'Thương hiệu dụng cụ đa dạng, nổi bật với hệ máy pin, máy rửa xe và thiết bị cho xưởng dịch vụ.',
  Hukan: 'Thương hiệu dụng cụ tập trung vào các dòng máy pin mạnh mẽ, linh hoạt cho công việc sửa chữa và thi công.',
  Bosch: 'Thương hiệu công nghệ Đức với các dòng dụng cụ điện, thiết bị đo lường và giải pháp thi công chính xác.',
  Milwaukee: 'Thương hiệu dụng cụ chuyên nghiệp đến từ Mỹ, nổi bật với hệ sinh thái máy pin và thiết bị công trường.',
  'DeWalt': 'Thương hiệu dụng cụ chuyên nghiệp của Mỹ với các dòng máy pin, máy điện và phụ kiện cho công trường.',
  Jasic: 'Thương hiệu máy hàn Inverter công nghiệp hàng đầu với các dòng máy hàn Que, MIG và TIG bền bỉ.',
  Stanley: 'Thương hiệu dụng cụ cầm tay & đồ nghề cơ khí lâu đời từ Mỹ với độ bền tiêu chuẩn xưởng.',
  Akuza: 'Thương hiệu thiết bị đo lường và máy cân bằng Laser tia xanh siêu sáng chuẩn công trình.',
  Nikawa: 'Thương hiệu thang nhôm rút gọn, thang chữ A và xe đẩy hàng đạt chuẩn an toàn EN131.',
  Yupai: 'Thương hiệu thiết bị gia dụng công nghiệp và dụng cụ hỗ trợ thi công gọn nhẹ.',
  DCA: 'Thương hiệu dụng cụ điện công trình giá hợp lý, phụ tùng phổ biến dễ thay thế.',
};

const BRAND_ALPHABET = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/**
 * [FE-07-S03] Purpose: Returns brand description data derived from its inputs.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
function getBrandDescription(brand: string): string {
  return (
    BRAND_DESCRIPTIONS[brand] ??
    `Khám phá các sản phẩm ${brand} đang được phân phối tại GPA Tools cùng thông tin và lựa chọn phù hợp cho công việc của bạn.`
  );
}

/**
 * [FE-07-S04] Purpose: Provides the brand catalog landing configuration or data used by this module.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
export const BrandCatalogLanding: React.FC<BrandCatalogLandingProps> = ({
  brand,
  selectedCategory,
  onSelectBrand,
  onSelectBrandCategory,
}) => {
  const productsByBrand = useMemo(() => {
    const grouped = new Map<string, Product[]>();
    STORE_PRODUCTS.forEach((product) => {
      grouped.set(product.brand, [...(grouped.get(product.brand) ?? []), product]);
    });
    return grouped;
  }, []);

  const brandSections = useMemo(() => {
    const sections = new Map<string, string[]>();
    const allBrandNames = Array.from(
      new Set([...FEATURED_8_BRANDS, ...STORE_PRODUCTS.map((product) => product.brand)])
    );
    allBrandNames.forEach((brandName) => {
      const firstCharacter = brandName.trim().charAt(0).toUpperCase();
      const letter = /^[A-Z]$/.test(firstCharacter) ? firstCharacter : '#';
      sections.set(letter, [...(sections.get(letter) ?? []), brandName]);
    });
    return sections;
  }, []);

  const brandProducts = useMemo(
    () => (brand ? productsByBrand.get(brand) ?? [] : []),
    [brand, productsByBrand]
  );

  const brandCategories = useMemo(
    () => buildCategoryDirectoryItems(brandProducts),
    [brandProducts]
  );

  if (!brand) {
    return (
      <section className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <BadgeCheck className="mt-1 h-6 w-6 shrink-0 text-[#15803D]" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                GPA (Gia Phúc Ân) Tools
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A0A0A] sm:text-3xl">
                Tất cả thương hiệu ủy quyền
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#52525B]">
                Lựa chọn sản phẩm chính hãng từ các thương hiệu dụng cụ được GPA Tools phân phối.
                Nhấn vào thương hiệu để xem các danh mục sản phẩm thuộc hãng đó.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-3">
            <nav
              aria-label="Điều hướng thương hiệu theo chữ cái"
              className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col overflow-y-auto rounded-lg bg-[#F4F4F5] p-1 text-center"
            >
              {BRAND_ALPHABET.map((letter) =>
                brandSections.has(letter) ? (
                  <a
                    key={letter}
                    href={`#brand-section-${letter}`}
                    aria-label={`Thương hiệu chữ ${letter}`}
                    className="flex h-5 shrink-0 items-center justify-center rounded text-[11px] font-semibold text-[#27272A] hover:bg-white hover:text-[#DC2626]"
                  >
                    {letter}
                  </a>
                ) : (
                  <span
                    key={letter}
                    aria-disabled="true"
                    className="flex h-5 shrink-0 items-center justify-center text-[11px] text-[#A1A1AA]"
                  >
                    {letter}
                  </span>
                )
              )}
            </nav>

            <div className="min-w-0 space-y-5">
              {BRAND_ALPHABET.filter((letter) => brandSections.has(letter)).map((letter) => (
                <section
                  key={letter}
                  id={`brand-section-${letter}`}
                  className="scroll-mt-24"
                >
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-[#27272A]">
                    <span>{letter}</span>
                    <span className="h-px flex-1 bg-[#E4E4E7]" />
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(brandSections.get(letter) ?? []).map((brandName) => {
                      const items = productsByBrand.get(brandName) ?? [];
                      const categoryCount = buildCategoryDirectoryItems(items).length;
                      const meta = getBrandMeta(brandName);
                      return (
                        <a
                          key={brandName}
                          href={getBrandUrl(brandName)}
                          onClick={(e) => {
                            e.preventDefault();
                            onSelectBrand(brandName);
                          }}
                          className="group rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-left transition-colors hover:border-[#DC2626] hover:bg-[#FEF2F2]"
                        >
                          <span className="flex items-center gap-3">
                            <BrandLogoMark brand={brandName} />
                            <span className="min-w-0">
                              <span className="block font-semibold text-[#0A0A0A] group-hover:text-[#DC2626]">
                                {brandName}
                              </span>
                              <span className="block truncate text-xs text-[#52525B]">
                                {meta.tagline}
                              </span>
                            </span>
                            <ArrowRight
                              className="ml-auto h-4 w-4 shrink-0 text-[#A1A1AA] group-hover:text-[#DC2626]"
                              aria-hidden="true"
                            />
                          </span>
                          <span className="mt-3 flex items-center gap-1.5 text-xs text-[#52525B]">
                            <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                            {categoryCount} danh mục · {items.length} sản phẩm
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const brandMeta = getBrandMeta(brand);

  // Step 3: Brand + Selected Category compact banner + quick category switcher above product list
  if (selectedCategory) {
    return (
      <section className="mx-auto max-w-[1360px] px-4 pt-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BrandLogoMark brand={brand} size="md" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={getBrandUrl(brand)}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectBrand(brand);
                    }}
                    className="text-xs font-semibold text-[#DC2626] hover:underline"
                  >
                    ← Tất cả danh mục {brand}
                  </a>
                  <span className="text-xs text-[#D4D4D8]">|</span>
                  <span className="text-xs font-medium text-[#71717A]">{brandMeta.tagline}</span>
                </div>
                <h1 className="mt-1 text-xl font-bold tracking-tight text-[#0A0A0A] sm:text-2xl">
                  {brand} — {selectedCategory}
                </h1>
              </div>
            </div>
          </div>

          {brandCategories.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F4F4F5] pt-3.5">
              <span className="text-xs font-semibold text-[#52525B]">
                Danh mục khác của {brand}:
              </span>
              {brandCategories.map(({ subCategory, productCount }) => {
                const isActive = subCategory === selectedCategory;
                return (
                  <a
                    key={subCategory}
                    href={getBrandUrl(brand, subCategory)}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectBrandCategory?.(brand, subCategory);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                        : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#27272A] hover:border-[#DC2626] hover:text-[#DC2626]'
                    }`}
                  >
                    <span>{subCategory}</span>
                    <span className="text-[11px] opacity-75">({productCount})</span>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  // Step 2: Brand Landing — show the brand's product categories first
  return (
    <section className="mx-auto min-h-[60vh] max-w-[1360px] px-4 py-6 pb-20 sm:px-6 sm:py-8 md:pb-10 lg:px-8">
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-7">
        <a
          href="/mua-sam-theo-thuong-hieu"
          onClick={(e) => {
            e.preventDefault();
            onSelectBrand('all');
          }}
          className="mb-4 inline-block text-xs font-semibold text-[#DC2626] hover:underline"
        >
          ← Tất cả thương hiệu
        </a>

        <div className="flex flex-col gap-4 border-b border-[#E4E4E7] pb-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <BrandLogoMark brand={brand} size="md" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                Thương hiệu chính hãng
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-[#0A0A0A] sm:text-3xl">
                {brand}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#52525B]">
                {getBrandDescription(brand)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="rounded-lg bg-[#F4F4F5] px-3 py-1.5 text-xs font-medium text-[#27272A]">
              {brandMeta.tagline}
            </span>
            <span className="rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#15803D]">
              {brandCategories.length} danh mục · {brandProducts.length} sản phẩm
            </span>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LayoutGrid className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0A0A0A] sm:text-xl">
                Danh mục sản phẩm {brand}
              </h2>
            </div>
            <span className="text-xs font-medium text-[#52525B]">
              Chọn danh mục để xem sản phẩm của hãng {brand}
            </span>
          </div>

          {brandCategories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] p-8 text-center text-sm text-[#52525B]">
              Hiện chưa có danh mục sản phẩm nào cho thương hiệu {brand}.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
              {brandCategories.map(({ subCategory, productCount, representativeProduct }) => {
                const parentCategory = STORE_CATEGORIES.find(
                  (cat) => cat.id === representativeProduct.categoryId
                )?.name;
                return (
                  <a
                    key={subCategory}
                    href={getBrandUrl(brand, subCategory)}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectBrandCategory?.(brand, subCategory);
                    }}
                    className="group flex min-w-0 flex-col rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5 text-left transition-all hover:border-[#DC2626] hover:bg-white hover:shadow-sm"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#F4F4F5] bg-white p-2">
                      <ProductImage
                        src={representativeProduct.imageUrl}
                        alt={`${brand} ${subCategory}`}
                        visualKind={representativeProduct.visualKind}
                        brand={brand}
                        loading="lazy"
                        className="h-full w-full transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    {parentCategory && (
                      <span className="mt-2.5 truncate text-[11px] font-medium text-[#71717A]">
                        {parentCategory}
                      </span>
                    )}
                    <span className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-[#0A0A0A] group-hover:text-[#DC2626]">
                      {subCategory}
                    </span>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2.5 text-xs">
                      <span className="font-medium text-[#52525B]">
                        {productCount} sản phẩm
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#DC2626]">
                        <span>Xem</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
