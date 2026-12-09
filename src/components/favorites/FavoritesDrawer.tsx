/**
 * @file src/components/favorites/FavoritesDrawer.tsx
 * @description Ngăn kéo "Mục yêu thích" hiển thị các công cụ & thiết bị mà khách hàng đã nhấn Thích (Heart),
 * cho phép xem nhanh chi tiết, thêm trực tiếp vào giỏ hàng hoặc bỏ thích.
 * [FE-23] Purpose: Displays favorites with view, purchase, and remove actions.
 * Related: App.tsx, useStoreState.ts, ProductImage.tsx.
*/

import React, { useEffect } from 'react';
import { Heart, ShoppingCart, Trash2, X } from 'lucide-react';
import { Product } from '../../types/store';
import { calcDiscountPercent, formatVND } from '../../utils/formatters';
import { BrandLogoMark } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-23-S01] Purpose: Defines the props contract for favorites drawer.
 * Related: App.tsx, useStoreState.ts, ProductImage.tsx.
 * File: src/components/favorites/FavoritesDrawer.tsx.
 */
interface FavoritesDrawerProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onRemoveFavorite: (productId: string) => void;
}

/**
 * [FE-23-S02] Purpose: Renders the favorites drawer interface and connects its props to storefront behavior.
 * Related: App.tsx, useStoreState.ts, ProductImage.tsx.
 * File: src/components/favorites/FavoritesDrawer.tsx.
 */
export const FavoritesDrawer: React.FC<FavoritesDrawerProps> = ({
  open,
  products,
  onClose,
  onSelectProduct,
  onAddToCart,
  onRemoveFavorite,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách sản phẩm yêu thích"
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Đầu ngăn kéo */}
        <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 fill-[#DC2626] text-[#DC2626]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0A0A0A]">
              Mục yêu thích ({products.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng mục yêu thích"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#27272A] hover:bg-[#F4F4F5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Danh sách sản phẩm yêu thích */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {products.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
                <Heart className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="mt-4 text-base font-bold text-[#0A0A0A]">
                Chưa có sản phẩm nào trong mục yêu thích
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-[#52525B]">
                Hãy nhấn biểu tượng trái tim trên các sản phẩm bạn quan tâm để lưu lại xem sau hoặc đặt mua nhanh.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {products.map((product) => {
                const discount = calcDiscountPercent(product.price, product.originalPrice);
                return (
                  <li
                    key={product.id}
                    className="flex gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProduct(product);
                      }}
                      className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-white cursor-pointer"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        visualKind={product.visualKind}
                        brand={product.brand}
                        loading="lazy"
                        className="h-full w-full"
                      />
                    </button>

                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52525B]">
                          <BrandLogoMark brand={product.brand} size="xs" />
                          <span>{product.brand}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(product);
                          }}
                          className="mt-1 line-clamp-2 text-left text-sm font-semibold leading-snug text-[#0A0A0A] hover:text-[#DC2626] cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                            {formatVND(product.price)}
                          </span>
                          {discount && (
                            <span className="text-[11px] font-semibold text-[#15803D]">
                              -{discount}%
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAddToCart(product)}
                            aria-label={`Thêm ${product.name} vào giỏ hàng`}
                            className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#0A0A0A] px-2.5 text-xs font-semibold text-white hover:bg-[#DC2626] transition-colors cursor-pointer"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Thêm</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFavorite(product.id)}
                            aria-label={`Bỏ ${product.name} khỏi mục yêu thích`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
