/**
 * @file src/components/common/BrandThumb.tsx
 * @description Hiển thị thumbnail nhận diện thương hiệu (kiểu lưới logo hãng trong Mega-Menu của CellphoneS)
 * và biểu tượng logo thu gọn (BrandLogoMark) dùng trên thẻ sản phẩm, bộ lọc và chi tiết sản phẩm
 * để mọi thương hiệu luôn đi kèm hình ảnh thumbnail trực quan.
 * [FE-20] Purpose: Provides reusable brand identity and logo rendering.
 * Related: Header.tsx, CategoryMegaMenu.tsx, FilterToolbar.tsx, BrandCatalogLanding.tsx.
*/

import React from 'react';
import { getBrandUrl } from '../../utils/seoUrls';

/**
 * [FE-20-S01] Purpose: Defines the props contract for brand thumb.
 * Related: Header.tsx, CategoryMegaMenu.tsx, FilterToolbar.tsx, BrandCatalogLanding.tsx.
 * File: src/components/common/BrandThumb.tsx.
 */
interface BrandThumbProps {
  brand: string;
  onClick: () => void;
  compact?: boolean;
}

/**
 * [FE-20-S02] Purpose: Defines the data contract for brand visual meta.
 * Related: Header.tsx, CategoryMegaMenu.tsx, FilterToolbar.tsx, BrandCatalogLanding.tsx.
 * File: src/components/common/BrandThumb.tsx.
 */
interface BrandVisualMeta {
  shortCode: string;
  bgHex: string;
  textHex: string;
  accentHex: string;
  tagline: string;
}

/**
 * [FE-20-S03] Purpose: Provides the brand meta map configuration or data used by this module.
 * Related: Header.tsx, CategoryMegaMenu.tsx, FilterToolbar.tsx, BrandCatalogLanding.tsx.
 * File: src/components/common/BrandThumb.tsx.
 */
const BRAND_META_MAP: Record<string, BrandVisualMeta> = {
  Milwaukee: {
    shortCode: 'MW',
    bgHex: '#DC2626',
    textHex: '#FFFFFF',
    accentHex: '#0A0A0A',
    tagline: 'Công nghệ Mỹ',
  },
  Makita: {
    shortCode: 'MK',
    bgHex: '#0F766E',
    textHex: '#FFFFFF',
    accentHex: '#14B8A6',
    tagline: 'Chuẩn Nhật Bản',
  },
  Bosch: {
    shortCode: 'BS',
    bgHex: '#1D4ED8',
    textHex: '#FFFFFF',
    accentHex: '#DC2626',
    tagline: 'Kỹ thuật Đức',
  },
  DeWalt: {
    shortCode: 'DW',
    bgHex: '#FACC15',
    textHex: '#0A0A0A',
    accentHex: '#0A0A0A',
    tagline: 'Bền bỉ Mỹ',
  },
  Total: {
    shortCode: 'TT',
    bgHex: '#0D9488',
    textHex: '#FFFFFF',
    accentHex: '#EA580C',
    tagline: 'Đa dụng giá tốt',
  },
  Dekton: {
    shortCode: 'DK',
    bgHex: '#171717',
    textHex: '#FFFFFF',
    accentHex: '#DC2626',
    tagline: 'Chuyên rửa xe',
  },
  Akuza: {
    shortCode: 'AK',
    bgHex: '#15803D',
    textHex: '#FFFFFF',
    accentHex: '#0A0A0A',
    tagline: 'Laser tia xanh',
  },
  Stanley: {
    shortCode: 'ST',
    bgHex: '#EAB308',
    textHex: '#0A0A0A',
    accentHex: '#0A0A0A',
    tagline: 'Đồ nghề Mỹ',
  },
  Jasic: {
    shortCode: 'JS',
    bgHex: '#B91C1C',
    textHex: '#FFFFFF',
    accentHex: '#0A0A0A',
    tagline: 'Máy hàn Inverter',
  },
  Nikawa: {
    shortCode: 'NK',
    bgHex: '#0A0A0A',
    textHex: '#FFFFFF',
    accentHex: '#DC2626',
    tagline: 'Thang chuẩn EN131',
  },
  DCK: {
    shortCode: 'DCK',
    bgHex: '#EA580C',
    textHex: '#FFFFFF',
    accentHex: '#0A0A0A',
    tagline: 'Chuyên công trình',
  },
  Hukan: {
    shortCode: 'HK',
    bgHex: '#CA8A04',
    textHex: '#0A0A0A',
    accentHex: '#DC2626',
    tagline: 'Pin khỏe giá tốt',
  },
  Yupai: {
    shortCode: 'YP',
    bgHex: '#991B1B',
    textHex: '#FFFFFF',
    accentHex: '#0A0A0A',
    tagline: 'Siết bulong chuyên dụng',
  },
  DCA: {
    shortCode: 'DCA',
    bgHex: '#15803D',
    textHex: '#FFFFFF',
    accentHex: '#0A0A0A',
    tagline: 'Máy công trình bền bỉ',
  },
};

