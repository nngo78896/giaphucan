/**
 * @file frontend/admin_page/layouts/AdminLayout.tsx
 * @description Khung giao diện quản trị GPA: Sidebar thu gọn, Header, Breadcrumb, Tìm kiếm nhanh, Thông báo & Hồ sơ.
 */

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileBarChart2,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Package,
  PanelLeft,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  TicketPercent,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../hooks/useAdminAuth';
import {
  ADMIN_ROUTES,
  ADMIN_ROUTE_GROUPS,
  AdminRouteConfig,
} from '../routes/adminRoutes';
import { AdminModuleId } from '../types/admin';
import { ROLE_LABELS } from '../utils/permissions';

const MODULE_ICONS: Record<AdminModuleId, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />,
  products: <Package className="h-4 w-4 shrink-0" aria-hidden="true" />,
  categories: <FolderTree className="h-4 w-4 shrink-0" aria-hidden="true" />,
  brands: <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />,
  orders: <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />,
  customers: <Users className="h-4 w-4 shrink-0" aria-hidden="true" />,
  inventory: <Boxes className="h-4 w-4 shrink-0" aria-hidden="true" />,
  promotions: <TicketPercent className="h-4 w-4 shrink-0" aria-hidden="true" />,
  content: <PanelLeft className="h-4 w-4 shrink-0" aria-hidden="true" />,
  banners: <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />,
  articles: <Newspaper className="h-4 w-4 shrink-0" aria-hidden="true" />,
  video_reviews: <Video className="h-4 w-4 shrink-0" aria-hidden="true" />,
  seo: <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />,
  finance: <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />,
  reports: <FileBarChart2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  analytics: <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  employees: <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />,
  activity_logs: <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />,
  settings: <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />,
};

