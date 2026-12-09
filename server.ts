/**
 * @file server.ts
 * @description Máy chủ Express tích hợp Vite (môi trường dev) và phục vụ tệp tĩnh (môi trường production).
 * Cung cấp API `/api/advisor` sử dụng Google GenAI SDK phía server để tư vấn chọn máy & công cụ kỹ thuật.
 * [BE-01] Purpose: Starts Express, the technical advisor API, and Vite or production SPA serving.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
*/

import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createAdminRouter } from './admin_page/server/adminRouter';
import { getDb } from './admin_page/server/adminStore';
import { buildSitemapXml } from './admin_page/server/seoAnalyzer';
import {
  buildPublicSeoPayload,
  findMatchingRedirect,
  injectStorefrontSeoHtml,
  resolveRequestOrigin,
} from './admin_page/server/storefrontSeo';

dotenv.config();

/**
 * [BE-01-S01] Purpose: Provides the  filename configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const __filename = fileURLToPath(import.meta.url);
/**
 * [BE-01-S02] Purpose: Provides the  dirname configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const __dirname = path.dirname(__filename);

/**
 * [BE-01-S03] Purpose: Provides the port configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const PORT = 3000;
/**
 * [BE-01-S04] Purpose: Provides the is production configuration or data used by this module.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
const isProduction = process.env.NODE_ENV === 'production';

function isHtmlPageRequest(req: Request): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const p = req.path || '/';
  if (
    p.startsWith('/api/') ||
    p.startsWith('/@') ||
    p.startsWith('/src/') ||
    p.startsWith('/admin_page/') ||
    p.startsWith('/node_modules/') ||
    p.startsWith('/assets/') ||
    p.startsWith('/fonts/')
  ) {
    return false;
  }
  if (/\.[a-z0-9]{1,8}$/i.test(p)) {
    return false;
  }
  return true;
}

/**
 * Khởi tạo Google GenAI client phía server với User-Agent theo chuẩn hướng dẫn.
 * Khóa API được đọc an toàn từ biến môi trường `GEMINI_API_KEY`.
 */
function createGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * [BE-01-S05] Purpose: Defines the data contract for catalog summary item.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
interface CatalogSummaryItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  powerSource: string;
  keySpecs: string;
}

/**
 * [BE-01-S06] Purpose: Defines the data contract for advisor request body.
 * Related: TechnicalAdvisorModal.tsx calls /api/advisor; vite.config.ts and frontend build.
 * File: server.ts.
 */
