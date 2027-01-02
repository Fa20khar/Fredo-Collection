import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ShoppingBag,
  Users,
  Settings,
  BarChart3,
  Plus,
  Pencil,
  Trash2,
  X,
  RotateCcw,
  Printer,
  ArrowLeft,
  Save,
  Search,
  Megaphone,
  FileDown,
  FileSpreadsheet,
  Eye,
  MessageCircle,
  Info,
} from 'lucide-react';
import {
  useStore,
  Order,
  OrderStatus,
  PaymentStatus,
} from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { Product } from '../data/products';
import { formatPKR } from '../utils/currency';
import { COURIER_PARTNERS, PAKISTAN_MAJOR_CITIES } from '../utils/pakistan';
import { downloadOrderPdfInvoice } from '../utils/pdfInvoice';
import { exportOrdersToExcel, exportSingleOrderToExcel } from '../utils/excelExport';
import { exportOrdersToCsv } from '../utils/csvExport';
import { generateWhatsAppOrderUrl, openWhatsAppSafely } from '../utils/whatsapp';
import { BrandLogo } from '../components/BrandLogo';
import { TickerManager } from '../components/admin/TickerManager';
import { OrderDetailsModal } from '../components/admin/OrderDetailsModal';
import {
  AnimatedTabPill,
  AnimatedButton,
  ButtonStatus,
  HoldToConfirm,
  ToggleSquashSwitch,
} from '../components/motion/MotionPrimitives';

type AdminTab = 'products' | 'orders' | 'customers' | 'ticker' | 'settings' | 'reports';

const AVAILABLE_LOCAL_IMAGES = [
  '/images/ladies_bin_saeed.jpg',
  '/images/ladies_mother_care.jpg',
  '/images/ladies_essa_unstitched.jpg',
  '/images/ladies_unstitched_textiles.jpg',
  '/images/ladies_embroidered.jpg',
  '/images/ladies_lawn.jpg',
  '/images/ladies_velvet.jpg',
  '/images/gents_asli_sona.jpg',
  '/images/gents_wool_shadar.jpg',
  '/images/gents_wool_shadar_folded.jpg',
  '/images/gents_waistcoat.jpg',
  '/images/gents_kurta.jpg',
  '/images/gents_cotton.jpg',
  '/images/gents_shawl.jpg',
];

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'prepared',
  'whatsapp_opened',
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const ORDER_STATUS_LABELS: Record<string, string> = {
  prepared: 'Prepared',
  whatsapp_opened: 'WhatsApp Opened',
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery',
  bank_transfer: 'Bank Transfer',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
};

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  'unpaid',
  'awaiting_verification',
  'paid',
  'refunded',
];

interface ProductFormState {
  id?: string;
  name: string;
  sku: string;
  description: string;
  gender: 'ladies' | 'gents';
  category: string;
  categoryName: string;
  price: string;
  originalPrice: string;
  stockQuantity: string;
  fabric: string;
  pieces: string;
  collection: string;
  sizesText: string;
  colorsText: string;
  imagesText: string;
  isNew: boolean;
  onSale: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
}

const emptyProductForm: ProductFormState = {
  name: '',
  sku: '',
  description: '',
  gender: 'ladies',
  category: 'unstitched-suits',
  categoryName: 'Unstitched Suits',
  price: '',
  originalPrice: '',
  stockQuantity: '20',
  fabric: '',
  pieces: '',
  collection: 'new-season-arrivals',
  sizesText: 'Unstitched, Small, Medium, Large',
  colorsText: 'Emerald Green, Off White',
  imagesText: '/images/ladies_bin_saeed.jpg',
  isNew: true,
  onSale: false,
  isFeatured: false,
  isBestSeller: false,
};

