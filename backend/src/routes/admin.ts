import { Router } from 'express';
import { readDb, updateDb } from '../db/store.js';
import { requireRole, revokeAllUserSessions, sanitizeUser, type AuthedRequest } from '../lib/auth.js';
import { makeId, safeTrim, slugify } from '../lib/format.js';
import type { ApplicationStatus, OrderStatus } from '../types.js';

const router = Router();

// Every single route in this router requires role === 'admin'
router.use(requireRole('admin'));

// Complete platform overview & reporting snapshot
router.get('/overview', (_req, res) => {
  const db = readDb();
  const validOrders = db.orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
  const gmv = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const commissionEarned = Math.round((gmv * db.settings.commissionRatePercent) / 100);

  const revenueByShop = db.shops.map((shop) => {
    const sos = db.sellerOrders.filter(
      (so) => so.shopId === shop.id && so.status !== 'cancelled' && so.status !== 'refunded'
    );
    return {
      shopId: shop.id,
      shopName: shop.name,
      status: shop.status,
      orders: sos.length,
      revenue: sos.reduce((s, so) => s + so.netTotal, 0),
      products: db.products.filter((p) => p.shopId === shop.id && p.status === 'active').length,
    };
  });

  const ordersByStatus: Record<string, number> = {};
  for (const o of db.orders) {
    ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1;
  }

  const reportsByStatus: Record<string, number> = { open: 0, reviewing: 0, resolved: 0, dismissed: 0 };
  for (const r of db.reports) {
    reportsByStatus[r.status] = (reportsByStatus[r.status] ?? 0) + 1;
  }

  res.json({
    summary: {
      totalUsers: db.users.length,
      activeUsers: db.users.filter((u) => u.accountStatus === 'active').length,
      suspendedUsers: db.users.filter((u) => u.accountStatus === 'suspended').length,
      totalShops: db.shops.length,
      activeShops: db.shops.filter((s) => s.status === 'active').length,
      suspendedShops: db.shops.filter((s) => s.status === 'suspended').length,
      pendingApplications: db.applications.filter((a) => a.status === 'pending' || a.status === 'under_review').length,
      totalProducts: db.products.length,
      activeProducts: db.products.filter((p) => p.status === 'active').length,
      totalOrders: db.orders.length,
      gmv,
      commissionEarned,
      openReports: reportsByStatus.open,
    },
    revenueByShop,
    ordersByStatus,
    reportsByStatus,
  });
});

