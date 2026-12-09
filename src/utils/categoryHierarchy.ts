import { STORE_PRODUCTS } from '../data/products';
import { FeaturedCategoryItem, Product } from '../types/store';

export interface CategoryDirectoryItem {
  subCategory: string;
  productCount: number;
  representativeProduct: Product;
}

export function getCategoryProducts(featuredCategory: FeaturedCategoryItem): Product[] {
  if (featuredCategory.id === 'tat-ca-ket-qua') {
    return STORE_PRODUCTS;
  }
  if (featuredCategory.id === 'deal-hoi-hom-nay') {
    return STORE_PRODUCTS.filter(
      (product) =>
        product.isDailyDeal ||
        (product.originalPrice !== undefined && product.originalPrice > product.price)
    );
  }
  if (featuredCategory.id === 'combo-gia-tot') {
    return STORE_PRODUCTS.filter(
      (product) =>
        product.isCombo ||
        (product.categoryId === 'dung-cu-dung-pin' &&
          product.variants.some(
            (variant) =>
              variant.label.toLowerCase().includes('bộ') ||
              variant.label.toLowerCase().includes('combo')
          ))
    );
  }
  if (featuredCategory.id === 'do-nghe') {
    return STORE_PRODUCTS.filter(
      (product) =>
        product.featuredGroup === 'do-nghe' ||
        product.featuredGroup === 'thang-nhom' ||
        product.categoryId === 'dung-cu-cam-tay' ||
        product.categoryId === 'thiet-bi-kiem-tra-do-luong'
    );
  }

  const direct = STORE_PRODUCTS.filter(
    (product) => product.featuredGroup === featuredCategory.id
  );
  if (featuredCategory.id === 'may-han' && direct.length > 0) {
    const accessories = STORE_PRODUCTS.filter(
      (product) => product.featuredGroup === 'phu-kien-may-han'
    );
    return [...direct, ...accessories];
  }
  if (direct.length > 0) return direct;
  if (featuredCategory.categoryId) {
    return STORE_PRODUCTS.filter(
      (product) => product.categoryId === featuredCategory.categoryId
    );
  }
  return STORE_PRODUCTS;
}

export function buildCategoryDirectoryItems(products: Product[]): CategoryDirectoryItem[] {
  const grouped = new Map<string, Product[]>();
  products.forEach((product) => {
    const subCategory = product.subCategory.trim();
    if (!subCategory) return;
    grouped.set(subCategory, [...(grouped.get(subCategory) ?? []), product]);
  });

  return Array.from(grouped, ([subCategory, items]) => ({
    subCategory,
    productCount: items.length,
    representativeProduct:
      items.find((product) => Boolean(product.imageUrl)) ?? items[0],
  }));
}