export const Admin: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    resetCatalog,
    orders,
    updateOrder,
    clearOrders,
    customers,
    config,
    updateConfig,
  } = useStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderDateFrom, setOrderDateFrom] = useState('');
  const [orderDateTo, setOrderDateTo] = useState('');
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null);
  const [pdfBusyOrderId, setPdfBusyOrderId] = useState<string | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(emptyProductForm);
  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [saveStatus, setSaveStatus] = useState<ButtonStatus>('idle');

  // Local settings draft
  const [settingsDraft, setSettingsDraft] = useState(config);
  const [newCityName, setNewCityName] = useState('');
  const [newCityFee, setNewCityFee] = useState('');

  useEffect(() => {
    document.title = `Store Console | ${config.brandName}`;
    window.scrollTo(0, 0);
  }, [config.brandName]);

  useEffect(() => {
    setSettingsDraft(config);
  }, [config]);

  useEffect(() => {
    if (!showProductForm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowProductForm(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showProductForm]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.gender.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const startMs = orderDateFrom ? new Date(`${orderDateFrom}T00:00:00`).getTime() : null;
    const endMs = orderDateTo ? new Date(`${orderDateTo}T23:59:59.999`).getTime() : null;
    return orders.filter((o) => {
      const matchesStatus =
        orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
      const orderTime = new Date(o.createdAt).getTime();
      const validTime = !Number.isNaN(orderTime);
      const matchesFrom = startMs === null || (validTime && orderTime >= startMs);
      const matchesTo = endMs === null || (validTime && orderTime <= endMs);
      const matchesQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q);
      return matchesStatus && matchesFrom && matchesTo && matchesQuery;
    });
  }, [orders, orderSearch, orderStatusFilter, orderDateFrom, orderDateTo]);

  const orderKpis = useMemo(() => {
    const totalOrders = orders.length;
    const pendingOrders = orders.filter(
      (o) =>
        o.orderStatus === 'prepared' ||
        o.orderStatus === 'whatsapp_opened' ||
        o.orderStatus === 'pending'
    ).length;
    const confirmedOrders = orders.filter((o) => o.orderStatus === 'confirmed').length;
    const deliveredOrders = orders.filter((o) => o.orderStatus === 'delivered').length;
    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    return { totalOrders, pendingOrders, confirmedOrders, deliveredOrders, totalRevenue };
  }, [orders]);

  const viewingOrder = useMemo(
    () => (viewingOrderId ? orders.find((o) => o.id === viewingOrderId) || null : null),
    [orders, viewingOrderId]
  );

  const handleAdminDownloadPdf = async (order: Order) => {
    if (pdfBusyOrderId) return;
    setPdfBusyOrderId(order.id);
    try {
      const filename = await downloadOrderPdfInvoice(order, config);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('Could not generate PDF invoice.', 'error');
    } finally {
      setPdfBusyOrderId(null);
    }
  };

  const handleAdminExportFilteredExcel = () => {
    const { count, filename } = exportOrdersToExcel(filteredOrders, {
      brandName: config.brandName,
      startDate: orderDateFrom || undefined,
      endDate: orderDateTo || undefined,
      status: orderStatusFilter,
    });
    if (count === 0) {
      showToast('No orders match the current filters to export.', 'info');
      return;
    }
    showToast(`Exported ${count} order(s) to ${filename}`);
  };

  const handleAdminExportFilteredCsv = () => {
    const { count, filename } = exportOrdersToCsv(filteredOrders, config.brandName);
    if (count === 0) {
      showToast('No orders match the current filters to export.', 'info');
      return;
    }
    showToast(`Exported ${count} order(s) to ${filename}`);
  };

  const handleAdminOpenWhatsApp = (order: Order) => {
    const url = generateWhatsAppOrderUrl(
      {
        brandName: config.brandName,
        orderNumber: order.orderNumber,
        orderDate: order.createdAt,
        orderStatus: order.orderStatus,
        customerName: order.customer.fullName,
        customerPhone: order.customer.phone,
        province: order.customer.province,
        city: order.customer.city,
        area: order.customer.area,
        address: order.customer.streetAddress,
        houseNo: order.customer.houseNo,
        postalCode: order.customer.postalCode,
        paymentMethodLabel: PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod,
        paymentReference: order.paymentReference,
        promoCode: order.promoCode,
        discount: order.discount,
        notes: order.customer.deliveryInstructions || order.notes,
        includePdfReminder: true,
        items: order.items.map((i) => ({
          productId: i.sku || i.productId,
          name: i.name,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
      },
      config.whatsappNumber
    );
    const { opened } = openWhatsAppSafely(url);
    if (!opened) {
      showToast('Popup blocked — allow popups to open WhatsApp.', 'error');
    } else {
      if (order.orderStatus === 'prepared') {
        updateOrder(order.id, { orderStatus: 'whatsapp_opened' });
      }
      showToast(`WhatsApp opened for ${order.orderNumber}.`, 'info');
    }
  };

  const openAddProduct = () => {
    setProductForm({
      ...emptyProductForm,
      sku: `VLM-${String(products.length + 1).padStart(3, '0')}`,
    });
    setShowProductForm(true);
  };

  const openEditProduct = (p: Product) => {
    setProductForm({
      id: p.id,
      name: p.name,
      sku: p.sku || '',
      description: p.description,
      gender: p.gender,
      category: p.category,
      categoryName: p.categoryName,
      price: String(p.price),
      originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      stockQuantity: String(typeof p.stockQuantity === 'number' ? p.stockQuantity : 25),
      fabric: p.fabric,
      pieces: p.pieces,
      collection: p.collection,
      sizesText: p.availableSizes.join(', '),
      colorsText: p.availableColors.join(', '),
      imagesText: p.images.join('\n'),
      isNew: p.isNew,
      onSale: p.onSale,
      isFeatured: p.isFeatured,
      isBestSeller: Boolean(p.isBestSeller),
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Math.max(0, Number(productForm.price) || 0);
    const originalPrice = productForm.originalPrice
      ? Math.max(0, Number(productForm.originalPrice) || 0)
      : undefined;
    const stockQuantity = Math.max(0, parseInt(productForm.stockQuantity, 10) || 0);
    const images = productForm.imagesText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const availableSizes = productForm.sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const availableColors = productForm.colorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: productForm.name.trim(),
      sku: productForm.sku.trim() || undefined,
      description: productForm.description.trim(),
      gender: productForm.gender,
      category: productForm.category.trim() || 'general',
      categoryName: productForm.categoryName.trim() || 'Collection',
      price,
      originalPrice: originalPrice && originalPrice > 0 ? originalPrice : undefined,
      stockQuantity,
      inStock: stockQuantity > 0,
      fabric: productForm.fabric.trim() || 'Premium Fabric',
      pieces: productForm.pieces.trim() || '1-Piece',
      collection: productForm.collection.trim() || 'new-season-arrivals',
      availableSizes: availableSizes.length > 0 ? availableSizes : ['Standard'],
      availableColors: availableColors.length > 0 ? availableColors : ['As Pictured'],
      images: images.length > 0 ? images : ['/images/ladies_bin_saeed.jpg'],
      careInstructions: ['Follow garment care label instructions'],
      isNew: productForm.isNew,
      onSale: productForm.onSale,
      isFeatured: productForm.isFeatured,
      isBestSeller: productForm.isBestSeller,
    };

    if (!payload.name || payload.price <= 0) {
      showToast('Enter a valid product name and price.', 'error');
      return;
    }

    if (productForm.id) {
      updateProduct(productForm.id, payload);
      showToast(`Updated "${payload.name}".`);
    } else {
      addProduct(payload);
      showToast(`Added "${payload.name}" to catalog.`);
    }
    setShowProductForm(false);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus('loading');
    updateConfig(settingsDraft);
    setSaveStatus('success');
    setSettingsSavedMsg('Settings saved locally.');
    showToast('Store settings saved locally.');
    setTimeout(() => {
      setSettingsSavedMsg('');
      setSaveStatus('idle');
    }, 2200);
  };

  const handleAddCityRate = () => {
    const city = newCityName.trim();
    const fee = Math.max(0, Number(newCityFee) || 0);
    if (!city) return;
    setSettingsDraft((prev) => ({
      ...prev,
      cityShippingRates: [
        ...prev.cityShippingRates.filter(
          (r) => r.city.toLowerCase() !== city.toLowerCase()
        ),
        { city, fee },
      ],
    }));
    setNewCityName('');
    setNewCityFee('');
  };

  const handleRemoveCityRate = (city: string) => {
    setSettingsDraft((prev) => ({
      ...prev,
      cityShippingRates: prev.cityShippingRates.filter((r) => r.city !== city),
    }));
  };

  // Real reports computed solely from recorded orders
  const reportStats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.orderStatus !== 'cancelled');
    const totalSales = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = orders.length;
    const avgOrder = activeOrders.length > 0 ? Math.round(totalSales / activeOrders.length) : 0;

    const productMap = new Map<string, { productId: string; name: string; qty: number; revenue: number }>();
    const monthlyMap = new Map<string, number>();

    for (const o of activeOrders) {
      const parsedDate = new Date(o.createdAt);
      const monthKey = Number.isNaN(parsedDate.getTime())
        ? 'Unknown Date'
        : parsedDate.toLocaleDateString('en-PK', {
            month: 'short',
            year: 'numeric',
          });
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + o.total);

      for (const item of o.items) {
        const cur = productMap.get(item.productId) || {
          productId: item.productId,
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.unitPrice * item.quantity;
        productMap.set(item.productId, cur);
      }
    }

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const monthlySales = Array.from(monthlyMap.entries()).map(([month, total]) => ({
      month,
      total,
    }));

    return { totalSales, totalOrders, avgOrder, topProducts, monthlySales };
  }, [orders]);

  const maxMonthlySale = Math.max(
    1,
    ...reportStats.monthlySales.map((m) => m.total)
  );

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'ticker', label: 'News Ticker', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8F7F2] pb-20">
      {/* Admin Header */}
      <div className="bg-[#022C22] text-white border-b border-[#D4AF37]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <BrandLogo variant="dark" />
            <span className="h-5 w-px bg-white/20 hidden sm:inline-block" />
            <span className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] font-medium">
              Store Management Console
            </span>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-white/80 hover:text-[#D4AF37] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Storefront
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Local Persistence Disclosure */}
        <div className="bg-white border border-[#E6E3DA] px-4 py-3 text-xs text-[#777777] mb-6">
          Note: Changes made in this console persist in this browser&apos;s local storage
          until connected to a backend database. JazzCash, Easypaisa, and live courier
          APIs remain inactive until merchant credentials are configured.
        </div>

        {/* Navigation Tabs */}
        <AnimatedTabPill
          layoutId="admin-console-tabs"
          ariaLabel="Store console sections"
          variant="underline"
          activeTab={activeTab}
          onChange={(t) => setActiveTab(t)}
          className="mb-8"
          tabs={tabs.map((tab) => ({
            id: tab.id,
            label: tab.label,
            icon: tab.icon,
            badge:
              tab.id === 'orders' && orders.length > 0 ? (
                <span className="ml-1 text-[10px] font-semibold text-[#064E3B] tabular-nums">
                  ({orders.length})
                </span>
              ) : undefined,
          }))}
        />

        {/* TAB: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search SKU, name, or category..."
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#E6E3DA] text-sm text-[#0B0B0B] focus:outline-none focus:border-[#064E3B]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <HoldToConfirm
                  onConfirm={() => {
                    resetCatalog();
                    showToast('Catalog reset to defaults.', 'info');
                  }}
                  label="Reset Default Catalog"
                  holdingLabel="Keep holding..."
                  confirmedLabel="Catalog Reset"
                  helperText="Press & hold to restore default catalog"
                  variant="subtle"
                />
                <button
                  type="button"
                  onClick={openAddProduct}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#064E3B] text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#022C22] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E6E3DA] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6E3DA] bg-[#F8F7F2] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">SKU</th>
                    <th className="py-3.5 px-4">Gender / Category</th>
                    <th className="py-3.5 px-4 text-right">Price (PKR)</th>
                    <th className="py-3.5 px-4 text-center">Stock</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E3DA] text-sm">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8F7F2]/60">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-14 object-cover bg-[#F8F7F2] shrink-0"
                          />
                          <div>
                            <div className="font-medium text-[#0B0B0B] line-clamp-1 max-w-xs">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-[#777777] mt-0.5">
                              {[
                                p.isNew ? 'New' : null,
                                p.isBestSeller ? 'Best Seller' : null,
                                p.onSale ? 'Sale' : null,
                              ]
                                .filter(Boolean)
                                .join(' · ') || 'Standard'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#777777] tabular-nums">
                        {p.sku || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#777777] capitalize">
                        {p.gender === 'gents' ? 'Men' : 'Women'} · {p.categoryName}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums">
                        <div className="font-medium text-[#0B0B0B]">
                          {formatPKR(p.price)}
                        </div>
                        {p.originalPrice && p.originalPrice > p.price && (
                          <div className="text-xs text-[#777777] line-through">
                            {formatPKR(p.originalPrice)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center tabular-nums">
                        <span
                          className={`text-xs font-medium ${
                            (p.stockQuantity ?? 0) === 0
                              ? 'text-[#9B1C1C]'
                              : (p.stockQuantity ?? 0) <= 5
                                ? 'text-[#C5A45A]'
                                : 'text-[#064E3B]'
                          }`}
                        >
                          {p.stockQuantity ?? 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            aria-label={`Edit ${p.name}`}
                            className="p-2 text-[#777777] hover:text-[#064E3B] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteProduct(p.id);
                              showToast(`Deleted "${p.name}".`, 'info');
                            }}
                            aria-label={`Delete ${p.name}`}
                            className="p-2 text-[#777777] hover:text-[#9B1C1C] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-sm text-[#777777]"
                      >
                        No products match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            {/* LocalStorage Transparency Notice */}
            <div className="flex items-start gap-2.5 p-3.5 bg-white border border-[#E6E3DA] text-xs text-[#6B7280]">
              <Info className="w-4 h-4 text-[#C5A45A] shrink-0 mt-0.5" />
              <span>
                Orders are stored in this browser&apos;s <strong className="text-[#0B0B0B]">localStorage</strong> on this device only and do not automatically sync across different devices or browsers. Export to Excel regularly for backup.
              </span>
            </div>

            {/* Dashboard Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-[#E6E3DA] p-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                  Total Orders
                </p>
                <p className="font-serif text-2xl text-[#0B0B0B] mt-1 tabular-nums">
                  {orderKpis.totalOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E6E3DA] p-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#92400E]">
                  Pending / Prepared
                </p>
                <p className="font-serif text-2xl text-[#92400E] mt-1 tabular-nums">
                  {orderKpis.pendingOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E6E3DA] p-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#1E40AF]">
                  Confirmed Orders
                </p>
                <p className="font-serif text-2xl text-[#1E40AF] mt-1 tabular-nums">
                  {orderKpis.confirmedOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E6E3DA] p-4">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#166534]">
                  Delivered Orders
                </p>
                <p className="font-serif text-2xl text-[#166534] mt-1 tabular-nums">
                  {orderKpis.deliveredOrders}
                </p>
              </div>
              <div className="bg-[#022C22] border border-[#D4AF37]/40 p-4 col-span-2 md:col-span-1">
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#D4AF37]">
                  Total Revenue
                </p>
                <p className="font-serif text-xl text-white mt-1 tabular-nums">
                  {formatPKR(orderKpis.totalRevenue)}
                </p>
              </div>
            </div>

            {/* Search, Filters & Excel Export */}
            <div className="bg-white border border-[#E6E3DA] p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777] mb-1">
                    Search Orders
                  </span>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Order ID, name, phone, city..."
                      className="w-full pl-8 pr-3 py-2 bg-[#F8F7F2] border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777] mb-1">
                    Status
                  </span>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F7F2] border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
                  >
                    <option value="all">All Statuses</option>
                    {ORDER_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {ORDER_STATUS_LABELS[s] || s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777] mb-1">
                    From Date
                  </span>
                  <input
                    type="date"
                    value={orderDateFrom}
                    onChange={(e) => setOrderDateFrom(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F7F2] border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777777] mb-1">
                    To Date
                  </span>
                  <input
                    type="date"
                    value={orderDateTo}
                    onChange={(e) => setOrderDateTo(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F7F2] border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {(orderSearch || orderStatusFilter !== 'all' || orderDateFrom || orderDateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSearch('');
                      setOrderStatusFilter('all');
                      setOrderDateFrom('');
                      setOrderDateTo('');
                    }}
                    className="px-3 py-2 border border-[#E6E3DA] text-xs text-[#6B7280] hover:text-[#0B0B0B] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAdminExportFilteredCsv}
                  disabled={filteredOrders.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#064E3B] hover:bg-[#F8F7F2] disabled:opacity-45 text-[#064E3B] text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Export CSV ({filteredOrders.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleAdminExportFilteredExcel}
                  disabled={filteredOrders.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#064E3B] hover:bg-[#022C22] disabled:opacity-45 text-white text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Export Excel ({filteredOrders.length})</span>
                </button>
                {orders.length > 0 && (
                  <HoldToConfirm
                    onConfirm={() => {
                      clearOrders();
                      try {
                        localStorage.removeItem('favrixa_active_prepared_order_v1');
                      } catch {
                        // ignore
                      }
                      showToast('Local order history cleared.', 'info');
                    }}
                    label="Hold to Clear Orders"
                    holdingLabel="Keep holding..."
                    confirmedLabel="Cleared"
                    helperText="Press & hold to clear all local orders"
                    variant="subtle"
                  />
                )}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white border border-[#E6E3DA] p-12 text-center">
                <ShoppingBag className="w-9 h-9 text-[#777777] mx-auto mb-3 stroke-[1.4]" />
                <p className="font-serif text-xl text-[#0B0B0B] mb-1">
                  {orders.length === 0 ? 'No Orders Recorded Yet' : 'No Matching Orders'}
                </p>
                <p className="text-sm text-[#777777]">
                  {orders.length === 0
                    ? 'Orders placed through the checkout flow will appear here for PDF invoice downloads, Excel export, and WhatsApp follow-up.'
                    : 'Try adjusting your search query, status filter, or date range.'}
                </p>
              </div>
            ) : (
              <div className="bg-white border border-[#E6E3DA] overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[920px]">
                  <thead>
                    <tr className="border-b border-[#E6E3DA] bg-[#F8F7F2] text-[10px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Order Date</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DA] text-xs">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#F8F7F2]/60 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-[#064E3B] tabular-nums whitespace-nowrap">
                          {order.orderNumber}
                          <div className="text-[10px] font-normal text-[#777777]">
                            {order.items.reduce((a, b) => a + b.quantity, 0)} item(s)
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#0B0B0B]">
                            {order.customer.fullName}
                          </div>
                          <div className="text-[11px] text-[#777777]">
                            {order.customer.city}, {order.customer.province}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-[#0B0B0B] whitespace-nowrap">
                          {order.customer.phone}
                        </td>
                        <td className="py-3.5 px-4 text-[#777777] whitespace-nowrap tabular-nums">
                          {Number.isNaN(new Date(order.createdAt).getTime())
                            ? '—'
                            : new Date(order.createdAt).toLocaleDateString('en-PK', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#064E3B] tabular-nums whitespace-nowrap">
                          {formatPKR(order.total)}
                        </td>
                        <td className="py-3.5 px-4 text-[#0B0B0B] whitespace-nowrap">
                          {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Update status for ${order.orderNumber}`}
                            value={order.orderStatus}
                            onChange={(e) => {
                              const next = e.target.value as OrderStatus;
                              updateOrder(order.id, { orderStatus: next });
                              showToast(`Order ${order.orderNumber} marked ${next}.`);
                            }}
                            className="px-2.5 py-1.5 border border-[#E6E3DA] bg-[#F8F7F2] text-xs capitalize focus:outline-none focus:border-[#064E3B] cursor-pointer"
                          >
                            {ORDER_STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {ORDER_STATUS_LABELS[s] || s}
                              </option>
                            ))}
                            {order.orderStatus === 'packed' && (
                              <option value="packed">Packed (legacy)</option>
                            )}
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingOrderId(order.id)}
                              title="View Order Details"
                              aria-label={`View order ${order.orderNumber}`}
                              className="p-2 border border-[#E6E3DA] bg-white hover:border-[#064E3B] text-[#064E3B] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminDownloadPdf(order)}
                              disabled={pdfBusyOrderId === order.id}
                              title="Download PDF Invoice"
                              aria-label={`Download PDF for ${order.orderNumber}`}
                              className="p-2 border border-[#E6E3DA] bg-white hover:border-[#064E3B] disabled:opacity-50 text-[#0B0B0B] cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const { filename } = exportSingleOrderToExcel(
                                  order,
                                  config.brandName
                                );
                                showToast(`Exported ${filename}`);
                              }}
                              title="Export Order to Excel"
                              aria-label={`Export Excel for ${order.orderNumber}`}
                              className="p-2 border border-[#E6E3DA] bg-white hover:border-[#064E3B] text-[#064E3B] cursor-pointer"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminOpenWhatsApp(order)}
                              title="Open WhatsApp"
                              aria-label={`Open WhatsApp for ${order.orderNumber}`}
                              className="p-2 border border-[#E6E3DA] bg-white hover:border-[#064E3B] text-[#064E3B] cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <OrderDetailsModal
              order={viewingOrder}
              config={config}
              onClose={() => setViewingOrderId(null)}
              onUpdateOrder={updateOrder}
            />
          </div>
        )}

        {/* TAB: CUSTOMERS */}
        {activeTab === 'customers' && (
          <div>
            {customers.length === 0 ? (
              <div className="bg-white border border-[#E6E3DA] p-12 text-center">
                <Users className="w-9 h-9 text-[#777777] mx-auto mb-3 stroke-[1.4]" />
                <p className="font-serif text-xl text-[#0B0B0B] mb-1">
                  No Customers Yet
                </p>
                <p className="text-sm text-[#777777]">
                  Customer profiles are generated automatically from recorded orders.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-[#E6E3DA] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E3DA] bg-[#F8F7F2] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Mobile / Email</th>
                      <th className="py-3.5 px-4">Location</th>
                      <th className="py-3.5 px-4 text-center">Orders</th>
                      <th className="py-3.5 px-4 text-right">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DA] text-sm">
                    {customers.map((c) => {
                      const isExpanded = expandedCustomer === c.key;
                      const customerOrders = orders.filter(
                        (o) =>
                          (o.customer.phone.replace(/\D/g, '') ||
                            o.customer.email.toLowerCase()) === c.key
                      );
                      return (
                        <React.Fragment key={c.key}>
                          <tr
                            onClick={() =>
                              setExpandedCustomer(isExpanded ? null : c.key)
                            }
                            className="hover:bg-[#F8F7F2]/60 cursor-pointer"
                          >
                            <td className="py-3.5 px-4 font-medium text-[#0B0B0B]">
                              {c.fullName}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#777777]">
                              <div className="tabular-nums">{c.phone}</div>
                              {c.email && <div>{c.email}</div>}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#777777]">
                              {c.city}, {c.province}
                            </td>
                            <td className="py-3.5 px-4 text-center tabular-nums">
                              {c.orderCount}
                            </td>
                            <td className="py-3.5 px-4 text-right font-medium text-[#064E3B] tabular-nums">
                              {formatPKR(c.totalSpent)}
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-[#F8F7F2]">
                              <td colSpan={5} className="px-6 py-4">
                                <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#064E3B] mb-2">
                                  Order History
                                </div>
                                <div className="space-y-1.5 text-xs">
                                  {customerOrders.map((o) => (
                                    <div
                                      key={o.id}
                                      className="flex flex-wrap items-center justify-between gap-2"
                                    >
                                      <Link
                                        to={`/order-confirmation/${o.orderNumber}`}
                                        className="font-medium text-[#0B0B0B] hover:text-[#064E3B] underline tabular-nums"
                                      >
                                        {o.orderNumber}
                                      </Link>
                                      <span className="text-[#777777] capitalize">
                                        {o.orderStatus}
                                      </span>
                                      <span className="tabular-nums font-medium">
                                        {formatPKR(o.total)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: SETTINGS */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="space-y-8">
            <div className="bg-white border border-[#E6E3DA] p-6 space-y-5">
              <h2 className="font-serif text-xl text-[#0B0B0B]">
                Brand &amp; Contact Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Brand Name
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.brandName}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, brandName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Tagline
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.tagline}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, tagline: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Logo Path / URL
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.logoPath}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, logoPath: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Contact Email
                  </span>
                  <input
                    type="email"
                    value={settingsDraft.email}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, email: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Primary Phone
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.phoneDisplay}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, phoneDisplay: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Primary WhatsApp Number (923XXXXXXXXX)
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        whatsappNumber: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Secondary Phone
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.secondaryPhoneDisplay}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        secondaryPhoneDisplay: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Fallback Announcement (English)
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.announcement.en}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        announcement: {
                          ...settingsDraft.announcement,
                          en: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                  <span className="block text-[11px] text-[#777777] mt-1">
                    Manage live scrolling headlines in the{' '}
                    <button
                      type="button"
                      onClick={() => setActiveTab('ticker')}
                      className="text-[#064E3B] underline hover:text-[#022C22] cursor-pointer"
                    >
                      News Ticker tab
                    </button>
                    .
                  </span>
                </label>
              </div>
            </div>

            {/* Delivery Configuration */}
            <div className="bg-white border border-[#E6E3DA] p-6 space-y-5">
              <h2 className="font-serif text-xl text-[#0B0B0B]">
                Pakistan Delivery Configuration
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Default Delivery Charge (PKR)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={settingsDraft.estimatedDeliveryFee}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        estimatedDeliveryFee: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Free Shipping Threshold (PKR)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={settingsDraft.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        freeDeliveryThreshold: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Delivery Method
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.deliveryMethod}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        deliveryMethod: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Estimated Delivery Range
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.deliveryEstimatedDays}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        deliveryEstimatedDays: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
              </div>

              <ToggleSquashSwitch
                checked={settingsDraft.deliveryAvailable}
                onChange={(checked) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    deliveryAvailable: checked,
                  })
                }
                label="Nationwide delivery currently available"
              />

              {/* City-Specific Rates */}
              <div className="pt-4 border-t border-[#E6E3DA]">
                <h3 className="text-xs font-semibold tracking-[0.14em] uppercase text-[#064E3B] mb-3">
                  City-Specific Delivery Charges
                </h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  <input
                    list="admin-city-options"
                    value={newCityName}
                    onChange={(e) => setNewCityName(e.target.value)}
                    placeholder="City name"
                    className="px-3 py-2 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                  <datalist id="admin-city-options">
                    {PAKISTAN_MAJOR_CITIES.map((city) => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
                  <input
                    type="number"
                    min="0"
                    value={newCityFee}
                    onChange={(e) => setNewCityFee(e.target.value)}
                    placeholder="Fee (PKR)"
                    className="w-32 px-3 py-2 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCityRate}
                    className="px-4 py-2 bg-[#064E3B] text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#022C22] cursor-pointer"
                  >
                    Add Rate
                  </button>
                </div>
                {settingsDraft.cityShippingRates.length > 0 && (
                  <div className="divide-y divide-[#E6E3DA] border border-[#E6E3DA] max-w-md">
                    {settingsDraft.cityShippingRates.map((r) => (
                      <div
                        key={r.city}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="font-medium">{r.city}</span>
                        <div className="flex items-center gap-3">
                          <span className="tabular-nums">{formatPKR(r.fee)}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCityRate(r.city)}
                            className="text-[#9B1C1C] cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Methods & Bank Details */}
            <div className="bg-white border border-[#E6E3DA] p-6 space-y-5">
              <h2 className="font-serif text-xl text-[#0B0B0B]">
                Payment Methods &amp; Bank Details
              </h2>
              <div className="space-y-3">
                {settingsDraft.paymentMethods.map((pm) => {
                  const lockedGateway =
                    (pm.id === 'jazzcash' || pm.id === 'easypaisa') && !pm.configured;
                  return (
                    <div
                      key={pm.id}
                      className="flex items-start justify-between gap-4 border border-[#E6E3DA] p-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#0B0B0B]">{pm.label}</p>
                        <p className="text-xs text-[#777777] mt-0.5">{pm.description}</p>
                      </div>
                      <ToggleSquashSwitch
                        checked={pm.enabled}
                        disabled={lockedGateway}
                        label={lockedGateway ? 'API Required' : pm.enabled ? 'Enabled' : 'Disabled'}
                        onChange={(checked) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            paymentMethods: prev.paymentMethods.map((item) =>
                              item.id === pm.id ? { ...item, enabled: checked } : item
                            ),
                          }))
                        }
                        className="shrink-0"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#E6E3DA]">
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Bank Name
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.bankDetails.bankName}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        bankDetails: {
                          ...settingsDraft.bankDetails,
                          bankName: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Account Title
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.bankDetails.accountTitle}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        bankDetails: {
                          ...settingsDraft.bankDetails,
                          accountTitle: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Account Number
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.bankDetails.accountNumber}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        bankDetails: {
                          ...settingsDraft.bankDetails,
                          accountNumber: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    IBAN
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.bankDetails.iban}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        bankDetails: {
                          ...settingsDraft.bankDetails,
                          iban: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
                <label className="block md:col-span-2">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                    Bank Transfer Instructions
                  </span>
                  <textarea
                    rows={2}
                    value={settingsDraft.bankDetails.instructions}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        bankDetails: {
                          ...settingsDraft.bankDetails,
                          instructions: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
              </div>
            </div>

            {/* Social Media */}
            <div className="bg-white border border-[#E6E3DA] p-6 space-y-4">
              <h2 className="font-serif text-xl text-[#0B0B0B]">Social Media Links</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(['instagram', 'facebook', 'tiktok'] as const).map((platform) => (
                  <label key={platform} className="block">
                    <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1.5">
                      {platform}
                    </span>
                    <input
                      type="url"
                      placeholder={`https://${platform}.com/...`}
                      value={settingsDraft.socialLinks[platform]}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          socialLinks: {
                            ...settingsDraft.socialLinks,
                            [platform]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <AnimatedButton
                type="submit"
                status={saveStatus}
                loadingLabel="Saving..."
                successLabel="Saved Locally"
                icon={<Save className="w-4 h-4" />}
                className="px-7 py-3 bg-[#064E3B] text-white text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#022C22]"
              >
                Save Business Settings
              </AnimatedButton>
              {settingsSavedMsg && (
                <span className="text-xs font-medium text-[#064E3B]">
                  {settingsSavedMsg}
                </span>
              )}
            </div>
          </form>
        )}

        {/* TAB: NEWS TICKER */}
        {activeTab === 'ticker' && <TickerManager />}

        {/* TAB: REPORTS */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E6E3DA] p-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                  Total Sales (PKR)
                </p>
                <p className="font-serif text-3xl text-[#064E3B] mt-2 tabular-nums">
                  {formatPKR(reportStats.totalSales)}
                </p>
              </div>
              <div className="bg-white border border-[#E6E3DA] p-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                  Orders
                </p>
                <p className="font-serif text-3xl text-[#0B0B0B] mt-2 tabular-nums">
                  {reportStats.totalOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E6E3DA] p-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                  Customers
                </p>
                <p className="font-serif text-3xl text-[#0B0B0B] mt-2 tabular-nums">
                  {customers.length}
                </p>
              </div>
              <div className="bg-white border border-[#E6E3DA] p-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777]">
                  Average Order Value
                </p>
                <p className="font-serif text-3xl text-[#0B0B0B] mt-2 tabular-nums">
                  {formatPKR(reportStats.avgOrder)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E6E3DA] p-6">
                <h3 className="font-serif text-xl text-[#0B0B0B] mb-4">
                  Monthly Sales
                </h3>
                {reportStats.monthlySales.length === 0 ? (
                  <p className="text-sm text-[#777777]">
                    No completed or active orders yet. Monthly sales will chart
                    automatically once orders are placed.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {reportStats.monthlySales.map((m) => (
                      <div key={m.month}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-[#0B0B0B]">{m.month}</span>
                          <span className="tabular-nums text-[#064E3B] font-medium">
                            {formatPKR(m.total)}
                          </span>
                        </div>
                        <div className="h-2.5 bg-[#F8F7F2] w-full">
                          <div
                            className="h-full bg-[#064E3B]"
                            style={{ width: `${(m.total / maxMonthlySale) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E6E3DA] p-6">
                <h3 className="font-serif text-xl text-[#0B0B0B] mb-4">
                  Product Performance
                </h3>
                {reportStats.topProducts.length === 0 ? (
                  <p className="text-sm text-[#777777]">
                    Product revenue metrics will appear once orders are recorded.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E6E3DA]">
                    {reportStats.topProducts.map((item) => (
                      <div
                        key={item.productId}
                        className="py-3 flex items-center justify-between gap-4 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-[#0B0B0B] truncate">
                            {item.name}
                          </div>
                          <div className="text-xs text-[#777777] tabular-nums">
                            {item.qty} units ordered
                          </div>
                        </div>
                        <span className="tabular-nums font-medium text-[#064E3B] shrink-0">
                          {formatPKR(item.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Product Add/Edit Modal */}
      {showProductForm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={productForm.id ? 'Edit Product' : 'Add Product'}
          onClick={() => setShowProductForm(false)}
        >
          <div
            className="bg-white border border-[#E6E3DA] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E3DA] mb-6">
              <h2 className="font-serif text-2xl text-[#0B0B0B]">
                {productForm.id ? 'Edit Product' : 'Add Product'}
              </h2>
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                aria-label="Close product form"
                className="p-1.5 text-[#777777] hover:text-[#0B0B0B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Product Name *
                  </span>
                  <input
                    required
                    type="text"
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, name: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    SKU
                  </span>
                  <input
                    type="text"
                    value={productForm.sku}
                    onChange={(e) =>
                      setProductForm({ ...productForm, sku: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Gender
                  </span>
                  <select
                    value={productForm.gender}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        gender: e.target.value as 'ladies' | 'gents',
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  >
                    <option value="ladies">Women</option>
                    <option value="gents">Men</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Category Label
                  </span>
                  <input
                    type="text"
                    value={productForm.categoryName}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        categoryName: e.target.value,
                        category: e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-+|-+$/g, ''),
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Stock Quantity
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={productForm.stockQuantity}
                    onChange={(e) =>
                      setProductForm({ ...productForm, stockQuantity: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Sale / Active Price (PKR) *
                  </span>
                  <input
                    required
                    type="number"
                    min="1"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, price: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Regular Price (PKR)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={productForm.originalPrice}
                    onChange={(e) =>
                      setProductForm({ ...productForm, originalPrice: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Sizes (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={productForm.sizesText}
                    onChange={(e) =>
                      setProductForm({ ...productForm, sizesText: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Colors (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={productForm.colorsText}
                    onChange={(e) =>
                      setProductForm({ ...productForm, colorsText: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Image URLs (one per line)
                  </span>
                  <textarea
                    rows={2}
                    value={productForm.imagesText}
                    onChange={(e) =>
                      setProductForm({ ...productForm, imagesText: e.target.value })
                    }
                    className="w-full px-3.5 py-2 border border-[#E6E3DA] text-xs focus:outline-none focus:border-[#064E3B]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {AVAILABLE_LOCAL_IMAGES.slice(0, 6).map((img) => (
                      <button
                        key={img}
                        type="button"
                        onClick={() =>
                          setProductForm((prev) => ({
                            ...prev,
                            imagesText: prev.imagesText
                              ? `${img}\n${prev.imagesText}`
                              : img,
                          }))
                        }
                        className="text-[10px] px-2 py-1 border border-[#E6E3DA] text-[#777777] hover:border-[#064E3B] hover:text-[#064E3B] cursor-pointer"
                      >
                        + {img.replace('/images/', '')}
                      </button>
                    ))}
                  </div>
                </label>

                <label className="block sm:col-span-2">
                  <span className="block text-[11px] font-semibold tracking-[0.14em] uppercase text-[#777777] mb-1">
                    Description
                  </span>
                  <textarea
                    rows={3}
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm({ ...productForm, description: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-5 pt-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isNew}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isNew: e.target.checked })
                    }
                    className="accent-[#064E3B]"
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isBestSeller}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        isBestSeller: e.target.checked,
                      })
                    }
                    className="accent-[#064E3B]"
                  />
                  Best Seller
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.onSale}
                    onChange={(e) =>
                      setProductForm({ ...productForm, onSale: e.target.checked })
                    }
                    className="accent-[#064E3B]"
                  />
                  On Sale
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isFeatured: e.target.checked })
                    }
                    className="accent-[#064E3B]"
                  />
                  Featured
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6E3DA]">
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="px-5 py-2.5 border border-[#E6E3DA] text-xs font-medium tracking-[0.14em] uppercase text-[#777777] hover:text-[#0B0B0B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#064E3B] text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#022C22] cursor-pointer"
                >
                  {productForm.id ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