// --- Seller Application ID Verification & Approval ---
router.post('/applications/:applicationId/review', (req: AuthedRequest, res) => {
  const { applicationId } = req.params;
  const status = safeTrim(req.body?.status, 30) as ApplicationStatus;
  const notes = safeTrim(req.body?.notes, 600);

  const allowed: ApplicationStatus[] = ['under_review', 'approved', 'rejected', 'requires_info', 'suspended'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid application status.' });
    return;
  }

  const result = updateDb((data) => {
    const app = data.applications.find((a) => a.id === applicationId);
    if (!app) return { error: 'Application not found.', status: 404 };
    const now = new Date().toISOString();

    app.status = status;
    app.reviewNotes = notes;
    app.updatedAt = now;
    app.history.push({
      status,
      note: notes || `Status updated to ${status.replace(/_/g, ' ')}.`,
      at: now,
      actor: req.user!.email,
    });

    let createdShop = null;
    if (status === 'approved') {
      // Promote user role to seller & ensure active
      const owner = data.users.find((u) => u.uid === app.ownerId);
      if (owner && owner.role === 'customer') {
        owner.role = 'seller';
        owner.accountStatus = 'active';
        owner.updatedAt = now;
      }

      // Create or reactivate shop
      const existingShop = data.shops.find((s) => s.ownerId === app.ownerId || s.slug === app.shopSlug);
      if (existingShop) {
        existingShop.status = 'active';
        existingShop.updatedAt = now;
        createdShop = existingShop;
      } else {
        createdShop = {
          id: makeId('shop'),
          ownerId: app.ownerId,
          slug: app.shopSlug,
          name: app.shopName,
          description: app.shopDescription || `${app.shopName} verified storefront on VESTRA.`,
          category: app.shopCategory,
          city: app.businessAddress.split(',').pop()?.trim() || 'Dhaka',
          contactEmail: app.email,
          contactPhone: app.businessContact || app.phone,
          policies: 'Standard 7-day size exchange on unworn items.',
          bannerUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85',
          status: 'active' as const,
          rating: 5.0,
          reviewCount: 0,
          featured: false,
          createdAt: now,
          updatedAt: now,
        };
        data.shops.unshift(createdShop);
      }
    } else if (status === 'suspended') {
      const shop = data.shops.find((s) => s.ownerId === app.ownerId);
      if (shop) {
        shop.status = 'suspended';
        shop.updatedAt = now;
      }
    }

    data.notifications.unshift({
      id: makeId('notif'),
      userId: app.ownerId,
      title: `Seller Application ${status.replace(/_/g, ' ')}`,
      body: notes || `Your application for ${app.shopName} is now ${status.replace(/_/g, ' ')}.`,
      type: 'application',
      link: status === 'approved' ? '/seller/dashboard' : '/seller/application-status',
      read: false,
      createdAt: now,
    });

    data.auditLogs.unshift({
      id: makeId('audit'),
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: `APPLICATION_${status.toUpperCase()}`,
      targetType: 'application',
      targetId: app.id,
      notes: notes || `Reviewed NID ${app.nidReference} / TL ${app.tradeLicenseReference}`,
      createdAt: now,
    });

    return { application: app, shop: createdShop };
  });

  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Users Management (Suspend / Reactivate) ---
router.get('/users', (_req, res) => {
  const db = readDb();
  res.json({ users: db.users.map(sanitizeUser) });
});

router.patch('/users/:userId/status', (req: AuthedRequest, res) => {
  const { userId } = req.params;
  const accountStatus = req.body?.status === 'suspended' ? 'suspended' : 'active';
  const reason = safeTrim(req.body?.reason, 300);

  if (userId === req.user!.uid && accountStatus === 'suspended') {
    res.status(400).json({ error: 'Administrators cannot suspend their own account.' });
    return;
  }

  const result = updateDb((data) => {
    const user = data.users.find((u) => u.uid === userId);
    if (!user) return { error: 'User not found.', status: 404 };
    const now = new Date().toISOString();
    user.accountStatus = accountStatus;
    user.suspensionReason = accountStatus === 'suspended' ? reason || 'Suspended by administrator.' : undefined;
    user.updatedAt = now;

    // If suspending a shop owner, also suspend their shop automatically
    if (accountStatus === 'suspended' && user.role === 'seller') {
      const shop = data.shops.find((s) => s.ownerId === userId);
      if (shop) {
        shop.status = 'suspended';
        shop.updatedAt = now;
      }
    }

    data.auditLogs.unshift({
      id: makeId('audit'),
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: accountStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      targetType: 'user',
      targetId: userId,
      notes: reason || `Account set to ${accountStatus}`,
      createdAt: now,
    });

    return { user: sanitizeUser(user) };
  });

  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }

  // Immediately invalidate all active sessions if suspended
  if (accountStatus === 'suspended') {
    revokeAllUserSessions(userId);
  }

  res.json(result);
});

// --- Shops Management ---
router.patch('/shops/:shopId/status', (req: AuthedRequest, res) => {
  const { shopId } = req.params;
  const status = req.body?.status === 'suspended' ? 'suspended' : 'active';
  const note = safeTrim(req.body?.note, 300);

  const result = updateDb((data) => {
    const shop = data.shops.find((s) => s.id === shopId);
    if (!shop) return { error: 'Shop not found.', status: 404 };
    const now = new Date().toISOString();
    shop.status = status;
    shop.updatedAt = now;
    data.auditLogs.unshift({
      id: makeId('audit'),
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: status === 'suspended' ? 'SHOP_SUSPENDED' : 'SHOP_ACTIVATED',
      targetType: 'shop',
      targetId: shop.id,
      notes: note || `Shop "${shop.name}" set to ${status}`,
      createdAt: now,
    });
    return { shop };
  });

  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Products Moderation ---
router.patch('/products/:productId/status', (req: AuthedRequest, res) => {
  const { productId } = req.params;
  const status = safeTrim(req.body?.status, 20) as 'active' | 'draft' | 'archived' | 'removed';
  const result = updateDb((data) => {
    const prod = data.products.find((p) => p.id === productId);
    if (!prod) return { error: 'Product not found.', status: 404 };
    prod.status = status;
    prod.updatedAt = new Date().toISOString();
    data.auditLogs.unshift({
      id: makeId('audit'),
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: 'PRODUCT_STATUS_UPDATED',
      targetType: 'product',
      targetId: prod.id,
      notes: `Set "${prod.title}" to ${status}`,
      createdAt: new Date().toISOString(),
    });
    return { product: prod };
  });
  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Orders Management ---
router.patch('/orders/:orderId/status', (req: AuthedRequest, res) => {
  const { orderId } = req.params;
  const status = safeTrim(req.body?.status, 40) as OrderStatus;
  const note = safeTrim(req.body?.note, 300);

  const result = updateDb((data) => {
    const order = data.orders.find((o) => o.id === orderId);
    if (!order) return { error: 'Order not found.', status: 404 };
    const now = new Date().toISOString();
    order.status = status;
    order.timeline.push({
      status,
      location: 'Admin Console',
      note: note || `Admin updated order to ${status.replace(/_/g, ' ')}.`,
      timestamp: now,
    });
    order.updatedAt = now;
    data.sellerOrders
      .filter((so) => so.orderId === orderId)
      .forEach((so) => {
        so.status = status;
        so.updatedAt = now;
      });
    data.auditLogs.unshift({
      id: makeId('audit'),
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: 'ORDER_STATUS_OVERRIDE',
      targetType: 'order',
      targetId: orderId,
      notes: note || `Order ${order.trackingId} -> ${status}`,
      createdAt: now,
    });
    return { order };
  });
  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Categories CRUD ---
router.post('/categories', (req: AuthedRequest, res) => {
  const name = safeTrim(req.body?.name, 80);
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = slugify(req.body?.slug || name);
  const cat = updateDb((data) => {
    const item = {
      slug,
      name,
      description: safeTrim(req.body?.description, 300),
      featured: Boolean(req.body?.featured),
      imageUrl: safeTrim(req.body?.imageUrl, 500) || 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85',
    };
    const idx = data.categories.findIndex((c) => c.slug === slug);
    if (idx !== -1) data.categories[idx] = item;
    else data.categories.push(item);
    return item;
  });
  res.status(201).json({ category: cat });
});

// --- Reports & Disputes Resolution ---
router.get('/reports', (_req, res) => {
  const db = readDb();
  res.json({ reports: db.reports });
});

router.patch('/reports/:reportId', (req: AuthedRequest, res) => {
  const { reportId } = req.params;
  const status = safeTrim(req.body?.status, 20) as 'open' | 'reviewing' | 'resolved' | 'dismissed';
  const resolutionNote = safeTrim(req.body?.resolutionNote, 600);

  const result = updateDb((data) => {
    const rep = data.reports.find((r) => r.id === reportId);
    if (!rep) return { error: 'Report not found.', status: 404 };
    const now = new Date().toISOString();
    rep.status = status;
    rep.resolutionNote = resolutionNote;
    rep.updatedAt = now;

    data.notifications.unshift({
      id: makeId('notif'),
      userId: rep.reporterId,
      title: `Report ${status}: ${rep.targetLabel}`,
      body: resolutionNote || `Your report has been marked as ${status}.`,
      type: 'system',
      link: '/notifications',
      read: false,
      createdAt: now,
    });

    data.auditLogs.unshift({
      id: makeId('audit'),
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: `REPORT_${status.toUpperCase()}`,
      targetType: 'report',
      targetId: reportId,
      notes: resolutionNote || `${rep.targetType}:${rep.targetLabel}`,
      createdAt: now,
    });

    return { report: rep };
  });

  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Platform Settings ---
router.put('/settings', (req: AuthedRequest, res) => {
  const settings = updateDb((data) => {
    const now = new Date().toISOString();
    if (typeof req.body?.platformName === 'string') data.settings.platformName = safeTrim(req.body.platformName, 100);
    if (typeof req.body?.supportEmail === 'string') data.settings.supportEmail = safeTrim(req.body.supportEmail, 160);
    if (typeof req.body?.freeShippingThreshold === 'number') data.settings.freeShippingThreshold = Math.max(0, req.body.freeShippingThreshold);
    if (typeof req.body?.standardShippingFee === 'number') data.settings.standardShippingFee = Math.max(0, req.body.standardShippingFee);
    if (typeof req.body?.commissionRatePercent === 'number') data.settings.commissionRatePercent = Math.max(0, Math.min(50, req.body.commissionRatePercent));
    if (typeof req.body?.allowNewSellerApplications === 'boolean') data.settings.allowNewSellerApplications = req.body.allowNewSellerApplications;
    data.settings.updatedAt = now;
    data.auditLogs.unshift({
      id: makeId('audit'),
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: 'SETTINGS_UPDATED',
      targetType: 'settings',
      targetId: 'platform',
      notes: 'Updated platform configuration.',
      createdAt: now,
    });
    return data.settings;
  });
  res.json({ settings });
});

// --- Audit Logs ---
router.get('/audit-logs', (_req, res) => {
  const db = readDb();
  res.json({ auditLogs: db.auditLogs });
});

export default router;
