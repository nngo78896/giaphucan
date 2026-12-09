/**
 * @file frontend/admin_page/routes/adminRoutes.ts
 * @description Định nghĩa toàn bộ tuyến đường nội bộ của Admin (/admin/*), nhóm điều hướng và quyền yêu cầu.
 */

import { AdminModuleId } from '../types/admin';

export interface AdminRouteConfig {
  id: AdminModuleId;
  path: string;
  label: string;
  group: 'overview' | 'operations' | 'website' | 'finance' | 'system';
  description: string;
}

export const ADMIN_ROUTE_GROUPS: { id: AdminRouteConfig['group']; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'operations', label: 'Vận hành bán hàng' },
  { id: 'website', label: 'Website & Marketing' },
  { id: 'finance', label: 'Tài chính & Phân tích' },
  { id: 'system', label: 'Nhân sự & Bảo mật' },
];

export const ADMIN_ROUTES: AdminRouteConfig[] = [
  {
    id: 'dashboard',
    path: '/admin',
    label: 'Dashboard tổng quan',
    group: 'overview',
    description: 'Doanh thu, đơn hàng, tồn kho và chỉ số vận hành theo thời gian',
  },
  {
    id: 'products',
    path: '/admin/products',
    label: 'Sản phẩm',
    group: 'operations',
    description: 'Danh mục máy móc, biến thể, giá nhập/bán và Import/Export',
  },
  {
    id: 'categories',
    path: '/admin/categories',
    label: 'Danh mục',
    group: 'operations',
    description: 'Cây danh mục nhiều cấp, bộ lọc thuộc tính và cấu hình SEO',
  },
  {
    id: 'brands',
    path: '/admin/brands',
    label: 'Thương hiệu',
    group: 'operations',
    description: 'Thương hiệu ủy quyền, nhà sản xuất, xuất xứ và bộ sưu tập',
  },
  {
    id: 'orders',
    path: '/admin/orders',
    label: 'Đơn hàng',
    group: 'operations',
    description: 'Xử lý 10 trạng thái đơn hàng, đổi trả, hoàn tiền và in phiếu',
  },
  {
    id: 'customers',
    path: '/admin/customers',
    label: 'Khách hàng',
    group: 'operations',
    description: 'Hồ sơ khách hàng, phân nhóm doanh nghiệp/thân thiết và chăm sóc',
  },
  {
    id: 'inventory',
    path: '/admin/inventory',
    label: 'Kho & Tồn kho',
    group: 'operations',
    description: 'Nhập xuất kho, kiểm kê, nhà cung cấp, giá vốn và cảnh báo tồn',
  },
  {
    id: 'promotions',
    path: '/admin/promotions',
    label: 'Khuyến mãi & Đánh giá',
    group: 'website',
    description: 'Mã giảm giá, chiến dịch bán hàng và kiểm duyệt đánh giá',
  },
  {
    id: 'content',
    path: '/admin/content',
    label: 'Nội dung Website',
    group: 'website',
    description: 'Header, footer, menu, popup, khối sản phẩm và trang thông tin',
  },
  {
    id: 'banners',
    path: '/admin/banners',
    label: 'Banner & Slider',
    group: 'website',
    description: 'Quản lý banner trang chủ, banner khuyến mãi, vị trí và lịch hiển thị',
  },
  {
    id: 'articles',
    path: '/admin/articles',
    label: 'Bài viết & Tin tức',
    group: 'website',
    description: 'Bài viết kiến thức kỹ thuật, hướng dẫn chọn máy và tin tức nổi bật',
  },
  {
    id: 'video_reviews',
    path: '/admin/video-reviews',
    label: 'Video Review',
    group: 'website',
    description: 'Video review thử tải thực tế TikTok/YouTube và sản phẩm liên kết',
  },
  {
    id: 'seo',
    path: '/admin/seo',
    label: 'Quản lý SEO',
    group: 'website',
    description: 'Meta tags, Schema.org, kiểm tra lỗi SEO, Sitemap và Redirect',
  },
  {
    id: 'finance',
    path: '/admin/finance',
    label: 'Tài chính & Kế toán',
    group: 'finance',
    description: 'Doanh thu thuần, giá vốn, chi phí, đối soát và lợi nhuận ước tính',
  },
  {
    id: 'reports',
    path: '/admin/reports',
    label: 'Báo cáo tổng hợp',
    group: 'finance',
    description: 'Báo cáo dành riêng cho Kế toán và Chủ cửa hàng, xuất CSV/In',
  },
  {
    id: 'analytics',
    path: '/admin/analytics',
    label: 'Truy cập & Hiệu quả',
    group: 'finance',
    description: 'Phễu chuyển đổi, nguồn truy cập và cấu hình GA4 / Search Console',
  },
  {
    id: 'employees',
    path: '/admin/employees',
    label: 'Nhân viên & Phân quyền',
    group: 'system',
    description: 'Quản lý tài khoản nhân viên, 6 vai trò RBAC và quyền chi tiết',
  },
  {
    id: 'activity_logs',
    path: '/admin/activity-logs',
    label: 'Nhật ký & Bảo mật',
    group: 'system',
    description: 'Lịch sử thao tác quan trọng, phiên đăng nhập và sao lưu/khôi phục',
  },
  {
    id: 'settings',
    path: '/admin/settings',
    label: 'Cài đặt hệ thống',
    group: 'system',
    description: 'Thông tin cửa hàng, thuế VAT, vận chuyển, thanh toán và chính sách',
  },
];

export function matchAdminRoute(pathname: string): AdminRouteConfig {
  const clean = pathname.replace(/\/+$/, '') || '/admin';
  const found = ADMIN_ROUTES.find((r) => r.path === clean);
  return found ?? ADMIN_ROUTES[0];
}