interface AdvisorRequestBody {
  query?: string;
  userLevel?: 'beginner' | 'diy' | 'pro';
  catalog?: CatalogSummaryItem[];
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  /**
   * API Tư vấn kỹ thuật chuyên sâu (/api/advisor)
   * Sử dụng mô hình `gemini-4-hydrogen` với `ThinkingLevel.HIGH` để phân tích nhu cầu thi công,
   * an toàn điện/cơ khí và gợi ý sản phẩm phù hợp từ danh mục hiện có.
   */
  app.post('/api/advisor', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as AdvisorRequestBody;
      const query = typeof body.query === 'string' ? body.query.trim() : '';

      if (!query) {
        res.status(400).json({
          error: 'Vui lòng nhập mô tả công việc hoặc yêu cầu kỹ thuật cần tư vấn.',
        });
        return;
      }

      const ai = createGenAIClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Dịch vụ tư vấn AI chưa được cấu hình khóa API trên máy chủ. Bạn vẫn có thể sử dụng bộ lọc thông minh hoặc gọi Hotline 1800-6868 để gặp kỹ thuật viên.',
        });
        return;
      }

      const catalog = Array.isArray(body.catalog) ? body.catalog.slice(0, 20) : [];
      const userLevelLabel =
        body.userLevel === 'pro'
          ? 'Thợ chuyên nghiệp / Nhà thầu công trình'
          : body.userLevel === 'diy'
            ? 'Người dùng gia đình / Tự sửa chữa (DIY)'
            : 'Người mới bắt đầu / Người lớn tuổi cần máy dễ dùng, an toàn';

      const prompt = `
Khách hàng thuộc nhóm: ${userLevelLabel}
Nhu cầu cần tư vấn: "${query}"

Danh mục thiết bị hiện có tại GPA (Gia Phúc Ân) Tools (chỉ gợi ý các mã ID có trong danh sách này nếu phù hợp):
${JSON.stringify(catalog, null, 2)}

Hãy phân tích kỹ bài toán thực tế của khách hàng (vật liệu làm việc, tần suất sử dụng, yêu cầu an toàn, cân nặng cầm nắm, nguồn pin hay điện 220V, ngân sách), sau đó đưa ra khuyến nghị rõ ràng, dễ hiểu cho mọi lứa tuổi bằng tiếng Việt chuẩn xác.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là Kỹ sư trưởng tư vấn thiết bị cơ khí & dụng cụ điện cầm tay tại cửa hàng GPA (Gia Phúc Ân) Tools. Luôn trả lời bằng tiếng Việt rõ ràng, mạch lạc, không dùng biệt ngữ khó hiểu, ưu tiên an toàn lao động và tư vấn trung thực theo đúng thông số kỹ thuật.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description:
                  'Kết luận tư vấn ngắn gọn, dễ hiểu trong 2-3 câu dành cho khách hàng.',
              },
              technicalReasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '3 đến 4 luận điểm kỹ thuật giải thích lý do nên chọn loại máy/công suất này.',
              },
              safetyNotes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '2 lưu ý an toàn và phụ kiện bảo hộ cần thiết khi sử dụng.',
              },
              recommendedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Danh sách tối đa 3 mã id sản phẩm phù hợp nhất lấy chính xác từ danh mục đầu vào.',
              },
            },
            required: ['summary', 'technicalReasons', 'safetyNotes', 'recommendedIds'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);

      res.json({
        summary: parsed.summary || '',
        technicalReasons: Array.isArray(parsed.technicalReasons) ? parsed.technicalReasons : [],
        safetyNotes: Array.isArray(parsed.safetyNotes) ? parsed.safetyNotes : [],
        recommendedIds: Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds : [],
      });
    } catch (error: unknown) {
      console.error('Lỗi khi gọi API tư vấn kỹ thuật:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể xử lý yêu cầu tư vấn vào lúc này.';
      res.status(500).json({
        error: `Hệ thống tư vấn AI tạm thời gián đoạn (${message}). Vui lòng thử lại sau hoặc gọi kỹ thuật viên 1800-6868.`,
      });
    }
  });

  // Kiểm tra sức khỏe máy chủ
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'van-luc-tools-storefront' });
  });

  // API SEO công khai (chỉ trả metadata SEO, không lộ dữ liệu nội bộ/PII)
  app.get('/api/public/seo', async (_req: Request, res: Response) => {
    const db = await getDb();
    res.setHeader('Cache-Control', 'public, max-age=120');
    res.json(buildPublicSeoPayload(db));
  });

  // API Khuyến mãi & Mã giảm giá công khai (đồng bộ trực tiếp từ dữ liệu Quản trị Admin)
  app.get('/api/public/promotions', async (_req: Request, res: Response) => {
    const db = await getDb();
    res.setHeader('Cache-Control', 'no-store');
    const activeCampaigns = db.campaigns.filter((c) => c.isActive);
    const activeCoupons = db.coupons.filter(
      (c) => c.isActive && c.usedCount < c.usageLimit
    );
    const popupBanners = db.banners
      .filter((b) => b.isVisible && b.position === 'popup')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const promoBanners = db.banners
      .filter(
        (b) =>
          b.isVisible &&
          (b.position === 'popup' || b.position === 'sub_banner' || b.position === 'category_banner')
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const promoBlocks = db.contentBlocks
      .filter(
        (b) =>
          b.isVisible &&
          (b.type === 'promo_products' || b.type === 'popup' || b.type === 'header')
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const discountedProducts = db.products.filter((p) => {
      if (!p.isPublished) return false;
      const effectivePrice = p.promoPrice && p.promoPrice > 0 ? p.promoPrice : p.price;
      const compareBase = p.originalPrice ?? p.price;
      return (
        effectivePrice < compareBase ||
        (typeof p.discountPercent === 'number' && p.discountPercent > 0) ||
        (typeof p.promoPrice === 'number' && p.promoPrice > 0 && p.promoPrice < p.price)
      );
    });

    res.json({
      syncedAt: new Date().toISOString(),
      campaigns: activeCampaigns.map((c) => ({
        id: c.id,
        name: c.name,
        bannerTitle: c.bannerTitle,
        bannerImageUrl: c.bannerImageUrl,
        ticketImageUrl: c.ticketImageUrl,
        scopeLabel: c.scopeLabel,
        startAt: c.startAt,
        endAt: c.endAt,
      })),
      coupons: activeCoupons.map((cp) => ({
        id: cp.id,
        code: cp.code,
        name: cp.name,
        discountType: cp.discountType,
        discountValue: cp.discountValue,
        minOrderValue: cp.minOrderValue,
        usageLimit: cp.usageLimit,
        usedCount: cp.usedCount,
        scope: cp.scope,
        targetIds: cp.targetIds,
        ticketImageUrl: cp.ticketImageUrl,
        promoImageUrl: cp.promoImageUrl,
        startAt: cp.startAt,
        endAt: cp.endAt,
      })),
      popupBanners: popupBanners.map((b) => ({
        id: b.id,
        title: b.title,
        eyebrow: b.eyebrow,
        subtitle: b.subtitle,
        imageUrl: b.imageUrl,
        linkUrl: b.linkUrl,
        actionLabel: b.actionLabel,
        position: b.position,
        targetCategoryId: b.targetCategoryId,
        startAt: b.startAt,
        endAt: b.endAt,
      })),
      promoBanners: promoBanners.map((b) => ({
        id: b.id,
        title: b.title,
        eyebrow: b.eyebrow,
        subtitle: b.subtitle,
        imageUrl: b.imageUrl,
        linkUrl: b.linkUrl,
        actionLabel: b.actionLabel,
        position: b.position,
        targetCategoryId: b.targetCategoryId,
        startAt: b.startAt,
        endAt: b.endAt,
      })),
      promoBlocks: promoBlocks.map((bl) => ({
        id: bl.id,
        type: bl.type,
        title: bl.title,
        summary: bl.summary,
        bodyText: bl.bodyText,
        imageUrl: bl.imageUrl,
        ctaLabel: bl.ctaLabel,
        linkUrl: bl.linkUrl,
        startAt: bl.startAt,
        endAt: bl.endAt,
      })),
      discountedProducts: discountedProducts.map((p) => {
        const effectivePrice =
          p.promoPrice && p.promoPrice > 0 && p.promoPrice < (p.originalPrice ?? p.price)
            ? p.promoPrice
            : p.price;
        const baseOriginal =
          p.originalPrice && p.originalPrice > effectivePrice
            ? p.originalPrice
            : p.price > effectivePrice
              ? p.price
              : undefined;
        const discountPercent =
          p.discountPercent && p.discountPercent > 0
            ? p.discountPercent
            : baseOriginal && baseOriginal > effectivePrice
              ? Math.round(((baseOriginal - effectivePrice) / baseOriginal) * 100)
              : 0;

        return {
          id: p.id,
          slug: p.slug,
          sku: p.sku,
          name: p.name,
          brand: p.brand,
          categoryId: p.categoryId,
          subCategory: p.subCategory,
          powerSource: p.powerSource,
          price: effectivePrice,
          originalPrice: baseOriginal,
          promoPrice: p.promoPrice,
          discountPercent,
          imageUrl: p.imageUrl,
          inStock: p.stockQuantity > 0,
          shortSummary: p.shortSummary,
          description: p.description,
          origin: p.origin,
          warrantyMonths: p.warrantyMonths,
          rating: p.rating,
          reviewCount: p.reviewCount,
          specs: p.specs,
          variants: p.variants,
        };
      }),
    });
  });

  // Robots.txt chuẩn SEO với đường dẫn Sitemap tự động khớp tên miền thực tế
  app.get('/robots.txt', async (req: Request, res: Response) => {
    const db = await getDb();
    const origin = resolveRequestOrigin(req, db);
    const sitemapLine = `Sitemap: ${origin}/sitemap.xml`;
    let robotsText = (db.seoConfig.robotsTxt || 'User-agent: *\nAllow: /\nDisallow: /admin').trim();
    if (/^Sitemap:/im.test(robotsText)) {
      robotsText = robotsText.replace(/^Sitemap:.*$/im, sitemapLine);
    } else {
      robotsText = `${robotsText}\n${sitemapLine}`;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`${robotsText}\n`);
  });

  // Sitemap XML đầy đủ danh mục, nhóm nổi bật, thương hiệu, sản phẩm (kèm ảnh) & bài viết
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const db = await getDb();
    if (!db.seoConfig.sitemapEnabled) {
      res.status(404).end();
      return;
    }
    const origin = resolveRequestOrigin(req, db);
    const { xml } = buildSitemapXml(db, origin);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  // Bộ định tuyến API Quản trị Admin GPA Tools (/api/admin/*)
  app.use('/api/admin', createAdminRouter());

  // Middleware thực thi quy tắc chuyển hướng 301/302 do Admin cấu hình
  app.use(async (req: Request, res: Response, next) => {
    if (!isHtmlPageRequest(req)) {
      next();
      return;
    }
    try {
      const db = await getDb();
      const matched = findMatchingRedirect(req.path, db);
      if (matched) {
        res.redirect(matched.statusCode, matched.toPath);
        return;
      }
    } catch {
      // Không chặn hiển thị trang nếu đọc redirect rule lỗi
    }
    next();
  });

  if (!isProduction) {
    // Trong chế độ phát triển, nhúng Vite middleware và bơm SEO theo từng route cho bot & trình duyệt
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(async (req: Request, res: Response, next) => {
      if (!isHtmlPageRequest(req)) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const db = await getDb();
        const seoHtml = injectStorefrontSeoHtml(transformed, req, db);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(seoHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    // Trong chế độ production, phục vụ tệp tĩnh (tắt index tự động để mọi route HTML đi qua bộ tiêm SEO)
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
    app.get('*', async (req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        try {
          const rawHtml = fs.readFileSync(indexHtml, 'utf-8');
          const db = await getDb();
          const seoHtml = injectStorefrontSeoHtml(rawHtml, req, db);
          res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(seoHtml);
        } catch {
          res.sendFile(indexHtml);
        }
      } else {
        res.status(404).send('Không tìm thấy giao diện đã biên dịch.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GPA (Gia Phúc Ân) Tools Storefront đang chạy tại http://localhost:${PORT}`);
  });
}

startServer();
