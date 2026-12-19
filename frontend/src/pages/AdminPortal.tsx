import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  ClipboardCheck,
  Database,
  Flag,
  FolderTree,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldAlert,
  Shirt,
  Store,
  Users,
} from 'lucide-react';
import { useVestra } from '../context/VestraContext';
import { DashboardShell, type SidebarItem } from '../components/DashboardShell';
import { computeRecommendationMetrics } from '../lib/recommendation';
import { APPLICATION_STATUS_LABELS, formatBDT, formatDate, formatDateTime, ORDER_STATUS_LABELS } from '../lib/format';

const AdminShell: React.FC<{ subtitle: string; children: React.ReactNode }> = ({
  subtitle,
  children,
}) => {
  const { currentUser, applications, reports } = useVestra();
  const isAdmin = currentUser?.role === 'admin';
  const pendingApps = applications.filter(
    (a) => a.status === 'pending' || a.status === 'under_review'
  ).length;
  const openReports = reports.filter((r) => r.status === 'open').length;

  const items: SidebarItem[] = [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/applications', label: 'Applications', icon: ClipboardCheck, badge: pendingApps },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/shops', label: 'Shops', icon: Store },
    { to: '/admin/products', label: 'Products', icon: Shirt },
    { to: '/admin/orders', label: 'Orders', icon: Database },
    { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    { to: '/admin/analytics', label: 'Analytics & AI Eval', icon: BarChart3 },
    { to: '/admin/reports', label: 'Disputes & Reports', icon: Flag, badge: openReports },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <DashboardShell portalLabel="Admin Control Panel" subtitle={subtitle} items={items}>
      {!isAdmin ? (
        <div className="bg-white border border-[#E6E2DC] p-10 max-w-xl mx-auto mt-10 text-center space-y-4">
          <ShieldAlert className="w-8 h-8 text-[#8C2D2D] mx-auto stroke-[1.4]" />
          <h1 className="font-display text-3xl font-medium">Protected Administrator Portal</h1>
          <p className="text-sm text-[#5F5B56] leading-relaxed">
            Public administrator registration is disabled. Sign in with the provisioned admin account or use the evaluation sandbox preview on the sign-in page.
          </p>
          <Link to="/login" className="inline-block px-6 py-2.5 bg-[#202020] text-white text-xs font-medium">
            Go to Sign In
          </Link>
        </div>
      ) : (
        children
      )}
    </DashboardShell>
  );
};

