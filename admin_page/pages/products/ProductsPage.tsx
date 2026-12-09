/**
 * @file frontend/admin_page/pages/products/ProductsPage.tsx
 * @description Quản lý sản phẩm toàn diện: Thêm/sửa/xóa/nhân bản/ẩn-hiện, biến thể đa thuộc tính,
 * Import CSV (tải file mẫu, xem trước, kiểm tra SKU trùng, xác nhận ghi đè, báo cáo lỗi) và Export CSV.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ConfirmDialog,
  ErrorBanner,
  LoadingState,
} from '../../components/common/AdminUi';
import {
  AdminThumbnail,
  GalleryImagesField,
  ImageInputField,
} from '../../components/common/AdminImageField';
import { DataTable, DataTableColumn } from '../../components/tables/DataTable';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import { AdminCategory, AdminProduct, AdminProductVariant } from '../../types/admin';
import { downloadCsvFile, parseCsvText } from '../../utils/csv';
import {
  formatCurrencyVND,
  formatDateVN,
  normalizeTextVN,
  toSlug,
} from '../../utils/formatters';

interface ParsedImportRow {
  sku: string;
  name: string;
  brand: string;
  categoryId: string;
  subCategory: string;
  price: number;
  costPrice: number | null;
  stockQuantity: number;
  valid: boolean;
  error?: string;
}

export const ProductsPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Bộ lọc & phân trang
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'hidden'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [sortBy, setSortBy] = useState<'created_desc' | 'name_asc' | 'price_asc' | 'price_desc' | 'sales_desc'>('created_desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal tạo/sửa sản phẩm
  const [editingProduct, setEditingProduct] = useState<Partial<AdminProduct> | null>(null);
  const [saving, setSaving] = useState(false);

  // Xác nhận xóa
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);

  // Modal Import CSV
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedImportRow[]>([]);
  const [updateExistingBySku, setUpdateExistingBySku] = useState(false);
  const [confirmedOverwrite, setConfirmedOverwrite] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<{
    createdCount: number;
    updatedCount: number;
    failedCount: number;
    errors: { rowIndex: number; sku: string; reason: string }[];
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, catRes] = await Promise.all([
        adminFetch<{ items: AdminProduct[] }>('/products'),
        adminFetch<{ items: AdminCategory[] }>('/categories'),
      ]);
      setProducts(prodRes.items);
      setCategories(catRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách sản phẩm.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const brandsList = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))).sort(),
    [products]
  );

  const level1Categories = useMemo(
    () => categories.filter((c) => c.level === 1),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = normalizeTextVN(query);
    const list = products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (brandFilter !== 'all' && p.brand !== brandFilter) return false;
      if (statusFilter === 'published' && !p.isPublished) return false;
      if (statusFilter === 'hidden' && p.isPublished) return false;
      if (stockFilter === 'in_stock' && p.stockQuantity <= p.minStockThreshold) return false;
      if (
        stockFilter === 'low_stock' &&
        (p.stockQuantity <= 0 || p.stockQuantity > p.minStockThreshold)
      ) {
        return false;
      }
      if (stockFilter === 'out_of_stock' && p.stockQuantity > 0) return false;

      if (q) {
        const hay = normalizeTextVN(`${p.name} ${p.sku} ${p.barcode} ${p.brand} ${p.subCategory}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'name_asc') sorted.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    else if (sortBy === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'sales_desc') sorted.sort((a, b) => b.salesCount - a.salesCount);
    else sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return sorted;
  }, [products, query, categoryFilter, brandFilter, statusFilter, stockFilter, sortBy]);

  const pagedProducts = useMemo(
    () => filteredProducts.slice((page - 1) * pageSize, page * pageSize),
    [filteredProducts, page]
  );

  useEffect(() => {
    setPage(1);
  }, [query, categoryFilter, brandFilter, statusFilter, stockFilter, sortBy]);

  const openNewModal = () => {
    setEditingProduct({
      name: '',
      sku: '',
      barcode: '',
      brand: brandsList[0] ?? 'Makita',
      categoryId: level1Categories[0]?.id ?? 'dung-cu-dung-pin',
      subCategory: '',
      powerSource: 'pin',
      costPrice: null,
      price: 0,
      originalPrice: undefined,
      stockQuantity: 10,
      minStockThreshold: 5,
      isPublished: true,
      origin: 'Chính hãng',
      warrantyMonths: 12,
      weightKg: 1.5,
      dimensionsCm: '30 x 22 x 10 cm',
      shortSummary: '',
      description: '',
      imageUrl: '',
      galleryImages: [],
      videoUrl: '',
      specs: [{ label: 'Điện áp / Công suất', value: '' }],
      variants: [
        {
          id: `var-${Date.now()}`,
          label: 'Phiên bản tiêu chuẩn',
          sku: '',
          costPrice: null,
          price: 0,
          stockQuantity: 10,
          inStock: true,
        },
      ],
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name?.trim() || !editingProduct.sku?.trim()) {
      onToast('error', 'Vui lòng nhập đầy đủ tên sản phẩm và mã SKU.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...editingProduct,
        slug: editingProduct.slug?.trim() || toSlug(editingProduct.name),
        discountPercent:
          editingProduct.originalPrice &&
          editingProduct.price &&
          editingProduct.originalPrice > editingProduct.price
            ? Math.round(
                ((editingProduct.originalPrice - editingProduct.price) /
                  editingProduct.originalPrice) *
                  100
              )
            : undefined,
      };
      if (editingProduct.id) {
        const res = await adminFetch<{ item: AdminProduct }>(`/products/${editingProduct.id}`, {
          method: 'PUT',
          body: payload,
        });
        setProducts((prev) => prev.map((p) => (p.id === res.item.id ? res.item : p)));
        onToast('success', `Đã cập nhật sản phẩm ${res.item.sku}.`);
      } else {
        const res = await adminFetch<{ item: AdminProduct }>('/products', {
          method: 'POST',
          body: payload,
        });
        setProducts((prev) => [res.item, ...prev]);
        onToast('success', `Đã thêm sản phẩm mới ${res.item.sku}.`);
      }
      setEditingProduct(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu sản phẩm.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (product: AdminProduct) => {
    try {
      const res = await adminFetch<{ item: AdminProduct }>(`/products/${product.id}`, {
        method: 'PUT',
        body: { isPublished: !product.isPublished },
      });
      setProducts((prev) => prev.map((p) => (p.id === res.item.id ? res.item : p)));
      onToast(
        'success',
        res.item.isPublished ? `Đã hiển thị ${res.item.sku}.` : `Đã ẩn ${res.item.sku}.`
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể đổi trạng thái.');
    }
  };

  const handleDuplicate = async (product: AdminProduct) => {
    try {
      const res = await adminFetch<{ item: AdminProduct }>(`/products/${product.id}/duplicate`, {
        method: 'POST',
      });
      setProducts((prev) => [res.item, ...prev]);
      onToast('success', `Đã nhân bản thành ${res.item.sku}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể nhân bản sản phẩm.');
    }
  };

  const handleBulkToggle = async (isPublished: boolean) => {
    if (selectedIds.length === 0) return;
    try {
      await adminFetch('/products/bulk-status', {
        method: 'POST',
        body: { ids: selectedIds, isPublished },
      });
      setProducts((prev) =>
        prev.map((p) => (selectedIds.includes(p.id) ? { ...p, isPublished } : p))
      );
      onToast(
        'success',
        `Đã ${isPublished ? 'hiển thị' : 'ẩn'} ${selectedIds.length} sản phẩm.`
      );
      setSelectedIds([]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Lỗi thao tác hàng loạt.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/products/${deleteTarget.id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      onToast('success', `Đã xóa sản phẩm ${deleteTarget.sku}.`);
      setDeleteTarget(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa sản phẩm.');
    }
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      `gpa-products-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'SKU',
        'Tên sản phẩm',
        'Thương hiệu',
        'Danh mục',
        'Nhóm con',
        'Giá nhập',
        'Giá bán',
        'Tồn kho',
        'Trạng thái',
        'Đã bán',
      ],
      filteredProducts.map((p) => [
        p.sku,
        p.name,
        p.brand,
        p.categoryId,
        p.subCategory,
        p.costPrice ?? '',
        p.price,
        p.stockQuantity,
        p.isPublished ? 'Hiển thị' : 'Đang ẩn',
        p.salesCount,
      ])
    );
    onToast('success', `Đã xuất ${filteredProducts.length} sản phẩm ra tệp CSV.`);
  };

  const handleDownloadTemplate = () => {
    downloadCsvFile(
      'gpa-import-template.csv',
      ['sku', 'name', 'brand', 'categoryId', 'subCategory', 'price', 'costPrice', 'stockQuantity'],
      [
        ['GPA-DEMO-001', 'Máy khoan pin 18V mẫu nhập', 'Makita', 'dung-cu-dung-pin', 'Khoan pin không chổi than', 2950000, 2100000, 15],
        ['GPA-DEMO-002', 'Máy mài góc 100mm mẫu nhập', 'Bosch', 'dung-cu-dung-dien', 'Máy mài góc', 1350000, '', 8],
      ]
    );
  };

  const handleCsvFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setImportReport(null);
    const text = await file.text();
    const matrix = parseCsvText(text);
    if (matrix.length < 2) {
      onToast('error', 'Tệp CSV cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu.');
      return;
    }

    const headers = matrix[0].map((h) => h.toLowerCase());
    const idxOf = (key: string) => headers.indexOf(key.toLowerCase());
    const skuIdx = idxOf('sku');
    const nameIdx = idxOf('name');
    const brandIdx = idxOf('brand');
    const catIdx = idxOf('categoryId');
    const subIdx = idxOf('subCategory');
    const priceIdx = idxOf('price');
    const costIdx = idxOf('costPrice');
    const stockIdx = idxOf('stockQuantity');

    const existingSkus = new Set(products.map((p) => p.sku.toUpperCase()));
    const seenInFile = new Set<string>();

    const parsed: ParsedImportRow[] = matrix.slice(1).map((cols) => {
      const sku = (cols[skuIdx] ?? '').trim().toUpperCase();
      const name = (cols[nameIdx] ?? '').trim();
      const price = Number(cols[priceIdx] ?? '');
      const costRaw = cols[costIdx] ?? '';
      const costPrice = costRaw === '' ? null : Number(costRaw);
      const stockQuantity = Number(cols[stockIdx] ?? 0);

      let rowErr: string | undefined;
      if (!sku || !name) rowErr = 'Thiếu SKU hoặc Tên sản phẩm';
      else if (Number.isNaN(price) || price < 0) rowErr = 'Giá bán không hợp lệ';
      else if (seenInFile.has(sku)) rowErr = 'Trùng SKU trong tệp';
      else if (existingSkus.has(sku) && !updateExistingBySku) {
        rowErr = 'SKU đã tồn tại (bật ghi đè nếu muốn cập nhật)';
      }

      if (sku) seenInFile.add(sku);
      return {
        sku,
        name,
        brand: (cols[brandIdx] ?? 'GPA Tools').trim(),
        categoryId: (cols[catIdx] ?? 'dung-cu-cam-tay').trim(),
        subCategory: (cols[subIdx] ?? 'Thiết bị nhập').trim(),
        price: Number.isNaN(price) ? 0 : price,
        costPrice: costPrice !== null && Number.isNaN(costPrice) ? null : costPrice,
        stockQuantity: Number.isNaN(stockQuantity) ? 0 : stockQuantity,
        valid: !rowErr,
        error: rowErr,
      };
    });

    setImportRows(parsed);
  };

  const handleConfirmImport = async () => {
    if (importRows.length === 0) return;
    setImporting(true);
    try {
      const res = await adminFetch<{
        createdCount: number;
        updatedCount: number;
        failedCount: number;
        errors: { rowIndex: number; sku: string; reason: string }[];
      }>('/products/import', {
        method: 'POST',
        body: {
          rows: importRows,
          updateExistingBySku,
          confirmedOverwrite,
        },
      });
      setImportReport(res);
      await loadData();
      onToast(
        'success',
        `Import hoàn tất: +${res.createdCount} mới, ${res.updatedCount} cập nhật, ${res.failedCount} lỗi.`
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Lỗi khi import dữ liệu.');
    } finally {
      setImporting(false);
    }
  };

  const columns: DataTableColumn<AdminProduct>[] = [
    {
      key: 'image',
      header: 'Hình ảnh',
      render: (p) => <AdminThumbnail src={p.imageUrl} alt={p.name} size="md" />,
    },
    {
      key: 'product',
      header: 'Sản phẩm & SKU',
      render: (p) => (
        <div className="max-w-[280px]">
          <div className="truncate font-semibold text-[#0A0A0A]">{p.name}</div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#71717A]">
            <span className="font-medium text-[#0A0A0A]">{p.sku}</span>
            <span>·</span>
            <span>{p.brand}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Danh mục',
      render: (p) => (
        <div className="text-xs">
          <div className="font-medium text-[#0A0A0A]">{p.subCategory}</div>
          <div className="text-[#71717A]">{p.categoryId}</div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Giá nhập / Giá bán',
      align: 'right',
      render: (p) => (
        <div className="text-xs tabular-nums">
          <div className="font-semibold text-[#DC2626]">{formatCurrencyVND(p.price)}</div>
          <div className="text-[#71717A]">
            Vốn: {p.costPrice !== null ? formatCurrencyVND(p.costPrice) : 'Chưa nhập'}
          </div>
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'Tồn kho',
      align: 'center',
      render: (p) => (
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${
            p.stockQuantity <= 0
              ? 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
              : p.stockQuantity <= p.minStockThreshold
                ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
          }`}
        >
          {p.stockQuantity}
        </span>
      ),
    },
    {
      key: 'sales',
      header: 'Lượt bán',
      align: 'right',
      render: (p) => (
        <div className="text-xs tabular-nums">
          <div className="font-semibold text-[#0A0A0A]">{p.salesCount}</div>
          <div className="text-[#71717A]">{formatDateVN(p.createdAt)}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Hiển thị',
      align: 'center',
      render: (p) => (
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
            p.isPublished
              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
              : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]'
          }`}
        >
          {p.isPublished ? 'Đang bán' : 'Đang ẩn'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center justify-end gap-1">
          {can('products', 'edit') && (
            <button
              type="button"
              onClick={() => handleTogglePublished(p)}
              title={p.isPublished ? 'Ẩn sản phẩm' : 'Hiển thị sản phẩm'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#52525B] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer"
            >
              {p.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          )}
          {can('products', 'create') && (
            <button
              type="button"
              onClick={() => handleDuplicate(p)}
              title="Nhân bản sản phẩm"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#52525B] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          {can('products', 'edit') && (
            <button
              type="button"
              onClick={() => setEditingProduct(p)}
              title="Chỉnh sửa sản phẩm"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#0A0A0A] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          )}
          {can('products', 'delete') && (
            <button
              type="button"
              onClick={() => setDeleteTarget(p)}
              title="Xóa sản phẩm"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Quản lý sản phẩm</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Tổng cộng <strong className="text-[#0A0A0A]">{products.length}</strong> sản phẩm (bao gồm danh mục thực tế GPA Tools).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {can('products', 'export') && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Xuất CSV / Excel</span>
            </button>
          )}
          {can('products', 'create') && (
            <button
              type="button"
              onClick={() => {
                setImportRows([]);
                setImportReport(null);
                setImportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Nhập hàng loạt</span>
            </button>
          )}
          {can('products', 'create') && (
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm sản phẩm</span>
            </button>
          )}
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E4E4E7] bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên, SKU, mã vạch..."
            className="h-9 w-full rounded-lg border border-[#D4D4D8] pr-3 pl-9 text-xs focus:border-[#DC2626] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5 text-xs"
        >
          <option value="all">Tất cả danh mục</option>
          {level1Categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5 text-xs"
        >
          <option value="all">Tất cả thương hiệu</option>
          {brandsList.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5 text-xs"
        >
          <option value="all">Mọi tồn kho</option>
          <option value="in_stock">Còn hàng đủ</option>
          <option value="low_stock">Sắp hết hàng</option>
          <option value="out_of_stock">Hết hàng</option>
        </select>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="h-9 flex-1 rounded-lg border border-[#D4D4D8] px-2 text-xs"
          >
            <option value="all">Tất cả TT</option>
            <option value="published">Đang bán</option>
            <option value="hidden">Đang ẩn</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-9 flex-1 rounded-lg border border-[#D4D4D8] px-2 text-xs"
          >
            <option value="created_desc">Mới nhất</option>
            <option value="name_asc">Tên A-Z</option>
            <option value="price_asc">Giá tăng</option>
            <option value="price_desc">Giá giảm</option>
            <option value="sales_desc">Bán chạy</option>
          </select>
        </div>
      </div>

      {/* Thanh thao tác hàng loạt */}
      {selectedIds.length > 0 && can('products', 'edit') && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs">
          <span className="font-semibold text-[#B91C1C]">
            Đang chọn {selectedIds.length} sản phẩm
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkToggle(true)}
              className="rounded-lg bg-[#15803D] px-3 py-1.5 font-medium text-white hover:opacity-90 cursor-pointer"
            >
              Hiển thị hàng loạt
            </button>
            <button
              type="button"
              onClick={() => handleBulkToggle(false)}
              className="rounded-lg bg-[#0A0A0A] px-3 py-1.5 font-medium text-white hover:bg-[#27272A] cursor-pointer"
            >
              Ẩn hàng loạt
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 font-medium text-[#0A0A0A] cursor-pointer"
            >
              Bỏ chọn
            </button>
          </div>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {loading && products.length === 0 ? (
        <LoadingState />
      ) : (
        <DataTable
          rows={pagedProducts}
          columns={columns}
          page={page}
          pageSize={pageSize}
          totalItems={filteredProducts.length}
          onPageChange={setPage}
          selectedIds={selectedIds}
          onToggleSelect={(id) =>
            setSelectedIds((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
            )
          }
          onToggleSelectAll={() => {
            const pageIds = pagedProducts.map((p) => p.id);
            const allSelected = pageIds.every((id) => selectedIds.includes(id));
            setSelectedIds((prev) =>
              allSelected
                ? prev.filter((id) => !pageIds.includes(id))
                : Array.from(new Set([...prev, ...pageIds]))
            );
          }}
        />
      )}

      {/* Modal Thêm / Sửa sản phẩm (kèm Biến thể) */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E4E4E7] px-6 py-4">
              <h2 className="text-base font-bold text-[#0A0A0A]">
                {editingProduct.id ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg p-1.5 text-[#71717A] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Tên sản phẩm *</span>
                  <input
                    required
                    value={editingProduct.name ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3 text-sm"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Mã SKU *</span>
                  <input
                    required
                    value={editingProduct.sku ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, sku: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Mã vạch (Barcode)</span>
                  <input
                    value={editingProduct.barcode ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, barcode: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Danh mục</span>
                  <select
                    value={editingProduct.categoryId ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, categoryId: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-2.5"
                  >
                    {level1Categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Thương hiệu</span>
                  <input
                    value={editingProduct.brand ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brand: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Giá nhập (Vốn - VNĐ)</span>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.costPrice ?? ''}
                    placeholder="Để trống nếu chưa có giá vốn"
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        costPrice: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Giá bán (VNĐ) *</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingProduct.price ?? 0}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Giá gốc trước giảm</span>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.originalPrice ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPrice: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Tồn kho hiện tại</span>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.stockQuantity ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockQuantity: Number(e.target.value),
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Xuất xứ & Bảo hành (tháng)</span>
                  <div className="flex gap-2">
                    <input
                      value={editingProduct.origin ?? ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, origin: e.target.value })
                      }
                      placeholder="Xuất xứ"
                      className="h-9 flex-1 rounded-lg border border-[#D4D4D8] px-3"
                    />
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.warrantyMonths ?? 12}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          warrantyMonths: Number(e.target.value),
                        })
                      }
                      className="h-9 w-20 rounded-lg border border-[#D4D4D8] px-2"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Trọng lượng (kg) & Kích thước</span>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={editingProduct.weightKg ?? 1.5}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          weightKg: Number(e.target.value),
                        })
                      }
                      className="h-9 w-24 rounded-lg border border-[#D4D4D8] px-2"
                    />
                    <input
                      value={editingProduct.dimensionsCm ?? ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, dimensionsCm: e.target.value })
                      }
                      placeholder="30 x 20 x 10 cm"
                      className="h-9 flex-1 rounded-lg border border-[#D4D4D8] px-3"
                    />
                  </div>
                </label>

                <div className="sm:col-span-2 space-y-4">
                  <ImageInputField
                    label="Ảnh đại diện sản phẩm"
                    value={editingProduct.imageUrl ?? ''}
                    onChange={(url) =>
                      setEditingProduct({ ...editingProduct, imageUrl: url })
                    }
                    onErrorToast={(msg) => onToast('error', msg)}
                  />
                  <GalleryImagesField
                    values={editingProduct.galleryImages ?? []}
                    onChange={(galleryImages) =>
                      setEditingProduct({ ...editingProduct, galleryImages })
                    }
                    onErrorToast={(msg) => onToast('error', msg)}
                  />
                </div>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Mô tả ngắn</span>
                  <input
                    value={editingProduct.shortSummary ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, shortSummary: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block font-medium text-[#0A0A0A]">Mô tả chi tiết</span>
                  <textarea
                    rows={3}
                    value={editingProduct.description ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, description: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#D4D4D8] p-3"
                  />
                </label>
              </div>

              {/* Biến thể */}
              <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0A0A0A]">
                    Biến thể (Model / Màu sắc / Công suất / Phiên bản)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next: AdminProductVariant = {
                        id: `var-${Date.now()}`,
                        label: 'Phiên bản mới',
                        sku: `${editingProduct.sku || 'SKU'}-V${(editingProduct.variants?.length ?? 0) + 1}`,
                        costPrice: editingProduct.costPrice ?? null,
                        price: editingProduct.price ?? 0,
                        stockQuantity: 5,
                        inStock: true,
                      };
                      setEditingProduct({
                        ...editingProduct,
                        variants: [...(editingProduct.variants ?? []), next],
                      });
                    }}
                    className="rounded-md bg-[#0A0A0A] px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                  >
                    + Thêm biến thể
                  </button>
                </div>
                {(editingProduct.variants ?? []).map((v, idx) => (
                  <div
                    key={v.id}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-[#E4E4E7] bg-white p-2.5 sm:grid-cols-5"
                  >
                    <input
                      value={v.label}
                      placeholder="Tên phiên bản"
                      onChange={(e) => {
                        const list = [...(editingProduct.variants ?? [])];
                        list[idx] = { ...v, label: e.target.value };
                        setEditingProduct({ ...editingProduct, variants: list });
                      }}
                      className="h-8 rounded border border-[#D4D4D8] px-2 sm:col-span-2"
                    />
                    <input
                      value={v.sku}
                      placeholder="SKU biến thể"
                      onChange={(e) => {
                        const list = [...(editingProduct.variants ?? [])];
                        list[idx] = { ...v, sku: e.target.value };
                        setEditingProduct({ ...editingProduct, variants: list });
                      }}
                      className="h-8 rounded border border-[#D4D4D8] px-2"
                    />
                    <input
                      type="number"
                      value={v.price}
                      placeholder="Giá bán"
                      onChange={(e) => {
                        const list = [...(editingProduct.variants ?? [])];
                        list[idx] = { ...v, price: Number(e.target.value) };
                        setEditingProduct({ ...editingProduct, variants: list });
                      }}
                      className="h-8 rounded border border-[#D4D4D8] px-2"
                    />
                    <div className="flex items-center gap-1">
                      <input
                        value={v.colorName ?? ''}
                        placeholder="Màu / Công suất"
                        onChange={(e) => {
                          const list = [...(editingProduct.variants ?? [])];
                          list[idx] = { ...v, colorName: e.target.value };
                          setEditingProduct({ ...editingProduct, variants: list });
                        }}
                        className="h-8 w-full rounded border border-[#D4D4D8] px-2"
                      />
                      {(editingProduct.variants?.length ?? 0) > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const list = (editingProduct.variants ?? []).filter((_, i) => i !== idx);
                            setEditingProduct({ ...editingProduct, variants: list });
                          }}
                          className="p-1 text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E4E4E7] bg-[#FAFAFA] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg border border-[#D4D4D8] bg-white px-4 py-2 text-xs font-medium text-[#0A0A0A] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#DC2626] px-5 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Đang lưu...' : 'Lưu sản phẩm'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Import CSV hàng loạt */}
      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setImportOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E4E4E7] px-6 py-4">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-[#DC2626]" />
                <h2 className="text-base font-bold text-[#0A0A0A]">
                  Nhập sản phẩm hàng loạt (CSV / Excel)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg p-1.5 text-[#71717A] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                <div>
                  <div className="font-semibold text-[#0A0A0A]">Bước 1: Tải file mẫu CSV chuẩn</div>
                  <p className="mt-0.5 text-[#52525B]">
                    File UTF-8 BOM mở trực tiếp được trên Excel, gồm các cột: sku, name, brand, categoryId, subCategory, price, costPrice, stockQuantity.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 font-medium text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Tải file mẫu</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="block font-semibold text-[#0A0A0A]">
                  Bước 2: Chọn tệp CSV để xem trước & kiểm tra SKU trùng
                </label>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => handleCsvFileSelected(e.target.files?.[0])}
                  className="block w-full rounded-lg border border-[#D4D4D8] bg-white p-2 text-xs"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-[#E4E4E7] p-3.5">
                <label className="flex items-center gap-2 font-medium text-[#0A0A0A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={updateExistingBySku}
                    onChange={(e) => {
                      setUpdateExistingBySku(e.target.checked);
                      if (!e.target.checked) setConfirmedOverwrite(false);
                    }}
                    className="h-4 w-4 accent-[#DC2626]"
                  />
                  <span>Cho phép cập nhật sản phẩm hiện có nếu trùng mã SKU</span>
                </label>
                {updateExistingBySku && (
                  <label className="flex items-center gap-2 pl-6 font-medium text-[#B91C1C] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmedOverwrite}
                      onChange={(e) => setConfirmedOverwrite(e.target.checked)}
                      className="h-4 w-4 accent-[#DC2626]"
                    />
                    <span>Tôi xác nhận ghi đè tên, giá và tồn kho cho các SKU trùng khớp</span>
                  </label>
                )}
              </div>

              {importRows.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-[#E4E4E7]">
                  <table className="min-w-full divide-y divide-[#E4E4E7] text-left text-xs">
                    <thead className="bg-[#FAFAFA] font-semibold text-[#52525B]">
                      <tr>
                        <th className="px-3 py-2">SKU</th>
                        <th className="px-3 py-2">Tên sản phẩm</th>
                        <th className="px-3 py-2 text-right">Giá bán</th>
                        <th className="px-3 py-2 text-right">Tồn</th>
                        <th className="px-3 py-2">Kiểm tra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F4F5]">
                      {importRows.slice(0, 30).map((r, i) => (
                        <tr key={i} className={r.valid ? '' : 'bg-[#FEF2F2]/60'}>
                          <td className="px-3 py-2 font-medium">{r.sku || '—'}</td>
                          <td className="px-3 py-2">{r.name || '—'}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatCurrencyVND(r.price)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{r.stockQuantity}</td>
                          <td className="px-3 py-2">
                            {r.valid ? (
                              <span className="font-medium text-[#15803D]">Hợp lệ</span>
                            ) : (
                              <span className="font-medium text-[#DC2626]">{r.error}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {importReport && (
                <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2">
                  <div className="font-semibold text-[#0A0A0A]">
                    Kết quả nhập: Tạo mới {importReport.createdCount} · Cập nhật{' '}
                    {importReport.updatedCount} · Thất bại {importReport.failedCount}
                  </div>
                  {importReport.errors.length > 0 && (
                    <ul className="list-disc pl-5 text-[#DC2626] space-y-0.5">
                      {importReport.errors.map((err, i) => (
                        <li key={i}>
                          Dòng {err.rowIndex} ({err.sku}): {err.reason}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E4E4E7] bg-[#FAFAFA] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg border border-[#D4D4D8] bg-white px-4 py-2 text-xs font-medium cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={
                  importing ||
                  importRows.length === 0 ||
                  (updateExistingBySku && !confirmedOverwrite)
                }
                onClick={handleConfirmImport}
                className="rounded-lg bg-[#DC2626] px-5 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] disabled:opacity-50 cursor-pointer"
              >
                {importing ? 'Đang nhập...' : `Thực hiện nhập (${importRows.length} dòng)`}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa sản phẩm"
        description={`Bạn sắp xóa vĩnh viễn sản phẩm "${deleteTarget?.name}" (${deleteTarget?.sku}). Thao tác này sẽ được ghi vào nhật ký hoạt động.`}
        confirmLabel="Xóa sản phẩm"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
