/**
 * @file src/components/compare/CompareDrawer.tsx
 * @description Hộp thoại so sánh song song tối đa 3 thiết bị (lấy cảm hứng từ Acme Tools & CellphoneS),
 * giúp người dùng dễ dàng đối chiếu công suất, lực siết, trọng lượng, thời hạn bảo hành và giá bán.
 * [FE-22] Purpose: Compares product specifications and provides remove and purchase actions.
 * Related: App.tsx, useStoreState.ts, types/store.ts.
*/

import React, { useEffect } from 'react';
import { GitCompareArrows, ShoppingCart, Trash2, X } from 'lucide-react';
import { Product } from '../../types/store';
import { formatVND, getPowerSourceLabel } from '../../utils/formatters';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-22-S01] Purpose: Defines the props contract for compare drawer.
 * Related: App.tsx, useStoreState.ts, types/store.ts.
 * File: src/components/compare/CompareDrawer.tsx.
 */
interface CompareDrawerProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemoveProduct: (productId: string) => void;
  onClearAll: () => void;
  onAddToCart: (product: Product) => void;
}

/**
 * [FE-22-S02] Purpose: Renders the compare drawer interface and connects its props to storefront behavior.
 * Related: App.tsx, useStoreState.ts, types/store.ts.
 * File: src/components/compare/CompareDrawer.tsx.
 */
export const CompareDrawer: React.FC<CompareDrawerProps> = ({
  open,
  products,
  onClose,
  onRemoveProduct,
  onClearAll,
  onAddToCart,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-6"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#E4E4E7] bg-white px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <GitCompareArrows className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
            <h2 id="compare-title" className="text-lg font-bold text-[#0A0A0A]">
              So sánh thông số thiết bị ({products.length}/3)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {products.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="min-h-[40px] rounded-lg border border-[#D4D4D8] px-3 py-1.5 text-xs font-semibold text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
              >
                Xóa tất cả
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng so sánh"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#27272A] hover:bg-[#F4F4F5] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] p-10 text-center">
              <p className="text-base font-semibold text-[#0A0A0A]">
                Chưa có thiết bị nào được chọn để so sánh
              </p>
              <p className="mt-1.5 text-sm text-[#52525B]">
                Nhấn nút &ldquo;So sánh&rdquo; trên tối đa 3 thẻ sản phẩm để đặt cạnh nhau và đối
                chiếu thông số trước khi mua.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-[44px] rounded-lg bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DC2626] cursor-pointer"
              >
                Quay lại chọn sản phẩm
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4E4E7]">
                    <th className="w-44 p-3 align-top text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                      Tiêu chí đối chiếu
                    </th>
                    {products.map((product) => (
                      <th key={product.id} className="w-64 p-3 align-top">
                        <div className="relative rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3">
                          <button
                            type="button"
                            onClick={() => onRemoveProduct(product.id)}
                            aria-label={`Bỏ ${product.name} khỏi so sánh`}
                            className="absolute top-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-md bg-white text-[#52525B] shadow-sm hover:text-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[#F4F4F5]">
                            <ProductImage
                              src={product.imageUrl}
                              alt={product.name}
                              visualKind={product.visualKind}
                              brand={product.brand}
                              className="h-full w-full"
                            />
                          </div>
                          <div className="mt-3 text-xs font-semibold uppercase text-[#52525B]">
                            {product.brand}
                          </div>
                          <div className="mt-0.5 line-clamp-2 text-sm font-bold text-[#0A0A0A]">
                            {product.name}
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  <tr>
                    <th className="bg-[#FAFAFA] p-3 font-medium text-[#52525B]">Giá bán hiện tại</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-3 font-mono text-base font-bold text-[#DC2626] tabular-nums">
                        {formatVND(p.price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="bg-[#FAFAFA] p-3 font-medium text-[#52525B]">Nguồn năng lượng</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-3 font-medium text-[#0A0A0A]">
                        {getPowerSourceLabel(p.powerSource)} ({p.highlights.powerOrVoltage})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="bg-[#FAFAFA] p-3 font-medium text-[#52525B]">Hiệu năng chính</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-3 font-medium text-[#0A0A0A] tabular-nums">
                        {p.highlights.performance}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="bg-[#FAFAFA] p-3 font-medium text-[#52525B]">Trọng lượng</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-3 text-[#0A0A0A] tabular-nums">
                        {p.highlights.weight}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="bg-[#FAFAFA] p-3 font-medium text-[#52525B]">Bảo hành chính hãng</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-3 font-semibold text-[#15803D] tabular-nums">
                        {p.warrantyMonths} tháng
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="bg-[#FAFAFA] p-3 font-medium text-[#52525B]">Phù hợp nhất cho</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-3 text-[#27272A]">
                        {p.recommendedFor}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="bg-[#FAFAFA] p-3 font-medium text-[#52525B]">Thao tác</th>
                    {products.map((p) => (
                      <td key={p.id} className="p-3">
                        <button
                          type="button"
                          onClick={() => {
                            onAddToCart(p);
                            onClose();
                          }}
                          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0A0A0A] px-3 py-2 text-sm font-semibold text-white hover:bg-[#DC2626] transition-colors cursor-pointer"
                        >
                          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                          <span>Chọn mua máy này</span>
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