/**
 * [FE-20-S04] Purpose: Returns brand meta data derived from its inputs.
 * Related: Header.tsx, CategoryMegaMenu.tsx, FilterToolbar.tsx, BrandCatalogLanding.tsx.
 * File: src/components/common/BrandThumb.tsx.
 */
export function getBrandMeta(brand: string): BrandVisualMeta {
  return (
    BRAND_META_MAP[brand] ?? {
      shortCode: brand.slice(0, 2).toUpperCase(),
      bgHex: '#0A0A0A',
      textHex: '#FFFFFF',
      accentHex: '#DC2626',
      tagline: 'Chính hãng',
    }
  );
}

/**
 * Hình thumbnail logo thu gọn của từng thương hiệu (dùng trên ProductCard, PDP, FilterToolbar).
 */
export const BrandLogoMark: React.FC<{
  brand: string;
  size?: 'xs' | 'sm' | 'md';
}> = ({ brand, size = 'md' }) => {
  const meta = getBrandMeta(brand);

  const sizeClass =
    size === 'xs'
      ? 'h-5 w-5 text-[9px] rounded'
      : size === 'sm'
      ? 'h-7 w-7 text-[10px] rounded-md'
      : 'h-9 w-9 text-xs rounded-md';

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden font-mono font-extrabold tracking-tight shadow-xs select-none ${sizeClass}`}
      style={{ backgroundColor: meta.bgHex, color: meta.textHex }}
    >
      {/* Nét góc công nghiệp đặc trưng của logo hãng */}
      <span
        className="absolute top-0 right-0 h-1.5 w-1.5 opacity-80"
        style={{ backgroundColor: meta.accentHex }}
      />
      <span className="relative z-10 leading-none">{meta.shortCode}</span>
      <span
        className="absolute right-0 bottom-0 left-0 h-[3px]"
        style={{ backgroundColor: meta.accentHex }}
      />
    </span>
  );
};

/**
 * [FE-20-S05] Purpose: Provides the brand thumb configuration or data used by this module.
 * Related: Header.tsx, CategoryMegaMenu.tsx, FilterToolbar.tsx, BrandCatalogLanding.tsx.
 * File: src/components/common/BrandThumb.tsx.
 */
export const BrandThumb: React.FC<BrandThumbProps> = ({ brand, onClick, compact = false }) => {
  const meta = getBrandMeta(brand);

  return (
    <a
      href={getBrandUrl(brand)}
      onClick={(e) => {
        e.preventDefault();
        onClick();
      }}
      className={`group flex w-full items-center gap-2.5 rounded-lg border border-[#E4E4E7] bg-white text-left transition-all hover:border-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer ${
        compact ? 'min-h-[40px] px-2.5 py-1.5' : 'min-h-[48px] p-2'
      }`}
    >
      <BrandLogoMark brand={brand} size={compact ? 'sm' : 'md'} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-bold text-[#0A0A0A] group-hover:text-[#DC2626]">
          {brand}
        </span>
        {!compact && (
          <span className="block truncate text-[11px] text-[#52525B]">{meta.tagline}</span>
        )}
      </span>
    </a>
  );
};
