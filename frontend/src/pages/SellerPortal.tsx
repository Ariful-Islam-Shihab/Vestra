import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  PackagePlus,
  Percent,
  Settings,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { DashboardShell, type SidebarItem } from '../components/DashboardShell';
import {
  computeSellerAnalytics,
  SELLER_ALLOWED_TRANSITIONS,
  type DateRangeKey,
} from '../lib/analytics';
import { formatBDT, formatDate, ORDER_STATUS_LABELS } from '../lib/format';
import { IMG_MENS, IMG_TRADITIONAL, IMG_WOMENS } from '../data/seedCatalog';
import { MessagesPage } from './MessagesPage';
import type { FashionStyle, Gender, Product } from '../types/vestra';

const CHART_COLORS = ['#202020', '#8C7355', '#B5A48B', '#5F5B56', '#CFC9BE'];

function useSellerGate() {
  const { currentUser, activeShop, myApplication } = useVestra();
  const isApproved =
    (currentUser?.role === 'seller' && activeShop?.status === 'active') ||
    currentUser?.role === 'admin';
  return { currentUser, activeShop, myApplication, isApproved };
}

const SellerShell: React.FC<{ subtitle: string; children: React.ReactNode }> = ({
  subtitle,
  children,
}) => {
  const { sellerOrders } = useVestra();
  const { activeShop, currentUser, myApplication, isApproved } = useSellerGate();
  const pendingCount = sellerOrders.filter(
    (so) =>
      (!activeShop || so.shopId === activeShop.id) &&
      ['order_placed', 'confirmed', 'processing'].includes(so.status)
  ).length;

  const items: SidebarItem[] = [
    { to: '/seller/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/seller/analytics', label: 'Analytics & AI', icon: BarChart3 },
    { to: '/seller/products', label: 'Products', icon: Shirt },
    { to: '/seller/products/new', label: 'New Product', icon: PackagePlus },
    { to: '/seller/orders', label: 'Orders', icon: ClipboardList, badge: pendingCount },
    { to: '/seller/inventory', label: 'Inventory', icon: Boxes },
    { to: '/seller/promotions', label: 'Promotions', icon: Percent },
    { to: '/seller/messages', label: 'Messages', icon: MessageSquare },
    { to: '/seller/store-settings', label: 'Store Settings', icon: Settings },
  ];

  return (
    <DashboardShell
      portalLabel={activeShop ? activeShop.name : 'Seller Portal'}
      subtitle={subtitle}
      items={items}
      storefrontUrl={activeShop ? `/shop/${activeShop.slug}` : '/products'}
      storefrontLabel={activeShop ? `Preview ${activeShop.name}` : 'View Storefront'}
    >
      {!isApproved ? (
        <div className="bg-white border border-[#E6E2DC] p-10 max-w-xl mx-auto mt-10 text-center space-y-4">
          <h1 className="font-display text-3xl font-medium">Seller Access Restricted</h1>
          <p className="text-sm text-[#5F5B56] leading-relaxed">
            Only approved, active shop owners can publish products or access private shop analytics.
            {myApplication ? ` Your current application status is "${myApplication.status.replace(/_/g, ' ')}".` : ''}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {!currentUser ? (
              <Link to="/login" className="px-5 py-2.5 bg-[#202020] text-white text-xs font-medium">
                Sign In or Try Seller Sandbox
              </Link>
            ) : myApplication ? (
              <Link to="/seller/application-status" className="px-5 py-2.5 bg-[#202020] text-white text-xs font-medium">
                View Application Status
              </Link>
            ) : (
              <Link to="/seller/register" className="px-5 py-2.5 bg-[#202020] text-white text-xs font-medium">
                Apply to Become a Seller
              </Link>
            )}
          </div>
        </div>
      ) : (
        children
      )}
    </DashboardShell>
  );
};

