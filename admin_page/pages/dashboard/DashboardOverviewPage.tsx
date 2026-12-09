/**
 * @file frontend/admin_page/pages/dashboard/DashboardOverviewPage.tsx
 * @description Dashboard tổng quan: Bộ lọc thời gian, phân biệt các loại doanh thu/lợi nhuận, biểu đồ và cảnh báo tồn kho.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  Calendar,
  CheckCircle2,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { DualBarChart, HorizontalShareList } from '../../components/charts/AdminCharts';
import {
  DemoDataNotice,
  ErrorBanner,
  LoadingState,
  StatCard,
} from '../../components/common/AdminUi';
import { AdminThumbnail } from '../../components/common/AdminImageField';
import { adminFetch } from '../../services/apiClient';
import { formatCurrencyVND, formatNumberVN } from '../../utils/formatters';

interface DashboardResponse {
  summary: {
    range: string;
    hasDemoData: boolean;
    hasCompleteCostData: boolean;
    missingCostItemCount: number;
    ordersCount: number;
    pendingOrdersCount: number;
    completedOrdersCount: number;
    cancelledOrdersCount: number;
    orderedRevenue: number;
    paidRevenue: number;
    unpaidRevenue: number;
    refundTotal: number;
    netRevenue: number;
    discountTotal: number;
    shippingCollected: number;
    estimatedNetProfit: number | null;
    profitMarginPercent: number | null;
  };
  todayRevenue: number;
  activeProductsCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalCustomers: number;
  newCustomersInRange: number;
  avgOrderValue: number;
  conversionRatePercent: number | null;
  topProducts: {
    id: string;
    sku: string;
    name: string;
    brand: string;
    imageUrl?: string;
    price: number;
    salesCount: number;
    stockQuantity: number;
    estimatedRevenue: number;
  }[];
  topCategories: { id: string; name: string; revenue: number; count: number }[];
  revenueByBrand: { brand: string; revenue: number }[];
  chartSeries: {
    label: string;
    dateKey: string;
    orderedRevenue: number;
    paidRevenue: number;
    orderCount: number;
  }[];
  lowStockAlerts: {
    id: string;
    sku: string;
    name: string;
    imageUrl?: string;
    stockQuantity: number;
    minStockThreshold: number;
  }[];
}

const TIME_FILTERS = [
  { id: 'today', label: 'Hôm nay' },
  { id: 'yesterday', label: 'Hôm qua' },
  { id: '7d', label: '7 ngày' },
  { id: '30d', label: '30 ngày' },
  { id: 'this_month', label: 'Tháng này' },
  { id: 'last_month', label: 'Tháng trước' },
  { id: 'quarter', label: 'Quý này' },
  { id: 'year', label: 'Năm nay' },
  { id: 'custom', label: 'Tùy chọn' },
];

export const DashboardOverviewPage: React.FC<{
  onNavigate: (path: string) => void;
}> = ({ onNavigate }) => {
  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom' && customFrom) qs.set('from', customFrom);
      if (range === 'custom' && customTo) qs.set('to', customTo);
      const res = await adminFetch<DashboardResponse>(`/dashboard?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu tổng quan.');
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo]);

  useEffect(() => {
    if (range !== 'custom' || (customFrom && customTo)) {
      loadDashboard();
    }
  }, [loadDashboard, range, customFrom, customTo]);

  return (
    <div className="space-y-6">
      {/* Thanh tiêu đề + Bộ lọc thời gian */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Dashboard tổng quan kinh doanh</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Phân tách rõ doanh thu đặt hàng, đã thanh toán, doanh thu thuần, hoàn tiền và lợi nhuận ước tính.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TIME_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setRange(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                range === f.id
                  ? 'bg-[#0A0A0A] text-white'
                  : 'border border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#0A0A0A] hover:text-[#0A0A0A]'
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={loadDashboard}
            aria-label="Làm mới số liệu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#0A0A0A] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white p-3.5 text-xs">
          <Calendar className="h-4 w-4 text-[#DC2626]" />
          <label className="flex items-center gap-2 font-medium">
            Từ ngày:
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-lg border border-[#D4D4D8] px-2.5 py-1.5"
            />
          </label>
          <label className="flex items-center gap-2 font-medium">
            Đến ngày:
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-lg border border-[#D4D4D8] px-2.5 py-1.5"
            />
          </label>
        </div>
      )}

      {data?.summary.hasDemoData && (
        <DemoDataNotice message="Các đơn hàng, khách hàng và số liệu chi phí khởi tạo ban đầu là dữ liệu minh họa (demo). Danh mục 74 sản phẩm được nạp từ catalog GPA hiện tại." />
      )}

      {error && <ErrorBanner message={error} onRetry={loadDashboard} />}
      {loading && !data && <LoadingState />}

      {data && (
        <>
          {/* Hàng KPI Tài chính tách bạch */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Doanh thu đặt hàng (Kỳ lọc)"
              value={formatCurrencyVND(data.summary.orderedRevenue)}
              subText={`Hôm nay: ${formatCurrencyVND(data.todayRevenue)}`}
              tone="default"
              icon={<Wallet className="h-4 w-4" />}
            />
            <StatCard
              label="Doanh thu đã thanh toán"
              value={formatCurrencyVND(data.summary.paidRevenue)}
              subText={`Chờ thu / COD: ${formatCurrencyVND(data.summary.unpaidRevenue)}`}
              tone="green"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
            <StatCard
              label="Doanh thu thuần"
              value={formatCurrencyVND(data.summary.netRevenue)}
              subText={`Đã trừ hoàn tiền: ${formatCurrencyVND(data.summary.refundTotal)}`}
              tone="blue"
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <StatCard
              label="Hoàn tiền & Giảm giá"
              value={formatCurrencyVND(data.summary.refundTotal + data.summary.discountTotal)}
              subText={`Hoàn: ${formatCurrencyVND(data.summary.refundTotal)} · Mã giảm: ${formatCurrencyVND(data.summary.discountTotal)}`}
              tone="amber"
            />
            <StatCard
              label="Lợi nhuận ước tính"
              value={
                data.summary.estimatedNetProfit !== null
                  ? formatCurrencyVND(data.summary.estimatedNetProfit)
                  : 'Chưa đủ giá vốn'
              }
              subText={
                data.summary.hasCompleteCostData
                  ? `Biên LN ước tính: ${data.summary.profitMarginPercent ?? 0}%`
                  : `Thiếu giá vốn ở ${data.summary.missingCostItemCount} dòng hàng`
              }
              tone={data.summary.estimatedNetProfit !== null ? 'green' : 'amber'}
            />
          </div>

          {/* Hàng KPI Vận hành đơn hàng, kho, khách hàng */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
            <StatCard
              label="Tổng đơn hàng"
              value={formatNumberVN(data.summary.ordersCount)}
              subText={`AOV: ${formatCurrencyVND(data.avgOrderValue)}`}
              icon={<ShoppingBag className="h-4 w-4" />}
            />
            <StatCard
              label="Đơn chờ xử lý"
              value={formatNumberVN(data.summary.pendingOrdersCount)}
              subText={`Hoàn thành: ${data.summary.completedOrdersCount} · Hủy: ${data.summary.cancelledOrdersCount}`}
              tone="amber"
            />
            <StatCard
              label="SP đang kinh doanh"
              value={formatNumberVN(data.activeProductsCount)}
              subText="Đang hiển thị trên storefront"
              icon={<Package className="h-4 w-4" />}
            />
            <StatCard
              label="Sắp hết / Hết hàng"
              value={`${data.lowStockCount} / ${data.outOfStockCount}`}
              subText="Cần nhập bổ sung kho"
              tone={data.outOfStockCount > 0 ? 'red' : 'default'}
              icon={<Boxes className="h-4 w-4" />}
            />
            <StatCard
              label="Khách hàng"
              value={formatNumberVN(data.totalCustomers)}
              subText={`Mới trong kỳ: +${data.newCustomersInRange}`}
              icon={<Users className="h-4 w-4" />}
            />
            <StatCard
              label="Tỷ lệ chuyển đổi"
              value={
                data.conversionRatePercent !== null
                  ? `${data.conversionRatePercent}%`
                  : 'Chưa kết nối GA4'
              }
              subText="Cần tích hợp GA4 ở mục Truy cập"
            />
          </div>

          {/* Biểu đồ doanh thu 7 ngày + Doanh thu theo thương hiệu */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <DualBarChart
                title="Doanh thu đặt hàng & Đã thanh toán (7 ngày gần nhất)"
                subtitle="Di chuột lên cột để xem giá trị chính xác"
                primaryLabel="Đặt hàng"
                secondaryLabel="Đã thanh toán"
                data={data.chartSeries.map((c) => ({
                  label: c.label,
                  primary: c.orderedRevenue,
                  secondary: c.paidRevenue,
                  countLabel: `${c.orderCount} đơn`,
                }))}
              />
            </div>

            <div className="lg:col-span-5">
              <HorizontalShareList
                title="Doanh thu ước tính theo Thương hiệu (Catalog)"
                subtitle="Tính trên giá bán × lượt bán ghi nhận"
                items={data.revenueByBrand.map((b) => ({
                  label: b.brand,
                  value: b.revenue,
                  formattedValue: formatCurrencyVND(b.revenue),
                }))}
              />
            </div>
          </div>

          {/* Top sản phẩm + Top danh mục + Cảnh báo kho */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-5 rounded-xl border border-[#E4E4E7] bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0A0A0A]">Top sản phẩm bán chạy</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin/products')}
                  className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                >
                  Xem tất cả →
                </button>
              </div>
              <div className="mt-4 divide-y divide-[#F4F4F5]">
                {data.topProducts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AdminThumbnail src={p.imageUrl} alt={p.name} size="xs" />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#0A0A0A]">{p.name}</div>
                        <div className="text-[#71717A]">
                          {p.sku} · {p.brand} · Đã bán: <strong className="text-[#0A0A0A]">{p.salesCount}</strong>
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-semibold text-[#DC2626] tabular-nums">
                      {formatCurrencyVND(p.estimatedRevenue)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="xl:col-span-4">
              <HorizontalShareList
                title="Top danh mục nổi bật"
                subtitle="Nhóm hàng có doanh số cao nhất"
                barColor="bg-[#0A0A0A]"
                items={data.topCategories.map((c) => ({
                  label: c.name,
                  value: c.revenue,
                  formattedValue: `${c.count} SP`,
                }))}
              />
            </div>

            <div className="xl:col-span-3 rounded-xl border border-[#E4E4E7] bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#0A0A0A]">
                  <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
                  <span>Cảnh báo tồn kho</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin/inventory')}
                  className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                >
                  Nhập kho
                </button>
              </div>
              <div className="mt-4 space-y-2.5">
                {data.lowStockAlerts.length === 0 ? (
                  <p className="text-xs text-[#71717A]">Kho hàng ổn định.</p>
                ) : (
                  data.lowStockAlerts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#F4F4F5] bg-[#FAFAFA] px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <AdminThumbnail src={item.imageUrl} alt={item.name} size="xs" />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#0A0A0A]">{item.name}</div>
                          <div className="text-[11px] text-[#71717A]">{item.sku}</div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 font-semibold tabular-nums ${
                          item.stockQuantity === 0
                            ? 'bg-[#FEF2F2] text-[#DC2626]'
                            : 'bg-[#FFFBEB] text-[#B45309]'
                        }`}
                      >
                        Tồn: {item.stockQuantity}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