interface AdminLayoutProps {
  currentRoute: AdminRouteConfig;
  onNavigate: (path: string) => void;
  onOpenStorefront: () => void;
  alerts?: { title: string; detail: string; path: string }[];
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentRoute,
  onNavigate,
  onOpenStorefront,
  alerts = [],
  children,
}) => {
  const { user, canView, logout } = useAdminAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const visibleRoutes = useMemo(
    () => ADMIN_ROUTES.filter((route) => canView(route.id)),
    [canView]
  );

  const quickSearchMatches = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    return visibleRoutes.filter(
      (r) =>
        r.label.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
    );
  }, [quickQuery, visibleRoutes]);

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#0A0A0A] text-[#E4E4E7]">
      {/* Logo thương hiệu GPA */}
      <div className="flex h-16 items-center justify-between border-b border-[#27272A] px-4">
        <button
          type="button"
          onClick={() => {
            onNavigate('/admin');
            if (isMobile) setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <img
            src="/assets/aistudio/Thi_t_k__ch_a_c__t_n_08ed3828.png"
            alt="Logo GPA Tools"
            width={1964}
            height={1964}
            className="h-11 w-11 shrink-0 object-contain"
          />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white">
                GPA ADMIN
              </div>
              <div className="truncate text-[11px] text-[#A1A1AA]">
                Gia Phúc Ân Tools
              </div>
            </div>
          )}
        </button>
        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Mở rộng menu bên' : 'Thu gọn menu bên'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Danh sách phân hệ theo nhóm */}
      <nav aria-label="Điều hướng quản trị" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {ADMIN_ROUTE_GROUPS.map((group) => {
          const items = visibleRoutes.filter((r) => r.group === group.id);
          if (items.length === 0) return null;
          return (
            <div key={group.id}>
              {(!collapsed || isMobile) && (
                <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = currentRoute.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={collapsed && !isMobile ? item.label : undefined}
                      onClick={() => {
                        onNavigate(item.path);
                        if (isMobile) setMobileOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#DC2626] text-white'
                          : 'text-[#D4D4D8] hover:bg-white/10 hover:text-white'
                      } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                    >
                      {MODULE_ICONS[item.id]}
                      {(!collapsed || isMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Chân sidebar: Quay về trang bán hàng */}
      <div className="border-t border-[#27272A] p-3">
        <button
          type="button"
          onClick={onOpenStorefront}
          className={`flex w-full items-center gap-2 rounded-lg border border-[#27272A] bg-[#141414] px-3 py-2 text-xs font-medium text-[#E4E4E7] hover:border-[#DC2626] hover:text-white cursor-pointer ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
          title="Mở website bán hàng GPA Tools"
        >
          <ExternalLink className="h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Xem website bán hàng</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] flex">
      {/* Sidebar Desktop */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-[#27272A] transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[268px] shrink-0 shadow-2xl">{renderSidebarContent(true)}</div>
          <div
            className="flex-1 bg-black/55"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Cột nội dung chính */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu quản trị"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#0A0A0A] hover:bg-[#F4F4F5] lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Breadcrumb */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="font-medium text-[#71717A] hover:text-[#DC2626] cursor-pointer"
                >
                  Admin
                </button>
                <span className="text-[#D4D4D8]">/</span>
                <span className="truncate font-semibold text-[#0A0A0A]">
                  {currentRoute.label}
                </span>
              </nav>
            </div>

            {/* Tìm kiếm nhanh module + Thông báo + Tài khoản */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative hidden md:block w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Đi nhanh tới phân hệ..."
                  className="h-9 w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] pr-3 pl-9 text-xs text-[#0A0A0A] placeholder:text-[#71717A] focus:border-[#DC2626] focus:bg-white focus:outline-none"
                />
                {quickSearchMatches.length > 0 && (
                  <div className="absolute right-0 left-0 top-[calc(100%+6px)] z-40 rounded-xl border border-[#E4E4E7] bg-white p-1.5 shadow-lg">
                    {quickSearchMatches.slice(0, 6).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onNavigate(m.path);
                          setQuickQuery('');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                      >
                        {MODULE_ICONS[m.id]}
                        <span className="font-medium">{m.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Chuông thông báo vận hành */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotif((prev) => !prev);
                    setShowProfile(false);
                  }}
                  aria-label="Thông báo hệ thống"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {alerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white tabular-nums">
                      {alerts.length}
                    </span>
                  )}
                </button>
                {showNotif && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-80 rounded-xl border border-[#E4E4E7] bg-white p-3 shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-2">
                      <span className="text-xs font-semibold text-[#0A0A0A]">
                        Cảnh báo vận hành ({alerts.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowNotif(false)}
                        className="text-xs text-[#71717A] hover:text-[#0A0A0A] cursor-pointer"
                      >
                        Đóng
                      </button>
                    </div>
                    <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                      {alerts.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#71717A]">
                          Chưa có cảnh báo mới.
                        </p>
                      ) : (
                        alerts.map((a, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setShowNotif(false);
                              onNavigate(a.path);
                            }}
                            className="block w-full rounded-lg border border-[#F4F4F5] bg-[#FAFAFA] p-2.5 text-left hover:border-[#DC2626] cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-[#0A0A0A]">{a.title}</div>
                            <div className="mt-0.5 text-[11px] text-[#52525B]">{a.detail}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Hồ sơ nhân viên */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfile((prev) => !prev);
                    setShowNotif(false);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-left hover:bg-[#FAFAFA] cursor-pointer"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0A0A0A] text-xs font-bold text-white">
                    {user?.name?.charAt(0).toUpperCase() ?? 'A'}
                  </span>
                  <div className="hidden sm:block max-w-[140px]">
                    <div className="truncate text-xs font-semibold text-[#0A0A0A]">
                      {user?.name}
                    </div>
                    <div className="truncate text-[10px] text-[#71717A]">
                      {user ? ROLE_LABELS[user.roleId] : ''}
                    </div>
                  </div>
                </button>

                {showProfile && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-60 rounded-xl border border-[#E4E4E7] bg-white p-2 shadow-xl">
                    <div className="border-b border-[#F4F4F5] px-3 py-2">
                      <div className="text-xs font-semibold text-[#0A0A0A]">{user?.name}</div>
                      <div className="text-[11px] text-[#71717A]">{user?.email}</div>
                      <div className="mt-1 inline-block rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#DC2626]">
                        {user ? ROLE_LABELS[user.roleId] : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfile(false);
                        logout();
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Nội dung từng phân hệ */}
        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-[1440px] space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};
