import React from 'react';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { FeaturedCategoryItem } from '../../types/store';
import { CategoryDirectoryItem } from '../../utils/categoryHierarchy';
import { getCategoryChildUrl } from '../../utils/seoUrls';
import { ProductImage } from '../common/ProductImage';

interface CategoryLandingPageProps {
  category: FeaturedCategoryItem;
  overview?: string;
  subCategories: CategoryDirectoryItem[];
  onSelectSubCategory: (subCategory: string) => void;
}

export const CategoryLandingPage: React.FC<CategoryLandingPageProps> = ({
  category,
  overview,
  subCategories,
  onSelectSubCategory,
}) => (
  <section className="mx-auto min-h-[60vh] w-full max-w-[1360px] flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 sm:pb-24 md:pb-8 lg:px-8">
    <header className="mb-5">
      <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-[#009B70]">
        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        <span>Danh mục sản phẩm</span>
      </div>
      <h1 className="text-2xl font-bold text-[#172033] sm:text-3xl">{category.name}</h1>
      <p className="mt-2 max-w-4xl text-sm leading-6 text-[#526178]">
        {category.tagline}
      </p>
      {overview && (
        <p className="mt-2 max-w-4xl text-sm leading-6 text-[#526178]">
          {overview}
        </p>
      )}
    </header>

    <section aria-label={`Danh mục con ${category.name}`}>
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-2">
        <h2 className="text-base font-bold text-[#172033] sm:text-lg">
          Chọn danh mục con
        </h2>
        <span className="text-xs text-[#64748B]">
          {subCategories.length} danh mục
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
        {subCategories.map(({ subCategory, productCount, representativeProduct }) => (
          <a
            key={subCategory}
            href={getCategoryChildUrl(category, subCategory)}
            onClick={(event) => {
              event.preventDefault();
              onSelectSubCategory(subCategory);
            }}
            className="group flex min-w-0 flex-col items-center border border-[#E2E8F0] bg-white p-3 text-center transition-colors hover:border-[#DC2626] hover:text-[#DC2626]"
          >
            <div className="aspect-square w-full overflow-hidden bg-white">
              <ProductImage
                src={representativeProduct.imageUrl}
                alt={subCategory}
                visualKind={representativeProduct.visualKind}
                accentColor={representativeProduct.colorHex ?? category.accentColor}
                loading="lazy"
                className="h-full w-full transition-transform duration-200 group-hover:scale-105"
              />
            </div>
            <span className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-[#172033] group-hover:text-[#DC2626]">
              {subCategory}
            </span>
            <span className="mt-1 text-xs text-[#64748B]">
              ({productCount})
            </span>
            <span className="sr-only">
              Xem {productCount} sản phẩm trong danh mục {subCategory}
            </span>
            <ArrowRight className="mt-1 h-4 w-4 text-[#009B70] group-hover:text-[#DC2626]" aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  </section>
);