export const SellerDashboardPage: React.FC = () => {
  const { activeShop, shops, products, sellerOrders } = useVestra();
  const shop = activeShop ?? shops[0];
  const [range, setRange] = useState<DateRangeKey>('30d');

  const shopProducts = useMemo(
    () => products.filter((p) => p.shopId === shop.id),
    [products, shop.id]
  );
  const shopOrders = useMemo(
    () => sellerOrders.filter((so) => so.shopId === shop.id),
    [sellerOrders, shop.id]
  );
  const metrics = useMemo(
    () => computeSellerAnalytics(shopOrders, shopProducts, range),
    [shopOrders, shopProducts, range]
  );

  return (
    <SellerShell subtitle="Overview">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-medium">Shop Overview</h1>
            <p className="text-sm text-[#5F5B56]">
              Live financial metrics calculated strictly from {shop.name} records.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 bg-white border border-[#E6E2DC] p-1">
            {([
              ['today', 'Today'],
              ['7d', '7D'],
              ['30d', '30D'],
              ['90d', '90D'],
              ['all', 'All'],
            ] as [DateRangeKey, string][]).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRange(k)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  range === k ? 'bg-[#202020] text-white' : 'text-[#5F5B56] hover:text-[#202020]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Net Revenue', formatBDT(metrics.netRevenue), `Gross ${formatBDT(metrics.grossSales)}`],
            ['Total Orders', String(metrics.totalOrders), `${metrics.pendingOrders} pending · ${metrics.completedOrders} completed`],
            ['Average Order Value', formatBDT(metrics.averageOrderValue), `Discounts ${formatBDT(metrics.totalDiscounts)}`],
            ['Conversion Rate', `${metrics.conversionRate}%`, `${metrics.totalProductViews.toLocaleString('en-US')} product views`],
            ['Active Products', String(shopProducts.filter((p) => p.status === 'active').length), `${metrics.lowStockProducts.length} low stock`],
            ['Refunds Excluded', formatBDT(metrics.totalRefunds), `${metrics.cancelledOrders} cancelled`],
            ['Repeat Customers', `${metrics.repeatCustomerRate}%`, 'From scoped period'],
            ['Store Rating', shop.rating.toFixed(1), `${shop.reviewCount} reviews`],
          ].map(([label, val, sub]) => (
            <div key={label} className="bg-white border border-[#E6E2DC] p-5">
              <p className="text-xs text-[#77736D]">{label}</p>
              <p className="font-mono text-2xl font-medium text-[#202020] tabular-nums mt-1.5">{val}</p>
              <p className="text-[11px] text-[#77736D] mt-1">{sub}</p>
            </div>
          ))}
        </div>

        {/* Revenue Preview + Low Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-[#E6E2DC] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-medium">Net Revenue Over Time</h2>
              <Link to="/seller/analytics" className="text-xs underline text-[#8C7355]">
                Full analytics & AI insights
              </Link>
            </div>
            {metrics.revenueSeries.length === 0 ? (
              <p className="text-sm text-[#77736D] py-16 text-center">No order revenue recorded in this period.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.revenueSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DC" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#77736D' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#77736D' }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="revenue" stroke="#202020" fill="#EFEAE1" strokeWidth={2} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E6E2DC] p-6">
            <h2 className="font-display text-2xl font-medium mb-4">Low Stock Alerts</h2>
            {metrics.lowStockProducts.length === 0 ? (
              <p className="text-sm text-[#77736D]">All active products have healthy inventory levels.</p>
            ) : (
              <div className="divide-y divide-[#E6E2DC]">
                {metrics.lowStockProducts.map((p) => (
                  <div key={p.id} className="py-3 flex justify-between gap-2 text-xs">
                    <span className="text-[#202020] truncate">{p.title}</span>
                    <span className="font-mono text-[#8A5A1A] shrink-0">{p.stock} left</span>
                  </div>
                ))}
              </div>
            )}
            <Link to="/seller/inventory" className="inline-block mt-4 text-xs underline text-[#8C7355]">
              Manage inventory
            </Link>
          </div>
        </div>
      </div>
    </SellerShell>
  );
};

export const SellerAnalyticsPage: React.FC = () => {
  const { activeShop, shops, products, sellerOrders } = useVestra();
  const shop = activeShop ?? shops[0];
  const [range, setRange] = useState<DateRangeKey>('all');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState<{
    summary: string;
    source?: string;
    insights: { title: string; observation: string; action: string }[];
  } | null>(null);

  const shopProducts = useMemo(() => products.filter((p) => p.shopId === shop.id), [products, shop.id]);
  const shopOrders = useMemo(() => sellerOrders.filter((so) => so.shopId === shop.id), [sellerOrders, shop.id]);
  const metrics = useMemo(
    () => computeSellerAnalytics(shopOrders, shopProducts, range),
    [shopOrders, shopProducts, range]
  );

  const generateAiInsights = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/seller-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName: shop.name,
          metrics: {
            range,
            grossSales: metrics.grossSales,
            totalDiscounts: metrics.totalDiscounts,
            totalRefunds: metrics.totalRefunds,
            netRevenue: metrics.netRevenue,
            totalOrders: metrics.totalOrders,
            averageOrderValue: metrics.averageOrderValue,
            conversionRate: metrics.conversionRate,
            repeatCustomerRate: metrics.repeatCustomerRate,
            topProducts: metrics.topProducts,
            lowestProducts: metrics.lowestProducts,
            lowStockProducts: metrics.lowStockProducts.map((p) => ({ title: p.title, stock: p.stock })),
          },
        }),
      });
      const data = await res.json();
      setAiReport(data);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <SellerShell subtitle="Analytics & AI Business Intelligence">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-medium">Analytics & Intelligence</h1>
            <p className="text-sm text-[#5F5B56]">
              Gross sales, discounts, refunds, net revenue, and product conversion metrics for {shop.name}.
            </p>
          </div>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as DateRangeKey)}
            aria-label="Analytics date range"
            className="bg-white border border-[#E6E2DC] px-3 py-2 text-xs"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </div>

        {/* Gemini Business Intelligence Panel */}
        <section className="bg-white border border-[#E6E2DC] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E2DC] pb-4">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#8C7355] inline-flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5" /> Gemini Business Intelligence
              </p>
              <h2 className="font-display text-2xl font-medium">AI Performance Observations</h2>
            </div>
            <button
              type="button"
              onClick={generateAiInsights}
              disabled={aiLoading}
              className="px-5 py-2.5 bg-[#202020] text-white text-xs font-medium inline-flex items-center gap-2 hover:bg-[#3A3835] whitespace-nowrap shrink-0"
            >
              {aiLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {aiLoading ? 'Analyzing store metrics...' : 'Generate AI Insights'}
            </button>
          </div>

          {!aiReport ? (
            <p className="text-sm text-[#5F5B56]">
              Click “Generate AI Insights” to send {shop.name}’s aggregated, shop-isolated metrics to our server-side Gemini analyst.
            </p>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-[#202020]">{aiReport.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {aiReport.insights.map((ins, idx) => (
                  <div key={idx} className="bg-[#FAF9F6] border border-[#E6E2DC] p-4 space-y-1.5">
                    <h3 className="font-sans text-xs font-semibold text-[#202020]">{ins.title}</h3>
                    <p className="text-xs text-[#5F5B56] leading-relaxed">{ins.observation}</p>
                    <p className="text-xs text-[#8C7355] pt-1">{ins.action}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E6E2DC] p-6">
            <h2 className="font-display text-2xl font-medium mb-4">Sales by Category</h2>
            {metrics.categorySales.length === 0 ? (
              <p className="text-sm text-[#77736D] py-20 text-center">No sales recorded in this period.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.categorySales}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DC" />
                    <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#77736D' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#77736D' }} />
                    <Tooltip formatter={(v) => formatBDT(Number(v ?? 0))} />
                    <Bar dataKey="revenue" fill="#8C7355" maxBarSize={72} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E6E2DC] p-6">
            <h2 className="font-display text-2xl font-medium mb-4">Order Status Distribution</h2>
            {metrics.statusDistribution.length === 0 ? (
              <p className="text-sm text-[#77736D] py-20 text-center">No orders recorded in this period.</p>
            ) : (
              <div className="space-y-4">
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={metrics.statusDistribution}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={78}
                        paddingAngle={2}
                        isAnimationActive={false}
                      >
                        {metrics.statusDistribution.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-[#5F5B56]">
                  {metrics.statusDistribution.map((entry, i) => (
                    <div key={entry.status} className="inline-flex items-center gap-1.5 capitalize">
                      <span
                        className="w-2.5 h-2.5 inline-block shrink-0"
                        style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span>{entry.status}</span>
                      <span className="font-mono text-[#202020] tabular-nums">({entry.count})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Product Performance Table */}
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <div className="p-5 border-b border-[#E6E2DC]">
            <h2 className="font-display text-2xl font-medium">Top-Performing Products</h2>
          </div>
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-5">Product</th>
                <th className="py-3 px-5 text-right">Units Sold</th>
                <th className="py-3 px-5 text-right">Revenue</th>
                <th className="py-3 px-5 text-right">Views</th>
                <th className="py-3 px-5 text-right">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {metrics.topProducts.map((tp) => (
                <tr key={tp.id}>
                  <td className="py-3 px-5 font-medium text-[#202020]">{tp.title}</td>
                  <td className="py-3 px-5 text-right font-mono">{tp.sales}</td>
                  <td className="py-3 px-5 text-right font-mono">{formatBDT(tp.revenue)}</td>
                  <td className="py-3 px-5 text-right font-mono">{tp.views}</td>
                  <td className="py-3 px-5 text-right font-mono">{tp.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SellerShell>
  );
};

export const SellerProductsPage: React.FC = () => {
  const { activeShop, shops, products, archiveProduct, deleteSellerProduct } = useVestra();
  const shop = activeShop ?? shops[0];
  const mine = products.filter((p) => p.shopId === shop.id);

  return (
    <SellerShell subtitle="Products">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-medium">Product Catalog</h1>
            <p className="text-sm text-[#5F5B56]">{mine.length} listings associated with {shop.name}</p>
          </div>
          <div className="flex gap-2">
            <Link to={`/shop/${shop.slug}`} className="px-4 py-2.5 border border-[#E6E2DC] bg-white text-xs font-medium hover:border-[#202020]">
              Preview Storefront
            </Link>
            <Link to="/seller/products/new" className="px-5 py-2.5 bg-[#202020] text-white text-xs font-medium">
              Add New Product
            </Link>
          </div>
        </div>

        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {mine.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        className="w-10 h-12 object-cover bg-[#F3F0EA] border border-[#E6E2DC] shrink-0"
                      />
                      <div className="min-w-0">
                        <Link to={`/products/${p.id}`} className="font-medium text-[#202020] hover:text-[#8C7355] block truncate max-w-[240px]">
                          {p.title}
                        </Link>
                        <span className="text-[11px] text-[#77736D]">{p.subcategory} · {p.sizes.join(', ')}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 capitalize text-[#5F5B56]">{p.categorySlug}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatBDT(p.discountPrice ?? p.price)}</td>
                  <td className={`py-3 px-4 text-right font-mono ${p.stock <= 5 ? 'text-[#8A5A1A]' : ''}`}>{p.stock}</td>
                  <td className="py-3 px-4 capitalize">{p.status}</td>
                  <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                    <Link to={`/products/${p.id}`} className="underline text-[#202020]">View</Link>
                    <Link to={`/seller/products/${p.id}/edit`} className="underline text-[#8C7355]">Edit</Link>
                    <button
                      type="button"
                      onClick={() => archiveProduct(p.id, p.status === 'active' ? 'archived' : 'active')}
                      className="underline text-[#5F5B56]"
                    >
                      {p.status === 'active' ? 'Archive' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${p.title}" permanently?`)) {
                          deleteSellerProduct(p.id);
                        }
                      }}
                      className="underline text-[#8C2D2D]"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SellerShell>
  );
};

export const SellerProductFormPage: React.FC = () => {
  const { productId } = useParams<{ productId?: string }>();
  const { products, saveSellerProduct } = useVestra();
  const navigate = useNavigate();
  const existing = productId ? products.find((p) => p.id === productId) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [categorySlug, setCategorySlug] = useState(existing?.categorySlug ?? 'womenswear');
  const [subcategory, setSubcategory] = useState(existing?.subcategory ?? 'Shirts');
  const [gender, setGender] = useState<Gender>(existing?.gender ?? 'women');
  const [price, setPrice] = useState(existing?.price ?? 2500);
  const [discountPrice, setDiscountPrice] = useState(existing?.discountPrice ?? 0);
  const [stock, setStock] = useState(existing?.stock ?? 15);
  const [material, setMaterial] = useState(existing?.material ?? '100% Organic Cotton');
  const [sizesText, setSizesText] = useState((existing?.sizes ?? ['S', 'M', 'L']).join(', '));
  const [colorsText, setColorsText] = useState((existing?.colors ?? ['Beige', 'Black']).join(', '));
  const [stylesText, setStylesText] = useState((existing?.styles ?? ['minimalist', 'casual']).join(', '));
  const [featured, setFeatured] = useState(existing?.featured ?? false);
  const [images, setImages] = useState<string[]>(existing?.images?.length ? existing.images : [IMG_WOMENS]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(existing?.title ?? '');
    setDescription(existing?.description ?? '');
    setCategorySlug(existing?.categorySlug ?? 'womenswear');
    setSubcategory(existing?.subcategory ?? 'Shirts');
    setGender(existing?.gender ?? 'women');
    setPrice(existing?.price ?? 2500);
    setDiscountPrice(existing?.discountPrice ?? 0);
    setStock(existing?.stock ?? 15);
    setMaterial(existing?.material ?? '100% Organic Cotton');
    setSizesText((existing?.sizes ?? ['S', 'M', 'L']).join(', '));
    setColorsText((existing?.colors ?? ['Beige', 'Black']).join(', '));
    setStylesText((existing?.styles ?? ['minimalist', 'casual']).join(', '));
    setFeatured(existing?.featured ?? false);
    setImages(existing?.images?.length ? existing.images : [IMG_WOMENS]);
    setImageUrlInput('');
    setError('');
  }, [existing?.id]);

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (images.length === 0) {
      setError('Please add at least one product image.');
      return;
    }
    try {
      await saveSellerProduct({
        id: existing?.id,
        title: title.trim(),
        description: description.trim(),
        categorySlug,
        subcategory: subcategory.trim(),
        gender,
        styles: stylesText.split(',').map((s) => s.trim() as FashionStyle).filter(Boolean),
        colors: colorsText.split(',').map((s) => s.trim()).filter(Boolean),
        sizes: sizesText.split(',').map((s) => s.trim()).filter(Boolean),
        price: Number(price),
        discountPrice: Number(discountPrice) > 0 && Number(discountPrice) < Number(price) ? Number(discountPrice) : undefined,
        stock: Number(stock),
        images,
        material: material.trim(),
        sku: existing?.sku ?? `VST-${Date.now().toString(36).slice(-5).toUpperCase()}`,
        featured,
        status: 'active',
      });
      navigate('/seller/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  return (
    <SellerShell subtitle={existing ? 'Edit Product' : 'Create Product'}>
      <form onSubmit={handleSubmit} className="max-w-2xl bg-white border border-[#E6E2DC] p-6 md:p-8 space-y-5">
        <h1 className="font-display text-3xl font-medium">
          {existing ? 'Edit Product' : 'Publish New Product'}
        </h1>
        <div>
          <label htmlFor="pf-title" className="block text-xs font-medium mb-1">Product Title *</label>
          <input id="pf-title" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="pf-desc" className="block text-xs font-medium mb-1">Description *</label>
          <textarea id="pf-desc" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pf-cat" className="block text-xs font-medium mb-1">Category</label>
            <select id="pf-cat" value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm bg-white">
              {['womenswear', 'menswear', 'traditional', 'streetwear', 'accessories', 'footwear', 'kidswear'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pf-sub" className="block text-xs font-medium mb-1">Subcategory</label>
            <input id="pf-sub" value={subcategory} onChange={(e) => setSubcategory(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="pf-gender" className="block text-xs font-medium mb-1">Collection</label>
            <select id="pf-gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm bg-white">
              <option value="women">Women</option>
              <option value="men">Men</option>
              <option value="kids">Kids</option>
              <option value="unisex">Unisex</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pf-price" className="block text-xs font-medium mb-1">Price (BDT) *</label>
            <input id="pf-price" type="number" required min={100} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pf-disc" className="block text-xs font-medium mb-1">Discount Price</label>
            <input id="pf-disc" type="number" min={0} value={discountPrice} onChange={(e) => setDiscountPrice(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pf-stock" className="block text-xs font-medium mb-1">Stock *</label>
            <input id="pf-stock" type="number" required min={0} value={stock} onChange={(e) => setStock(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm font-mono" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pf-sizes" className="block text-xs font-medium mb-1">Sizes (comma-separated)</label>
            <input id="pf-sizes" value={sizesText} onChange={(e) => setSizesText(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="pf-colors" className="block text-xs font-medium mb-1">Colors</label>
            <input id="pf-colors" value={colorsText} onChange={(e) => setColorsText(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="pf-styles" className="block text-xs font-medium mb-1">Style Tags</label>
            <input id="pf-styles" value={stylesText} onChange={(e) => setStylesText(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label htmlFor="pf-mat" className="block text-xs font-medium mb-1">Material</label>
          <input id="pf-mat" value={material} onChange={(e) => setMaterial(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
        </div>

        {/* Product Images Upload & URL Manager */}
        <div className="border border-[#E6E2DC] bg-[#FAF9F6] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-[#202020]">Product Images * ({images.length})</label>
            <label className="px-3 py-1.5 bg-[#202020] text-white text-xs cursor-pointer hover:bg-[#3A3835]">
              Upload Photo(s)
              <input type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Paste image URL (https://...)"
              className="flex-1 bg-white border border-[#E6E2DC] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="px-3.5 py-2 border border-[#202020] bg-white text-xs font-medium hover:bg-[#F3F0EA]"
            >
              Add URL
            </button>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="text-[#77736D] py-1">Quick preset:</span>
            <button type="button" onClick={() => setImages((p) => [...p, IMG_WOMENS])} className="px-2 py-1 border border-[#E6E2DC] bg-white hover:border-[#8C7355]">+ Womenswear</button>
            <button type="button" onClick={() => setImages((p) => [...p, IMG_MENS])} className="px-2 py-1 border border-[#E6E2DC] bg-white hover:border-[#8C7355]">+ Menswear</button>
            <button type="button" onClick={() => setImages((p) => [...p, IMG_TRADITIONAL])} className="px-2 py-1 border border-[#E6E2DC] bg-white hover:border-[#8C7355]">+ Heritage</button>
          </div>
          {images.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 pt-1">
              {images.map((src, idx) => (
                <div key={`${src.slice(0, 24)}-${idx}`} className="relative group aspect-[3/4] bg-[#F3F0EA] border border-[#E6E2DC] overflow-hidden">
                  <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove image"
                    className="absolute top-1 right-1 bg-[#202020]/80 text-white text-[10px] px-1.5 py-0.5 hover:bg-[#8C2D2D]"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <label className="inline-flex items-center gap-2 text-xs">
          <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#202020]" />
          Mark as Featured Product
        </label>
        {error && <p className="text-xs text-[#8C2D2D]">{error}</p>}
        <div className="flex gap-3 pt-2">
          <button type="submit" className="px-6 py-2.5 bg-[#202020] text-white text-sm font-medium">
            {existing ? 'Save Changes' : 'Publish to Marketplace'}
          </button>
          <Link to="/seller/products" className="px-6 py-2.5 border border-[#E6E2DC] text-sm">
            Cancel
          </Link>
        </div>
      </form>
    </SellerShell>
  );
};

export const SellerOrdersPage: React.FC = () => {
  const { activeShop, shops, sellerOrders, updateOrderStatusBySeller } = useVestra();
  const shop = activeShop ?? shops[0];
  const scoped = sellerOrders.filter((so) => so.shopId === shop.id);

  return (
    <SellerShell subtitle="Order Fulfillment">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-medium">Fulfillment Orders</h1>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Tracking</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Net Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Advance State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {scoped.map((so) => {
                const nextOptions = SELLER_ALLOWED_TRANSITIONS[so.status] ?? [];
                return (
                  <tr key={so.id}>
                    <td className="py-3 px-4 font-mono font-medium">{so.trackingId}</td>
                    <td className="py-3 px-4">{so.customerName}</td>
                    <td className="py-3 px-4 text-[#77736D]">{formatDate(so.createdAt)}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatBDT(so.netTotal)}</td>
                    <td className="py-3 px-4 text-[#8C7355] font-medium">{ORDER_STATUS_LABELS[so.status]}</td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {nextOptions.length === 0 ? (
                        <span className="text-[#77736D]">Terminal</span>
                      ) : (
                        nextOptions.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateOrderStatusBySeller(so.id, st)}
                            className="px-2.5 py-1 border border-[#E6E2DC] hover:border-[#202020] text-[11px]"
                          >
                            {ORDER_STATUS_LABELS[st]}
                          </button>
                        ))
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </SellerShell>
  );
};

export const SellerInventoryPage: React.FC = () => {
  const { activeShop, shops, products, inventoryLogs, adjustInventory } = useVestra();
  const shop = activeShop ?? shops[0];
  const mine = products.filter((p) => p.shopId === shop.id);
  const [draftStock, setDraftStock] = useState<Record<string, number>>({});

  return (
    <SellerShell subtitle="Inventory">
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-medium">Inventory Management</h1>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4 text-right">Current</th>
                <th className="py-3 px-4 text-right">Adjust To</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {mine.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-mono text-[#77736D]">{p.sku}</td>
                  <td className="py-3 px-4 font-medium">{p.title}</td>
                  <td className={`py-3 px-4 text-right font-mono ${p.stock <= 5 ? 'text-[#8A5A1A]' : ''}`}>{p.stock}</td>
                  <td className="py-3 px-4 text-right">
                    <input
                      type="number"
                      min={0}
                      value={draftStock[p.id] ?? p.stock}
                      onChange={(e) => setDraftStock({ ...draftStock, [p.id]: Number(e.target.value) })}
                      aria-label={`Stock for ${p.title}`}
                      className="w-20 border border-[#E6E2DC] px-2 py-1 text-right font-mono"
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => adjustInventory(p.id, draftStock[p.id] ?? p.stock, 'Seller manual restock')}
                      className="px-3 py-1 bg-[#202020] text-white text-[11px]"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {inventoryLogs.length > 0 && (
          <div className="bg-white border border-[#E6E2DC] p-6">
            <h2 className="font-display text-2xl font-medium mb-3">Recent Adjustments</h2>
            <div className="divide-y divide-[#E6E2DC] text-xs">
              {inventoryLogs.slice(0, 8).map((l) => (
                <div key={l.id} className="py-2 flex justify-between">
                  <span>{l.productTitle} — {l.previousStock} → {l.newStock} ({l.reason})</span>
                  <span className="font-mono text-[#77736D]">{formatDate(l.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </SellerShell>
  );
};

export const SellerPromotionsPage: React.FC = () => {
  const { coupons, createCoupon, deleteCoupon, activeShop, shops } = useVestra();
  const shop = activeShop ?? shops[0];
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(2000);
  const [maxUses, setMaxUses] = useState(100);
  const [expiresAt, setExpiresAt] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );

  const visible = coupons.filter((c) => c.shopId === shop.id || c.sellerId === 'platform');

  return (
    <SellerShell subtitle="Promotions & Coupons">
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-medium">Promotions & Coupons</h1>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!code.trim()) return;
            await createCoupon({
              code,
              discountType,
              value: Number(value),
              minOrderAmount: Number(minOrderAmount),
              maxUses: Math.max(1, Number(maxUses)),
              expiresAt: new Date(`${expiresAt}T23:59:59.000Z`).toISOString(),
              active: true,
            });
            setCode('');
          }}
          className="bg-white border border-[#E6E2DC] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Coupon Code</label>
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="ATELIER15" className="w-full border border-[#E6E2DC] px-3 py-2 text-xs font-mono uppercase" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Type</label>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')} className="w-full border border-[#E6E2DC] px-3 py-2 text-xs bg-white">
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (BDT)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Value</label>
            <input type="number" min={1} value={value} onChange={(e) => setValue(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Min Spend</label>
            <input type="number" min={0} value={minOrderAmount} onChange={(e) => setMinOrderAmount(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Max Usage</label>
            <input type="number" min={1} value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className="w-full border border-[#E6E2DC] px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Expiry Date</label>
            <input type="date" required value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="w-full border border-[#E6E2DC] px-3 py-2 text-xs font-mono" />
          </div>
          <button type="submit" className="py-2 bg-[#202020] text-white text-xs font-medium">
            Create Coupon
          </button>
        </form>

        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Offer</th>
                <th className="py-3 px-4">Min Order</th>
                <th className="py-3 px-4">Usage</th>
                <th className="py-3 px-4">Expires</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {visible.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-mono font-medium">{c.code}</td>
                  <td className="py-3 px-4">{c.discountType === 'percentage' ? `${c.value}% off` : `${formatBDT(c.value)} off`}</td>
                  <td className="py-3 px-4 font-mono">{formatBDT(c.minOrderAmount)}</td>
                  <td className="py-3 px-4 font-mono">{c.usedCount} / {c.maxUses}</td>
                  <td className="py-3 px-4 text-[#77736D]">{formatDate(c.expiresAt)}</td>
                  <td className="py-3 px-4 text-right">
                    {c.sellerId !== 'platform' ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete coupon ${c.code}?`)) {
                            deleteCoupon(c.id);
                          }
                        }}
                        className="underline text-[#8C2D2D]"
                      >
                        Delete
                      </button>
                    ) : (
                      <span className="text-[#77736D]">Platform</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SellerShell>
  );
};

export const SellerStoreSettingsPage: React.FC = () => {
  const { activeShop, shops, updateShopSettings } = useVestra();
  const shop = activeShop ?? shops[0];
  const [form, setForm] = useState({
    name: shop?.name ?? '',
    description: shop?.description ?? '',
    city: shop?.city ?? '',
    contactEmail: shop?.contactEmail ?? '',
    contactPhone: shop?.contactPhone ?? '',
    policies: shop?.policies ?? '',
  });

  useEffect(() => {
    if (!shop) return;
    setForm({
      name: shop.name,
      description: shop.description,
      city: shop.city,
      contactEmail: shop.contactEmail,
      contactPhone: shop.contactPhone,
      policies: shop.policies,
    });
  }, [shop?.id]);

  return (
    <SellerShell subtitle="Store Settings">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateShopSettings(shop.id, form);
        }}
        className="max-w-2xl bg-white border border-[#E6E2DC] p-6 md:p-8 space-y-4"
      >
        <h1 className="font-display text-3xl font-medium">Storefront Settings</h1>
        <div>
          <label className="block text-xs font-medium mb-1">Shop Name</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Description</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">City</label>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Contact Phone</label>
            <input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Store Policies</label>
          <textarea rows={2} value={form.policies} onChange={(e) => setForm({ ...form, policies: e.target.value })} className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="px-6 py-2.5 bg-[#202020] text-white text-sm font-medium">
          Save Store Settings
        </button>
      </form>
    </SellerShell>
  );
};

export const SellerMessagesPage: React.FC = () => (
  <SellerShell subtitle="Customer Messages">
    <MessagesPage sellerMode />
  </SellerShell>
);
