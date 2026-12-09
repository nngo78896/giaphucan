/**
 * @file frontend/admin_page/server/adminSeed.ts
 * @description Khởi tạo dữ liệu nền cho database Admin từ danh mục sản phẩm thực tế của storefront
 * cùng các bản ghi vận hành mẫu được gắn nhãn rõ `isDemoData: true`.
 */

import { FEATURED_8_BRANDS, STORE_CATEGORIES } from '../../src/data/categories';
import { PUBLIC_IMAGES } from '../../src/data/imageAssets';
import { HERO_BANNER_IMAGE, STORE_PRODUCTS } from '../../src/data/products';
import { FEATURED_NEWS, KNOWLEDGE_GUIDES, TIKTOK_REVIEWS } from '../../src/data/storeShowcase';
import {
  ActivityLogEntry,
  AdminArticleItem,
  AdminBannerItem,
  AdminBrand,
  AdminCategory,
  AdminCustomer,
  AdminEmployee,
  AdminOrder,
  AdminProduct,
  AdminVideoReviewItem,
  AnalyticsIntegrationConfig,
  FinanceExpenseEntry,
  InventorySlip,
  ProductReviewItem,
  PromotionCampaign,
  PromotionCoupon,
  SeoGlobalConfig,
  SeoRedirectRule,
  SeoTop6Plan,
  StoreSettings,
  Supplier,
  WebsiteContentBlock,
} from '../types/admin';
import { toSlug } from '../utils/formatters';