export const AdminDashboardPage: React.FC = () => {
  const { usersDirectory, shops, applications, products, orders, recommendationEvents } = useVestra();

  const platformSales = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
        .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );

  const recMetrics = useMemo(
    () =>
      computeRecommendationMetrics(
        recommendationEvents,
        products.filter((p) => p.status === 'active').length
      ),
    [recommendationEvents, products]
  );

  const pendingApps = applications.filter((a) => a.status === 'pending' || a.status === 'under_review');

  return (
    <AdminShell subtitle="Platform Overview">
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-4xl font-medium">Marketplace Administration</h1>
          <p className="text-sm text-[#5F5B56]">
            Live operational overview calculated directly from platform records.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Platform Sales', formatBDT(platformSales), `${orders.length} total orders`],
            ['Approved Shops', String(shops.filter((s) => s.status === 'active').length), `${pendingApps.length} applications pending`],
            ['Active Products', String(products.filter((p) => p.status === 'active').length), 'Across all shops'],
            ['Directory Accounts', String(usersDirectory.length), 'Customers & sellers'],
          ].map(([label, val, sub]) => (
            <div key={label} className="bg-white border border-[#E6E2DC] p-5">
              <p className="text-xs text-[#77736D]">{label}</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1.5">{val}</p>
              <p className="text-[11px] text-[#77736D] mt-1">{sub}</p>
            </div>
          ))}
        </div>

        {/* AI Recommendation Evaluation Snapshot */}
        <div className="bg-white border border-[#E6E2DC] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-medium">VESTRA Intelligence Evaluation</h2>
            <Link to="/admin/analytics" className="text-xs underline text-[#8C7355]">
              View full analytics
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs">
            {[
              ['Impressions', recMetrics.impressions],
              ['Click-Through Rate', `${recMetrics.ctr}%`],
              ['Add-to-Cart Rate', `${recMetrics.addToCartRate}%`],
              ['Catalog Coverage', `${recMetrics.coverage}%`],
              ['Attributed Purchases', recMetrics.purchases],
            ].map(([label, v]) => (
              <div key={String(label)} className="border-t border-[#E6E2DC] pt-3">
                <p className="text-[#77736D]">{label}</p>
                <p className="font-mono text-lg font-medium tabular-nums mt-1">{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Seller Queue */}
        <div className="bg-white border border-[#E6E2DC] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-medium">Pending Seller Applications</h2>
            <Link to="/admin/applications" className="text-xs underline text-[#8C7355]">Review all</Link>
          </div>
          <div className="divide-y divide-[#E6E2DC]">
            {pendingApps.length === 0 ? (
              <p className="text-sm text-[#77736D] py-4">No applications currently awaiting review.</p>
            ) : (
              pendingApps.map((app) => (
                <div key={app.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-medium text-sm text-[#202020]">{app.shopName}</p>
                    <p className="text-[#77736D]">{app.fullName} · {app.shopCategory}</p>
                  </div>
                  <Link
                    to={`/admin/applications/${app.id}`}
                    className="px-3.5 py-1.5 border border-[#202020] text-[#202020] hover:bg-[#202020] hover:text-white transition-colors"
                  >
                    Inspect
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminApplicationsPage: React.FC = () => {
  const { applications } = useVestra();
  return (
    <AdminShell subtitle="Seller Verification">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-medium">Seller Applications</h1>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Shop</th>
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {applications.map((app) => (
                <tr key={app.id}>
                  <td className="py-3 px-4 font-medium text-[#202020]">{app.shopName}</td>
                  <td className="py-3 px-4">{app.fullName}</td>
                  <td className="py-3 px-4 text-[#5F5B56]">{app.shopCategory}</td>
                  <td className="py-3 px-4 font-mono text-[#77736D]">{formatDate(app.createdAt)}</td>
                  <td className="py-3 px-4 text-[#8C7355] font-medium">{APPLICATION_STATUS_LABELS[app.status]}</td>
                  <td className="py-3 px-4 text-right">
                    <Link to={`/admin/applications/${app.id}`} className="underline text-[#202020]">
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminApplicationDetailPage: React.FC = () => {
  const { applicationId } = useParams<{ applicationId: string }>();
  const { applications, reviewSellerApplication } = useVestra();
  const app = applications.find((a) => a.id === applicationId);
  const [notes, setNotes] = useState(app?.reviewNotes ?? '');

  useEffect(() => {
    setNotes(app?.reviewNotes ?? '');
  }, [app?.id, app?.reviewNotes]);

  if (!app) {
    return (
      <AdminShell subtitle="Application Detail">
        <p className="text-sm">Application not found.</p>
      </AdminShell>
    );
  }

  return (
    <AdminShell subtitle={`Verify ${app.shopName}`}>
      <div className="max-w-3xl space-y-6">
        <div className="border-b border-[#E6E2DC] pb-4 flex items-end justify-between">
          <div>
            <p className="text-xs text-[#77736D]">Application ID: <span className="font-mono">{app.id}</span></p>
            <h1 className="font-display text-4xl font-medium">{app.shopName}</h1>
          </div>
          <span className="text-sm font-medium text-[#8C7355]">{APPLICATION_STATUS_LABELS[app.status]}</span>
        </div>

        <div className="bg-white border border-[#E6E2DC] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div><span className="text-[#77736D] block">Applicant</span><strong>{app.fullName}</strong></div>
          <div><span className="text-[#77736D] block">Email</span><strong>{app.email}</strong></div>
          <div><span className="text-[#77736D] block">Phone</span><strong>{app.phone}</strong></div>
          <div><span className="text-[#77736D] block">Category</span><strong>{app.shopCategory}</strong></div>
          <div className="sm:col-span-2"><span className="text-[#77736D] block">Business Address</span><strong>{app.businessAddress}</strong></div>
          <div className="sm:col-span-2"><span className="text-[#77736D] block">Description</span><p className="mt-0.5 text-[#202020]">{app.shopDescription}</p></div>
        </div>

        <div className="bg-white border border-[#E6E2DC] p-6 space-y-2 text-xs">
          <h2 className="font-display text-2xl font-medium mb-2">Protected Verification Documents</h2>
          <p><strong>NID / Identity Ref:</strong> <span className="font-mono">{app.nidReference}</span></p>
          <p><strong>Trade License Ref:</strong> <span className="font-mono">{app.tradeLicenseReference}</span></p>
          <p><strong>Ownership / Auth Doc:</strong> <span className="font-mono">{app.authDocReference}</span></p>
        </div>

        <div className="bg-white border border-[#E6E2DC] p-6 space-y-4">
          <label htmlFor="adm-notes" className="block text-xs font-medium">Review Notes</label>
          <textarea id="adm-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border border-[#E6E2DC] p-3 text-sm" placeholder="Document verification remarks..." />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => reviewSellerApplication(app.id, 'approved', notes || 'Verified and approved for storefront activation.')}
              className="px-5 py-2.5 bg-[#2F5E41] text-white text-xs font-medium"
            >
              Approve & Activate Shop
            </button>
            <button
              type="button"
              onClick={() => reviewSellerApplication(app.id, 'requires_info', notes || 'Additional documentation requested.')}
              className="px-5 py-2.5 border border-[#8A5A1A] text-[#8A5A1A] text-xs font-medium"
            >
              Request More Info
            </button>
            <button
              type="button"
              onClick={() => reviewSellerApplication(app.id, 'rejected', notes || 'Application did not meet verification requirements.')}
              className="px-5 py-2.5 border border-[#8C2D2D] text-[#8C2D2D] text-xs font-medium"
            >
              Reject Application
            </button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminUsersPage: React.FC = () => {
  const { usersDirectory, toggleUserSuspension } = useVestra();
  const [search, setSearch] = useState('');
  const filtered = usersDirectory.filter((u) =>
    `${u.displayName} ${u.email} ${u.role}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminShell subtitle="User Management">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="font-display text-4xl font-medium">User Directory</h1>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search accounts..." className="border border-[#E6E2DC] bg-white px-3 py-2 text-xs w-64" />
        </div>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {filtered.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 px-4 font-medium">{u.displayName}</td>
                  <td className="py-3 px-4 text-[#5F5B56]">{u.email}</td>
                  <td className="py-3 px-4 capitalize">{u.role}</td>
                  <td className={`py-3 px-4 capitalize ${u.accountStatus === 'suspended' ? 'text-[#8C2D2D]' : 'text-[#2F5E41]'}`}>{u.accountStatus}</td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => toggleUserSuspension(u.uid)} className="underline text-[#5F5B56] hover:text-[#202020]">
                      {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminShopsPage: React.FC = () => {
  const { shops, products, toggleShopSuspension } = useVestra();
  return (
    <AdminShell subtitle="Shop Management">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-medium">Registered Shops</h1>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Shop</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4 text-right">Listings</th>
                <th className="py-3 px-4 text-right">Rating</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {shops.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-medium">
                    <Link to={`/shop/${s.slug}`} className="hover:text-[#8C7355]">{s.name}</Link>
                  </td>
                  <td className="py-3 px-4 text-[#5F5B56]">{s.city}</td>
                  <td className="py-3 px-4 text-right font-mono">{products.filter((p) => p.shopId === s.id).length}</td>
                  <td className="py-3 px-4 text-right font-mono">{s.rating.toFixed(1)}</td>
                  <td className={`py-3 px-4 capitalize ${s.status === 'suspended' ? 'text-[#8C2D2D]' : 'text-[#2F5E41]'}`}>{s.status}</td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => toggleShopSuspension(s.id)} className="underline text-[#5F5B56]">
                      {s.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminProductsPage: React.FC = () => {
  const { products, archiveProduct } = useVestra();
  return (
    <AdminShell subtitle="Product Moderation">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-medium">Product Moderation ({products.length})</h1>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Shop</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {products.slice(0, 35).map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-medium">{p.title}</td>
                  <td className="py-3 px-4 text-[#5F5B56]">{p.shopName}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatBDT(p.discountPrice ?? p.price)}</td>
                  <td className="py-3 px-4 capitalize">{p.status}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => archiveProduct(p.id, p.status === 'active' ? 'removed' : 'active')}
                      className="underline text-[#8C2D2D]"
                    >
                      {p.status === 'active' ? 'Disable' : 'Restore'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminOrdersPage: React.FC = () => {
  const { orders } = useVestra();
  return (
    <AdminShell subtitle="All Platform Orders">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-medium">Platform Orders ({orders.length})</h1>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Tracking</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-mono">{o.trackingId}</td>
                  <td className="py-3 px-4">{o.customerName}</td>
                  <td className="py-3 px-4 text-[#5F5B56]">{o.paymentMethod === 'cod' ? 'COD' : 'Simulated Online'}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatBDT(o.totalAmount)}</td>
                  <td className="py-3 px-4 text-[#8C7355]">{ORDER_STATUS_LABELS[o.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminCategoriesPage: React.FC = () => {
  const { categories, addCategory } = useVestra();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  return (
    <AdminShell subtitle="Category Management">
      <div className="space-y-8 max-w-3xl">
        <h1 className="font-display text-4xl font-medium">Marketplace Categories</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addCategory(name, desc);
            setName('');
            setDesc('');
          }}
          className="bg-white border border-[#E6E2DC] p-6 space-y-3"
        >
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Short editorial description" className="w-full border border-[#E6E2DC] px-3 py-2 text-sm" />
          <button type="submit" className="px-5 py-2 bg-[#202020] text-white text-xs font-medium">Add Category</button>
        </form>
        <div className="bg-white border border-[#E6E2DC] divide-y divide-[#E6E2DC]">
          {categories.map((c) => (
            <div key={c.slug} className="p-4 flex justify-between text-sm">
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-[#77736D]">{c.description}</p>
              </div>
              <span className="font-mono text-xs text-[#77736D]">{c.slug}</span>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminAnalyticsPage: React.FC = () => {
  const { orders, products, shops, recommendationEvents } = useVestra();
  const shopRevenue = useMemo(
    () =>
      shops.map((s) => ({
        name: s.name,
        revenue: Math.round(
          orders
            .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
            .flatMap((o) => o.items)
            .filter((it) => it.shopId === s.id)
            .reduce((sum, it) => sum + it.lineTotal, 0)
        ),
      })),
    [shops, orders]
  );

  const recMetrics = useMemo(
    () =>
      computeRecommendationMetrics(
        recommendationEvents,
        products.filter((p) => p.status === 'active').length
      ),
    [recommendationEvents, products]
  );

  return (
    <AdminShell subtitle="Platform Analytics & Recommendation Evaluation">
      <div className="space-y-8">
        <h1 className="font-display text-4xl font-medium">Analytics & AI Evaluation</h1>

        <div className="bg-white border border-[#E6E2DC] p-6">
          <h2 className="font-display text-2xl font-medium mb-4">Revenue by Atelier (BDT)</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shopRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2DC" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#77736D' }} />
                <YAxis tick={{ fontSize: 11, fill: '#77736D' }} />
                <Tooltip formatter={(v) => formatBDT(Number(v ?? 0))} />
                <Bar dataKey="revenue" fill="#202020" maxBarSize={64} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E6E2DC] p-6 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-medium">Recommendation System Evaluation</h2>
            <p className="text-xs text-[#5F5B56] mt-1">
              Calculated strictly from recorded impression, click, add-to-cart, and purchase events.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs tabular-nums">
            {[
              ['Total Impressions', recMetrics.impressions],
              ['Total Clicks', recMetrics.clicks],
              ['CTR', `${recMetrics.ctr}%`],
              ['Add-to-Cart Rate', `${recMetrics.addToCartRate}%`],
              ['Purchase Rate', `${recMetrics.purchaseRate}%`],
              ['Catalog Coverage', `${recMetrics.coverage}% (${recMetrics.uniqueRecommendedProducts}/${recMetrics.totalCatalogProducts})`],
              ['New User CTR', `${recMetrics.newUserCtr}%`],
              ['Returning User CTR', `${recMetrics.returningUserCtr}%`],
            ].map(([label, val]) => (
              <div key={String(label)} className="border border-[#E6E2DC] p-4 bg-[#FAF9F6]">
                <p className="text-[#77736D]">{label}</p>
                <p className="font-mono text-xl font-medium mt-1">{val}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminReportsPage: React.FC = () => {
  const { reports, resolveReport } = useVestra();
  return (
    <AdminShell subtitle="Disputes & Reports">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-medium">Disputes & Moderation Queue</h1>
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r.id} className="bg-white border border-[#E6E2DC] p-6 space-y-3 text-xs">
              <div className="flex justify-between items-baseline">
                <p className="font-medium text-sm text-[#202020]">{r.targetLabel} — {r.reason}</p>
                <span className="capitalize text-[#8C7355] font-medium">{r.status}</span>
              </div>
              <p className="text-[#5F5B56]">{r.details}</p>
              <p className="text-[#77736D]">Reported by {r.reporterName} · {formatDate(r.createdAt)}</p>
              {r.status === 'open' && (
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => resolveReport(r.id, 'resolved', 'Resolved by trust & safety admin.')} className="px-4 py-1.5 bg-[#202020] text-white">
                    Mark Resolved
                  </button>
                  <button type="button" onClick={() => resolveReport(r.id, 'dismissed', 'No policy violation found.')} className="px-4 py-1.5 border border-[#E6E2DC]">
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminAuditLogsPage: React.FC = () => {
  const { auditLogs } = useVestra();
  return (
    <AdminShell subtitle="Audit Logs">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-medium">Administrative Audit Trail</h1>
        <div className="bg-white border border-[#E6E2DC] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E6E2DC] text-[#77736D]">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DC]">
              {auditLogs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-mono text-[#77736D] whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                  <td className="py-3 px-4 font-mono font-medium">{l.action}</td>
                  <td className="py-3 px-4">{l.targetType} / {l.targetId}</td>
                  <td className="py-3 px-4 text-[#5F5B56]">{l.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const { syncSeedToFirestore } = useVestra();
  const [syncResult, setSyncResult] = useState('');

  return (
    <AdminShell subtitle="Platform Settings">
      <div className="max-w-2xl space-y-6">
        <h1 className="font-display text-4xl font-medium">Platform Configuration</h1>
        <div className="bg-white border border-[#E6E2DC] p-6 space-y-4">
          <h2 className="font-display text-2xl font-medium">Firestore Core Seed Sync</h2>
          <p className="text-xs text-[#5F5B56] leading-relaxed">
            Syncs the 6 core approved shop storefronts and a sentinel record into Cloud Firestore once (guarded against duplicate runs to protect daily quota).
          </p>
          <button
            type="button"
            onClick={async () => {
              const msg = await syncSeedToFirestore();
              setSyncResult(msg);
            }}
            className="px-5 py-2.5 bg-[#202020] text-white text-xs font-medium"
          >
            Sync Core Seed to Firestore
          </button>
          {syncResult && <p className="text-xs text-[#8C7355]">{syncResult}</p>}
        </div>
      </div>
    </AdminShell>
  );
};