export interface AdminDatabaseSchema {
  version: number;
  superAdminClaimed: boolean;
  employees: (AdminEmployee & { passwordHash: string | null })[];
  products: AdminProduct[];
  categories: AdminCategory[];
  brands: AdminBrand[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  suppliers: Supplier[];
  inventorySlips: InventorySlip[];
  coupons: PromotionCoupon[];
  campaigns: PromotionCampaign[];
  reviews: ProductReviewItem[];
  contentBlocks: WebsiteContentBlock[];
  banners: AdminBannerItem[];
  articles: AdminArticleItem[];
  videoReviews: AdminVideoReviewItem[];
  seoConfig: SeoGlobalConfig;
  seoRedirects: SeoRedirectRule[];
  seoPlans: SeoTop6Plan[];
  expenses: FinanceExpenseEntry[];
  analyticsConfig: AnalyticsIntegrationConfig;
  activityLogs: ActivityLogEntry[];
  settings: StoreSettings;
}

export function createInitialBanners(now = new Date().toISOString()): AdminBannerItem[] {
  return [
    {
      id: 'bn-hero-1',
      title: 'Công cụ & thiết bị kỹ thuật cho mọi công việc',
      eyebrow: 'Công cụ chính hãng',
      subtitle:
        'Đầy đủ dụng cụ dùng pin, dùng điện, đồ nghề cầm tay và thiết bị kỹ thuật cho thợ và gia đình.',
      imageUrl: HERO_BANNER_IMAGE,
      linkUrl: '/san-pham',
      actionLabel: 'Khám phá sản phẩm',
      position: 'hero',
      sortOrder: 1,
      isVisible: true,
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
    {
      id: 'bn-hero-2',
      title: 'Mạnh mẽ, linh hoạt, sẵn sàng thi công',
      eyebrow: 'Dụng cụ dùng pin',
      subtitle:
        'Khám phá các dòng máy khoan pin và phụ kiện chính hãng phù hợp cho xưởng, công trình và gia đình.',
      imageUrl: PUBLIC_IMAGES.cordlessDrill,
      linkUrl: '/dung-cu-dung-pin',
      actionLabel: 'Xem máy dùng pin',
      position: 'hero',
      targetCategoryId: 'dung-cu-dung-pin',
      sortOrder: 2,
      isVisible: true,
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
    {
      id: 'bn-hero-3',
      title: 'Đo chính xác, thi công chuẩn từng milimet',
      eyebrow: 'Thiết bị đo lường',
      subtitle:
        'Tìm thiết bị đo lường và máy cân bằng laser hỗ trợ căn chỉnh nhanh, rõ và chính xác.',
      imageUrl: PUBLIC_IMAGES.laserLevel,
      linkUrl: '/thiet-bi-kiem-tra-do-luong',
      actionLabel: 'Khám phá thiết bị đo',
      position: 'hero',
      targetCategoryId: 'thiet-bi-kiem-tra-do-luong',
      sortOrder: 3,
      isVisible: true,
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
    {
      id: 'bn-hero-4',
      title: 'Làm sạch nhanh với thiết bị phù hợp',
      eyebrow: 'Máy rửa áp lực',
      subtitle:
        'Chọn máy rửa xe và thiết bị vệ sinh áp lực cho nhu cầu gia đình, gara và xưởng dịch vụ.',
      imageUrl: PUBLIC_IMAGES.pressureWasher,
      linkUrl: '/may-rua-ap-luc',
      actionLabel: 'Xem máy rửa áp lực',
      position: 'hero',
      targetCategoryId: 'may-rua-ap-luc',
      sortOrder: 4,
      isVisible: true,
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
  ];
}

export function createInitialArticles(
  products: AdminProduct[],
  now = new Date().toISOString()
): AdminArticleItem[] {
  const visualFallbackImage: Record<string, string> = {
    welder: PUBLIC_IMAGES.angleGrinder,
    drill: PUBLIC_IMAGES.cordlessDrill,
    washer: PUBLIC_IMAGES.pressureWasher,
    battery: PUBLIC_IMAGES.cordlessDrill,
    safety: PUBLIC_IMAGES.handToolSet,
    handtools: PUBLIC_IMAGES.handToolSet,
  };

  const guides: AdminArticleItem[] = KNOWLEDGE_GUIDES.map((g, idx) => {
    const matchedProd = products.find((p) => p.categoryId === g.relatedGroup || p.subCategory.toLowerCase().includes('hàn'));
    return {
      id: g.id,
      title: g.title,
      slug: toSlug(g.title),
      category: 'guide',
      tag: g.tag,
      readTime: g.readTime,
      summary: g.summary,
      content: g.bulletPoints,
      thumbnailUrl: visualFallbackImage[g.visualKind] ?? PUBLIC_IMAGES.handToolSet,
      authorName: 'Đội ngũ kỹ thuật GPA',
      relatedProductId: matchedProd?.id,
      publishedAt: new Date(Date.now() - (idx + 2) * 86400_000).toISOString().slice(0, 10),
      sortOrder: idx + 1,
      isPublished: true,
      updatedAt: now,
      updatedBy: 'Hệ thống',
    };
  });

  const news: AdminArticleItem[] = FEATURED_NEWS.map((n, idx) => ({
    id: n.id,
    title: n.title,
    slug: toSlug(n.title),
    category: 'news',
    tag: n.category,
    readTime: '3 phút đọc',
    summary: n.summary,
    content: n.content,
    thumbnailUrl: n.imageUrl ?? visualFallbackImage[n.visualKind] ?? PUBLIC_IMAGES.cordlessDrill,
    authorName: 'Ban biên tập GPA Tools',
    relatedProductId: n.relatedProductId,
    publishedAt: n.publishedAt.includes('/')
      ? n.publishedAt.split('/').reverse().join('-')
      : n.publishedAt,
    sortOrder: guides.length + idx + 1,
    isPublished: true,
    updatedAt: now,
    updatedBy: 'Hệ thống',
  }));

  return [...guides, ...news];
}

export function createInitialVideoReviews(
  products: AdminProduct[],
  now = new Date().toISOString()
): AdminVideoReviewItem[] {
  const visualFallbackImage: Record<string, string> = {
    welder: PUBLIC_IMAGES.angleGrinder,
    drill: PUBLIC_IMAGES.cordlessDrill,
    'impact-wrench': PUBLIC_IMAGES.cordlessDrill,
    vacuum: PUBLIC_IMAGES.pressureWasher,
  };

  return TIKTOK_REVIEWS.map((v, idx) => {
    const linked = products.find((p) => p.id === v.productId);
    return {
      id: v.id,
      title: v.title,
      platform: 'tiktok',
      reviewer: v.reviewer,
      videoUrl: 'https://www.tiktok.com',
      thumbnailUrl: linked?.imageUrl || visualFallbackImage[v.visualKind] || PUBLIC_IMAGES.cordlessDrill,
      duration: v.duration,
      viewsLabel: v.viewsLabel,
      likesLabel: v.likesLabel,
      productId: linked?.id ?? v.productId,
      productName: linked?.name ?? '',
      highlights: v.highlights,
      sortOrder: idx + 1,
      isPublished: true,
      updatedAt: now,
      updatedBy: 'Hệ thống',
    };
  });
}

export function createInitialAdminDatabase(): AdminDatabaseSchema {
  const now = new Date().toISOString();
  const daysAgo = (days: number) => new Date(Date.now() - days * 86400_000).toISOString();

  // 1. Chuyển đổi toàn bộ sản phẩm thực tế của storefront sang mô hình AdminProduct
  const products: AdminProduct[] = STORE_PRODUCTS.map((p, index) => {
    const stockSeed = p.inStock ? (index % 7 === 0 ? 4 : 18 + (index % 25)) : 0;
    // Một số sản phẩm có giá vốn demo (72% giá bán), một số cố tình để null để kiểm chứng tính minh bạch khi thiếu giá vốn
    const hasCostSample = index % 5 !== 4;
    const costPrice = hasCostSample ? Math.round((p.price * 0.72) / 1000) * 1000 : null;
    const discountPercent =
      p.originalPrice && p.originalPrice > p.price
        ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
        : undefined;

    return {
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      barcode: `89360${String(1000000 + index).slice(-7)}`,
      name: p.name,
      brand: p.brand,
      categoryId: p.categoryId,
      subCategory: p.subCategory,
      powerSource: p.powerSource,
      costPrice,
      price: p.price,
      originalPrice: p.originalPrice,
      promoPrice: p.originalPrice && p.originalPrice > p.price ? p.price : undefined,
      discountPercent,
      stockQuantity: stockSeed,
      minStockThreshold: 5,
      isPublished: true,
      imageUrl: p.imageUrl,
      galleryImages: p.galleryImages ?? (p.imageUrl ? [p.imageUrl] : []),
      shortSummary: p.shortSummary,
      description: p.description,
      specs: p.specs,
      origin: p.origin,
      warrantyMonths: p.warrantyMonths,
      weightKg: Number((1.2 + (index % 8) * 0.65).toFixed(2)),
      dimensionsCm: '32 x 24 x 11 cm',
      relatedProductIds: [],
      suggestedProductIds: [],
      salesCount: 8 + (index % 32),
      rating: p.rating,
      reviewCount: p.reviewCount,
      variants: p.variants.map((v, vIdx) => ({
        id: v.id,
        label: v.label,
        sku: v.sku,
        model: p.versionLabel,
        colorName: v.colorName ?? p.colorName,
        colorHex: v.colorHex ?? p.colorHex,
        powerSpec: p.highlights.powerOrVoltage,
        version: p.versionLabel,
        costPrice: hasCostSample ? Math.round((v.price * 0.72) / 1000) * 1000 : null,
        price: v.price,
        originalPrice: v.originalPrice,
        stockQuantity: v.inStock ? Math.max(2, stockSeed - vIdx * 3) : 0,
        inStock: v.inStock,
      })),
      seo: {
        seoTitle: `${p.name} | Chính hãng GPA Tools`,
        metaDescription: p.shortSummary,
        slug: p.slug,
        canonicalUrl: `/${p.categoryId}/${toSlug(p.subCategory)}/${p.slug}`,
        metaRobots: 'index,follow',
        focusKeywords: [p.name.split(' ').slice(0, 4).join(' '), p.brand, p.subCategory],
        ogTitle: p.name,
        ogDescription: p.shortSummary,
        ogImage: p.imageUrl ?? '',
        imageAlt: p.name,
        schemaType: 'Product',
      },
      createdAt: daysAgo(45 - (index % 30)),
      updatedAt: now,
      isDemoData: false,
    };
  });

  // 2. Danh mục đa cấp (12 danh mục cấp 1 + các danh mục con trích từ subCategory)
  const categories: AdminCategory[] = [];
  STORE_CATEGORIES.filter((c) => c.id !== 'mua-sam-theo-thuong-hieu').forEach((cat, idx) => {
    categories.push({
      id: cat.id,
      name: cat.name,
      slug: cat.id,
      parentId: null,
      level: 1,
      sortOrder: idx + 1,
      description: cat.description,
      attributeFilters: ['Thương hiệu', 'Nguồn năng lượng', 'Khoảng giá', 'Bảo hành'],
      isVisible: true,
      seo: {
        seoTitle: `${cat.name} Chính Hãng | GPA Tools`,
        metaDescription: cat.description,
        slug: cat.id,
        canonicalUrl: `/${cat.id}`,
        metaRobots: 'index,follow',
        focusKeywords: [cat.name, cat.shortName],
        ogTitle: `${cat.name} — GPA Tools`,
        ogDescription: cat.description,
        ogImage: '',
        imageAlt: cat.name,
        schemaType: 'CollectionPage',
      },
      updatedAt: now,
    });

    const subNames = Array.from(
      new Set(products.filter((p) => p.categoryId === cat.id).map((p) => p.subCategory))
    );
    subNames.forEach((sub, sIdx) => {
      const subSlug = toSlug(sub);
      categories.push({
        id: `${cat.id}__${subSlug}`,
        name: sub,
        slug: subSlug,
        parentId: cat.id,
        level: 2,
        sortOrder: sIdx + 1,
        description: `Thiết bị thuộc nhóm ${sub} trong danh mục ${cat.name}.`,
        attributeFilters: ['Thương hiệu', 'Khoảng giá'],
        isVisible: true,
        seo: {
          seoTitle: `${sub} — ${cat.name} | GPA Tools`,
          metaDescription: `Mua ${sub} chính hãng tại GPA Tools.`,
          slug: subSlug,
          canonicalUrl: `/${cat.id}/${subSlug}`,
          metaRobots: 'index,follow',
          focusKeywords: [sub, cat.shortName],
          ogTitle: sub,
          ogDescription: `Mua ${sub} chính hãng tại GPA Tools.`,
          ogImage: '',
          imageAlt: sub,
          schemaType: 'CollectionPage',
        },
        updatedAt: now,
      });
    });
  });

  // 3. Thương hiệu
  const allBrandNames = Array.from(
    new Set([...FEATURED_8_BRANDS, ...products.map((p) => p.brand)])
  );
  const originMap: Record<string, { mfg: string; origin: string }> = {
    Makita: { mfg: 'Makita Corporation', origin: 'Nhật Bản' },
    Bosch: { mfg: 'Robert Bosch GmbH', origin: 'Đức' },
    Milwaukee: { mfg: 'Milwaukee Tool (TTI)', origin: 'Mỹ' },
    DeWalt: { mfg: 'Stanley Black & Decker', origin: 'Mỹ' },
    Total: { mfg: 'Total Tools Co., Pte', origin: 'Trung Quốc (Tiêu chuẩn quốc tế)' },
    DCK: { mfg: 'Dongcheng Group', origin: 'Trung Quốc' },
    Dekton: { mfg: 'Dekton Industrial', origin: 'Công nghệ Đức' },
    Hukan: { mfg: 'Hukan Power Tools', origin: 'Trung Quốc' },
    Jasic: { mfg: 'Shenzhen Jasic Technology', origin: 'Trung Quốc' },
    Stanley: { mfg: 'Stanley Black & Decker', origin: 'Mỹ' },
    Nikawa: { mfg: 'Nikawa Industry', origin: 'Nhật Bản' },
    Akuza: { mfg: 'Akuza Precision', origin: 'Nhật Bản' },
  };
  const brands: AdminBrand[] = allBrandNames.map((name, idx) => {
    const slug = toSlug(name);
    const meta = originMap[name] ?? { mfg: `${name} Official`, origin: 'Chính hãng' };
    const brandGroups = Array.from(
      new Set(products.filter((p) => p.brand === name).map((p) => p.subCategory))
    );
    return {
      id: `brand-${slug}`,
      name,
      slug,
      manufacturer: meta.mfg,
      origin: meta.origin,
      collections: ['Dòng công trình', 'Dòng gia đình & DIY'],
      productGroups: brandGroups,
      description: `Phân phối chính hãng thiết bị ${name} (${meta.origin}) tại GPA Tools.`,
      isFeatured: FEATURED_8_BRANDS.includes(name),
      sortOrder: idx + 1,
      seo: {
        seoTitle: `Thương hiệu ${name} Chính Hãng | GPA Tools`,
        metaDescription: `Danh mục thiết bị ${name} chính hãng bảo hành điện tử tại GPA Tools.`,
        slug,
        canonicalUrl: `/mua-sam-theo-thuong-hieu/${slug}`,
        metaRobots: 'index,follow',
        focusKeywords: [name, `máy ${name}`],
        ogTitle: `${name} Chính Hãng — GPA Tools`,
        ogDescription: `Mua thiết bị ${name} chính hãng tại GPA Tools.`,
        ogImage: '',
        imageAlt: name,
        schemaType: 'CollectionPage',
      },
      updatedAt: now,
    };
  });

  // 4. Khách hàng mẫu [Dữ liệu demo]
  const customers: AdminCustomer[] = [
    {
      id: 'cust-01',
      name: 'Nguyễn Văn Hùng',
      phone: '0908123456',
      email: 'hung.nguyen@example.com',
      address: '142 Lý Thường Kiệt, Phường 7, Quận 10, TP. Hồ Chí Minh',
      group: 'loyal',
      totalOrders: 3,
      totalSpent: 11470000,
      avgOrderValue: 3823333,
      loyaltyPoints: 1140,
      careLogs: [
        {
          id: 'care-1',
          at: daysAgo(3),
          staffName: 'Nhân viên CSKH (Demo)',
          channel: 'phone',
          summary: 'Xác nhận bảo hành điện tử máy khoan M18 FPD3.',
        },
      ],
      internalNote: 'Khách quen công trình dân dụng Q.10.',
      createdAt: daysAgo(40),
      lastOrderAt: daysAgo(2),
      isDemoData: true,
    },
    {
      id: 'cust-02',
      name: 'Công ty TNHH Cơ Khí Minh Phát',
      phone: '0919223344',
      email: 'muahang@minhphat-demo.vn',
      address: 'KCN Tân Bình, Quận Tân Phú, TP. Hồ Chí Minh',
      group: 'enterprise',
      companyName: 'Công ty TNHH Cơ Khí Minh Phát',
      taxCode: '0312345678',
      totalOrders: 2,
      totalSpent: 15800000,
      avgOrderValue: 7900000,
      loyaltyPoints: 1580,
      careLogs: [
        {
          id: 'care-2',
          at: daysAgo(5),
          staffName: 'Kinh doanh B2B (Demo)',
          channel: 'zalo',
          summary: 'Gửi báo giá VAT lô máy hàn và máy mài góc.',
        },
      ],
      internalNote: 'Yêu cầu xuất hóa đơn VAT điện tử mỗi đơn.',
      createdAt: daysAgo(30),
      lastOrderAt: daysAgo(1),
      isDemoData: true,
    },
    {
      id: 'cust-03',
      name: 'Trần Quốc Bảo',
      phone: '0977554433',
      email: 'quocbao.tho@example.com',
      address: '28 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ',
      group: 'retail',
      totalOrders: 1,
      totalSpent: 2890000,
      avgOrderValue: 2890000,
      loyaltyPoints: 289,
      careLogs: [],
      internalNote: '',
      createdAt: daysAgo(10),
      lastOrderAt: daysAgo(6),
      isDemoData: true,
    },
  ];

  // 5. Đơn hàng mẫu [Dữ liệu demo]
  const p0 = products[0];
  const p1 = products[1] ?? products[0];
  const p2 = products[2] ?? products[0];
  const p3 = products[3] ?? products[0];

  const orders: AdminOrder[] = [
    {
      id: 'ord-demo-1',
      orderCode: 'VL-260891',
      createdAt: daysAgo(0),
      updatedAt: now,
      customerId: 'cust-01',
      customerName: 'Nguyễn Văn Hùng',
      customerPhone: '0908123456',
      customerEmail: 'hung.nguyen@example.com',
      shippingAddress: '142 Lý Thường Kiệt, Phường 7, Quận 10, TP. Hồ Chí Minh',
      items: [
        {
          productId: p0.id,
          productName: p0.name,
          variantLabel: p0.variants[0]?.label ?? 'Tiêu chuẩn',
          sku: p0.variants[0]?.sku ?? p0.sku,
          quantity: 1,
          unitPrice: p0.price,
          unitCost: p0.costPrice,
          warrantyMonths: p0.warrantyMonths,
        },
      ],
      discountAmount: 0,
      shippingFee: 0,
      shippingCostByStore: 32000,
      subtotal: p0.price,
      total: p0.price,
      paymentMethod: 'cod',
      paymentStatus: 'pending_reconcile',
      orderStatus: 'confirmed',
      deliveryStatus: 'Đang chuẩn bị đóng gói',
      internalNote: 'Giao giờ hành chính, gọi trước 15 phút',
      history: [
        {
          id: 'h-1',
          at: daysAgo(0),
          actorName: 'Hệ thống (Demo)',
          toStatus: 'new',
          note: 'Đơn hàng mới tạo từ storefront mẫu',
        },
        {
          id: 'h-2',
          at: daysAgo(0),
          actorName: 'Quản lý đơn (Demo)',
          fromStatus: 'new',
          toStatus: 'confirmed',
          note: 'Đã xác nhận qua điện thoại',
        },
      ],
      isDemoData: true,
    },
    {
      id: 'ord-demo-2',
      orderCode: 'GPA-261004',
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      customerId: 'cust-02',
      customerName: 'Công ty TNHH Cơ Khí Minh Phát',
      customerPhone: '0919223344',
      customerEmail: 'muahang@minhphat-demo.vn',
      shippingAddress: 'KCN Tân Bình, Quận Tân Phú, TP. Hồ Chí Minh',
      items: [
        {
          productId: p1.id,
          productName: p1.name,
          variantLabel: p1.variants[0]?.label ?? 'Tiêu chuẩn',
          sku: p1.variants[0]?.sku ?? p1.sku,
          quantity: 2,
          unitPrice: p1.price,
          unitCost: p1.costPrice,
          warrantyMonths: p1.warrantyMonths,
        },
        {
          productId: p2.id,
          productName: p2.name,
          variantLabel: p2.variants[0]?.label ?? 'Tiêu chuẩn',
          sku: p2.variants[0]?.sku ?? p2.sku,
          quantity: 1,
          unitPrice: p2.price,
          unitCost: p2.costPrice,
          warrantyMonths: p2.warrantyMonths,
        },
      ],
      couponCode: 'GPA500K',
      discountAmount: 500000,
      shippingFee: 0,
      shippingCostByStore: 65000,
      subtotal: p1.price * 2 + p2.price,
      total: p1.price * 2 + p2.price - 500000,
      paymentMethod: 'bank_transfer',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      deliveryStatus: 'Đã giao và ký nhận biên bản',
      internalNote: 'Đã xuất hóa đơn VAT',
      history: [
        {
          id: 'h-3',
          at: daysAgo(1),
          actorName: 'Kế toán (Demo)',
          fromStatus: 'delivered',
          toStatus: 'completed',
          note: 'Đã nhận chuyển khoản đủ',
        },
      ],
      isDemoData: true,
    },
    {
      id: 'ord-demo-3',
      orderCode: 'GPA-260978',
      createdAt: daysAgo(4),
      updatedAt: daysAgo(3),
      customerId: 'cust-03',
      customerName: 'Trần Quốc Bảo',
      customerPhone: '0977554433',
      shippingAddress: '28 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ',
      items: [
        {
          productId: p3.id,
          productName: p3.name,
          variantLabel: p3.variants[0]?.label ?? 'Tiêu chuẩn',
          sku: p3.variants[0]?.sku ?? p3.sku,
          quantity: 1,
          unitPrice: p3.price,
          unitCost: p3.costPrice,
          warrantyMonths: p3.warrantyMonths,
        },
      ],
      discountAmount: 0,
      shippingFee: 35000,
      shippingCostByStore: 45000,
      subtotal: p3.price,
      total: p3.price + 35000,
      paymentMethod: 'gateway',
      paymentStatus: 'paid',
      orderStatus: 'shipping',
      deliveryStatus: 'Đang trung chuyển tới kho Cần Thơ',
      internalNote: '',
      history: [
        {
          id: 'h-4',
          at: daysAgo(3),
          actorName: 'Kho vận (Demo)',
          fromStatus: 'preparing',
          toStatus: 'shipping',
          note: 'Đã bàn giao đơn vị vận chuyển',
        },
      ],
      isDemoData: true,
    },
    {
      id: 'ord-demo-4',
      orderCode: 'GPA-260912',
      createdAt: daysAgo(9),
      updatedAt: daysAgo(8),
      customerId: 'cust-01',
      customerName: 'Nguyễn Văn Hùng',
      customerPhone: '0908123456',
      shippingAddress: '142 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh',
      items: [
        {
          productId: p2.id,
          productName: p2.name,
          variantLabel: p2.variants[0]?.label ?? 'Tiêu chuẩn',
          sku: p2.variants[0]?.sku ?? p2.sku,
          quantity: 1,
          unitPrice: p2.price,
          unitCost: p2.costPrice,
          warrantyMonths: p2.warrantyMonths,
        },
      ],
      discountAmount: 0,
      shippingFee: 0,
      shippingCostByStore: 25000,
      subtotal: p2.price,
      total: p2.price,
      paymentMethod: 'cash',
      paymentStatus: 'refunded',
      orderStatus: 'refunded',
      deliveryStatus: 'Đã hoàn hàng về kho',
      internalNote: 'Khách đổi sang model công suất lớn hơn',
      refundAmount: p2.price,
      history: [
        {
          id: 'h-5',
          at: daysAgo(8),
          actorName: 'Quản lý cửa hàng (Demo)',
          fromStatus: 'return_requested',
          toStatus: 'refunded',
          note: 'Đã kiểm tra nguyên vẹn và hoàn tiền mặt',
        },
      ],
      isDemoData: true,
    },
    {
      id: 'ord-demo-5',
      orderCode: 'GPA-260855',
      createdAt: daysAgo(15),
      updatedAt: daysAgo(15),
      customerId: 'cust-03',
      customerName: 'Trần Quốc Bảo',
      customerPhone: '0977554433',
      shippingAddress: '28 Nguyễn Văn Cừ, Cần Thơ',
      items: [
        {
          productId: p1.id,
          productName: p1.name,
          variantLabel: p1.variants[0]?.label ?? 'Tiêu chuẩn',
          sku: p1.variants[0]?.sku ?? p1.sku,
          quantity: 1,
          unitPrice: p1.price,
          unitCost: p1.costPrice,
          warrantyMonths: p1.warrantyMonths,
        },
      ],
      discountAmount: 0,
      shippingFee: 35000,
      shippingCostByStore: 35000,
      subtotal: p1.price,
      total: p1.price + 35000,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'cancelled',
      deliveryStatus: 'Hủy trước khi xuất kho',
      internalNote: 'Khách hẹn đặt lại đầu tháng sau',
      history: [
        {
          id: 'h-6',
          at: daysAgo(15),
          actorName: 'Bán hàng (Demo)',
          fromStatus: 'pending_confirm',
          toStatus: 'cancelled',
          note: 'Khách báo hủy đơn',
        },
      ],
      isDemoData: true,
    },
  ];

  // 6. Nhà cung cấp & Phiếu kho [Dữ liệu demo]
  const suppliers: Supplier[] = [
    {
      id: 'sup-01',
      name: 'Công ty Phân phối Thiết bị Công nghiệp Á Châu',
      contactName: 'Anh Hoàng Nam',
      phone: '02838123456',
      email: 'sales@achau-tools.demo.vn',
      address: 'Khu Công Nghiệp Sóng Thần, Bình Dương',
      note: 'Nhà cung cấp chính hãng Makita, Bosch, Milwaukee',
    },
    {
      id: 'sup-02',
      name: 'Tổng kho Dụng cụ Cầm tay & Hàn Điện Miền Nam',
      contactName: 'Chị Thu Hà',
      phone: '02839654321',
      email: 'kho@miennamtools.demo.vn',
      address: 'Quận Bình Tân, TP. Hồ Chí Minh',
      note: 'Chuyên Total, Dekton, Hukan, DCK, Jasic',
    },
  ];

  const inventorySlips: InventorySlip[] = [
    {
      id: 'slip-1',
      slipCode: 'PN-261101',
      type: 'stock_in',
      productId: p0.id,
      productName: p0.name,
      sku: p0.sku,
      quantityChange: 20,
      previousStock: Math.max(0, p0.stockQuantity - 20),
      newStock: p0.stockQuantity,
      unitCost: p0.costPrice,
      supplierId: 'sup-01',
      supplierName: suppliers[0].name,
      reason: 'Nhập hàng định kỳ đầu tháng (Dữ liệu demo)',
      performedBy: 'Thủ kho GPA (Demo)',
      performedAt: daysAgo(7),
      isDemoData: true,
    },
    {
      id: 'slip-2',
      slipCode: 'PX-261108',
      type: 'stock_out',
      productId: p1.id,
      productName: p1.name,
      sku: p1.sku,
      quantityChange: -2,
      previousStock: p1.stockQuantity + 2,
      newStock: p1.stockQuantity,
      unitCost: p1.costPrice,
      reason: 'Xuất bán đơn hàng #GPA-261004',
      performedBy: 'Kho vận GPA (Demo)',
      performedAt: daysAgo(1),
      isDemoData: true,
    },
  ];

  // 7. Khuyến mãi & Đánh giá [Dữ liệu demo]
  const coupons: PromotionCoupon[] = [
    {
      id: 'cp-01',
      code: 'GPA500K',
      name: 'Giảm 500.000đ cho đơn công trình từ 6 triệu',
      discountType: 'fixed',
      discountValue: 500000,
      minOrderValue: 6000000,
      usageLimit: 100,
      usedCount: 14,
      scope: 'all',
      targetIds: [],
      startAt: daysAgo(15),
      endAt: daysAgo(-30),
      isActive: true,
      isDemoData: true,
    },
    {
      id: 'cp-02',
      code: 'PIN10',
      name: 'Ưu đãi 10% dụng cụ dùng Pin',
      discountType: 'percent',
      discountValue: 10,
      minOrderValue: 1500000,
      usageLimit: 200,
      usedCount: 31,
      scope: 'category',
      targetIds: ['dung-cu-dung-pin'],
      startAt: daysAgo(10),
      endAt: daysAgo(-20),
      isActive: true,
      isDemoData: true,
    },
  ];

  const campaigns: PromotionCampaign[] = [
    {
      id: 'cmp-01',
      name: 'Tuần lễ Máy Khoan & Dụng cụ Pin 18V/21V',
      bannerTitle: 'FLASH SALE HÔM NAY: Giảm đến 20% bộ máy dùng Pin',
      scopeLabel: 'Danh mục Dụng cụ dùng pin',
      startAt: daysAgo(5),
      endAt: daysAgo(-15),
      isActive: true,
      isDemoData: true,
    },
  ];

  const reviews: ProductReviewItem[] = [
    {
      id: 'rev-01',
      productId: p0.id,
      productName: p0.name,
      customerName: 'Nguyễn Văn Hùng',
      rating: 5,
      comment: 'Máy cầm chắc tay, khoan tường bê tông rất ngọt, giao hàng đúng 2 tiếng.',
      status: 'approved',
      createdAt: daysAgo(2),
      isDemoData: true,
    },
    {
      id: 'rev-02',
      productId: p1.id,
      productName: p1.name,
      customerName: 'Lê Minh Tuấn',
      rating: 4,
      comment: 'Máy chạy êm, đóng gói cẩn thận, chờ dùng thêm thời gian.',
      status: 'pending',
      createdAt: daysAgo(1),
      isDemoData: true,
    },
  ];

  // 8. Nội dung Website
  const contentBlocks: WebsiteContentBlock[] = [
    {
      id: 'cnt-promo-top',
      type: 'header',
      title: 'Thanh thông báo Flash Sale đầu trang',
      position: 'Header Top Strip',
      sortOrder: 1,
      isVisible: true,
      summary: 'Giảm đến 20% bộ máy dùng Pin & Miễn phí vận chuyển đơn từ 1.500.000đ',
      bodyText: 'FLASH SALE HÔM NAY: Giảm đến 20% bộ máy dùng Pin & Miễn phí vận chuyển toàn quốc đơn từ 1.500.000₫',
      ctaLabel: 'Xem ưu đãi',
      linkUrl: '/deal-hoi-hom-nay',
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
    {
      id: 'cnt-hero-main',
      type: 'hero_banner',
      title: 'Banner chính Workshop GPA Tools',
      position: 'Hero Showcase',
      sortOrder: 2,
      isVisible: true,
      summary: 'Thiết bị công nghiệp & Dụng cụ cầm tay chính hãng',
      bodyText: 'Chuyên cung cấp máy khoan, máy hàn, laser, máy rửa áp lực chính hãng Makita, Milwaukee, Bosch, DeWalt, Dekton.',
      imageUrl: '/assets/images/hero_power_tools_workshop_1796048679878.jpg',
      ctaLabel: 'Khám phá ngay',
      linkUrl: '/dung-cu-dung-pin',
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
    {
      id: 'cnt-page-warranty',
      type: 'page_warranty',
      title: 'Chính sách bảo hành điện tử & Đổi mới 15 ngày',
      position: 'Trang chính sách',
      sortOrder: 3,
      isVisible: true,
      summary: 'Đổi mới tận nơi trong 15 ngày nếu lỗi kỹ thuật, bảo hành điện tử theo SĐT.',
      bodyText: 'Khách hàng tại GPA Tools được bảo hành chính hãng 6–36 tháng theo từng dòng thiết bị. Chỉ cần đọc số điện thoại hoặc mã đơn hàng để tra cứu.',
      linkUrl: '/chinh-sach-bao-hanh',
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
    {
      id: 'cnt-page-shipping',
      type: 'page_shipping',
      title: 'Chính sách giao hàng toàn quốc 2 giờ nội thành',
      position: 'Trang chính sách',
      sortOrder: 4,
      isVisible: true,
      summary: 'Miễn phí vận chuyển cho đơn từ 1.500.000đ. Kiểm tra hàng trước khi thanh toán.',
      bodyText: 'Hỗ trợ giao nhanh 2h tại TP.HCM và gửi chuyển phát toàn quốc 63 tỉnh thành.',
      linkUrl: '/chinh-sach-van-chuyen',
      updatedAt: now,
      updatedBy: 'Hệ thống',
    },
  ];

  // 9. SEO & Redirects
  const seoConfig: SeoGlobalConfig = {
    siteName: 'GPA Tools (Gia Phúc Ân)',
    siteUrl: 'https://gpa-tools-ecommerce.vercel.app',
    titleTemplate: '%s | GPA Tools — Công Cụ & Thiết Bị Kỹ Thuật Chính Hãng',
    defaultDescription:
      'GPA (Gia Phúc Ân) Tools chuyên cung cấp máy khoan, máy mài, thiết bị đo lường laser, máy rửa xe và dụng cụ cầm tay chính hãng.',
    defaultOgImage: '/assets/images/hero_power_tools_workshop_1796048679878.jpg',
    twitterHandle: '@gpatools_vn',
    googleSiteVerification: '',
    robotsTxt: `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: https://gpa-tools-ecommerce.vercel.app/sitemap.xml`,
    sitemapEnabled: true,
    gscConnected: false,
    gscPropertyUrl: '',
    lastSitemapGeneratedAt: now,
    organizationSchema: {
      legalName: 'Công Ty TNHH Thiết Bị Kỹ Thuật Gia Phúc Ân (GPA Tools)',
      hotline: '1800-6868',
      address: 'TP. Hồ Chí Minh — Giao nhanh toàn quốc',
      priceRange: '250.000₫ - 25.000.000₫',
    },
    savedKeywords: [
      'máy khoan pin chính hãng',
      'máy mài góc giá tốt',
      'máy cân bằng laser 12 tia',
      'máy rửa xe cao áp gia đình',
      'dụng cụ cầm tay makita milwaukee bosch',
    ],
  };

  const seoRedirects: SeoRedirectRule[] = [
    {
      id: 'red-1',
      fromPath: '/may-khoan',
      toPath: '/dung-cu-dung-pin',
      statusCode: 301,
      isActive: true,
      createdAt: daysAgo(12),
    },
  ];

  // 10. Chi phí vận hành mẫu [Dữ liệu demo]
  const expenses: FinanceExpenseEntry[] = [
    {
      id: 'exp-1',
      date: daysAgo(2),
      category: 'ads',
      title: 'Chi phí quảng cáo tìm kiếm nhóm Máy khoan Pin (Demo)',
      amount: 1200000,
      note: 'Số liệu mẫu để đối chiếu công thức tính lợi nhuận ước tính',
      createdBy: 'Kế toán (Demo)',
      isDemoData: true,
    },
    {
      id: 'exp-2',
      date: daysAgo(5),
      category: 'operating',
      title: 'Vật tư đóng gói, thùng carton, băng keo (Demo)',
      amount: 450000,
      createdBy: 'Thủ kho (Demo)',
      isDemoData: true,
    },
  ];

  // 11. Cài đặt cửa hàng
  const settings: StoreSettings = {
    storeName: 'GPA Tools (Gia Phúc Ân)',
    tagline: 'Công Cụ & Thiết Bị Kỹ Thuật Chính Hãng',
    logoUrl: '/assets/aistudio/Thi_t_k__ch_a_c__t_n_08ed3828.png',
    address: 'TP. Hồ Chí Minh — Hệ thống phân phối toàn quốc 63 tỉnh thành',
    phone: '1800-6868',
    email: 'cskh@gpatools.vn',
    hotline: '1800-6868',
    socialFacebook: 'https://facebook.com',
    socialZalo: 'https://zalo.me',
    socialTiktok: 'https://tiktok.com',
    socialYoutube: 'https://youtube.com',
    currency: 'VND',
    dateFormat: 'DD/MM/YYYY',
    timezone: 'Asia/Ho_Chi_Minh',
    vatRatePercent: 8,
    freeShippingThreshold: 1500000,
    defaultShippingFee: 35000,
    enableCod: true,
    enableBankTransfer: true,
    enablePaymentGateway: false,
    notifyNewOrderEmail: true,
    notifyLowStock: true,
    warrantyPolicySummary: 'Đổi mới tận nơi trong 15 ngày nếu lỗi kỹ thuật, bảo hành điện tử chính hãng.',
    returnPolicyDays: 15,
    maintenanceMode: false,
    updatedAt: now,
  };

  const activityLogs: ActivityLogEntry[] = [
    {
      id: 'log-init',
      at: now,
      actorId: 'system',
      actorName: 'Hệ thống khởi tạo',
      actorRole: 'super_admin',
      action: 'INIT_DATABASE',
      module: 'settings',
      detail: `Khởi tạo cơ sở dữ liệu Admin với ${products.length} sản phẩm thực tế từ catalog và bộ dữ liệu vận hành minh họa.`,
      severity: 'info',
    },
  ];

  return {
    version: 1,
    superAdminClaimed: false,
    employees: [],
    products,
    categories,
    brands,
    orders,
    customers,
    suppliers,
    inventorySlips,
    coupons,
    campaigns,
    reviews,
    contentBlocks,
    banners: createInitialBanners(now),
    articles: createInitialArticles(products, now),
    videoReviews: createInitialVideoReviews(products, now),
    seoConfig,
    seoRedirects,
    seoPlans: [],
    expenses,
    analyticsConfig: {
      ga4MeasurementId: '',
      ga4Connected: false,
      gscConnected: false,
      gtmContainerId: '',
      gtmConnected: false,
    },
    activityLogs,
    settings,
  };
}
