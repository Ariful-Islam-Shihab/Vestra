import { Router } from 'express';
import { readDb, updateDb } from '../db/store.js';
import { requireAuth, requireRole, type AuthedRequest } from '../lib/auth.js';
import { canSellerTransitionOrder, makeId, safeTrim, slugify } from '../lib/format.js';
import type { FashionStyle, Gender, OrderStatus, Product } from '../types.js';

const router = Router();

// Any signed-in customer can apply to become a seller (requires admin ID verification!)
router.post('/apply', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const db = readDb();
  if (!db.settings.allowNewSellerApplications) {
    res.status(403).json({ error: 'New seller applications are temporarily paused.' });
    return;
  }

  const shopName = safeTrim(req.body?.shopName, 100);
  const shopCategory = safeTrim(req.body?.shopCategory, 60);
  const shopDescription = safeTrim(req.body?.shopDescription, 600);
  const businessAddress = safeTrim(req.body?.businessAddress, 240);
  const businessContact = safeTrim(req.body?.businessContact || req.body?.phone, 60);
  const nidReference = safeTrim(req.body?.nidReference, 80);
  const tradeLicenseReference = safeTrim(req.body?.tradeLicenseReference, 80);
  const authDocReference = safeTrim(req.body?.authDocReference, 80);
  const storefrontNote = safeTrim(req.body?.storefrontNote, 300);

  if (!shopName || !shopCategory || !nidReference || !tradeLicenseReference) {
    res.status(400).json({
      error: 'Shop name, category, NID reference, and Trade License reference are required.',
    });
    return;
  }

  const now = new Date().toISOString();
  const baseSlug = slugify(shopName) || `shop-${Date.now()}`;
  const slugExists = db.shops.some((s) => s.slug === baseSlug) || db.applications.some((a) => a.shopSlug === baseSlug);
  const shopSlug = slugExists ? `${baseSlug}-${Math.floor(Math.random() * 900 + 100)}` : baseSlug;

  const application = updateDb((data) => {
    const app = {
      id: makeId('app'),
      ownerId: uid,
      fullName: safeTrim(req.body?.fullName, 120) || req.user!.displayName,
      email: safeTrim(req.body?.email, 160) || req.user!.email,
      phone: safeTrim(req.body?.phone, 40) || businessContact,
      shopName,
      shopSlug,
      shopCategory,
      shopDescription,
      businessAddress,
      businessContact,
      nidReference,
      tradeLicenseReference,
      authDocReference: authDocReference || `DOC-${Date.now().toString(36).toUpperCase()}`,
      storefrontNote,
      status: 'pending' as const,
      history: [
        {
          status: 'pending' as const,
          note: 'Application submitted for admin ID verification.',
          at: now,
          actor: req.user!.displayName,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    data.applications.unshift(app);
    // Notify admins
    data.users
      .filter((u) => u.role === 'admin')
      .forEach((admin) => {
        data.notifications.unshift({
          id: makeId('notif'),
          userId: admin.uid,
          title: `New Seller Application: ${shopName}`,
          body: `${app.fullName} submitted NID (${nidReference}) for verification.`,
          type: 'application',
          link: `/admin/applications/${app.id}`,
          read: false,
          createdAt: now,
        });
      });
    return app;
  });

  res.status(201).json({ application });
});

router.get('/application', requireAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const mine = db.applications.filter((a) => a.ownerId === req.user!.uid);
  res.json({ applications: mine, latest: mine[0] ?? null });
});

// Helper to resolve the active shop for a seller (or admin override via query)
function resolveSellerShop(sellerId: string, role: string, requestedShopId?: string) {
  const db = readDb();
  if (role === 'admin' && requestedShopId) {
    return db.shops.find((s) => s.id === requestedShopId) ?? null;
  }
  return db.shops.find((s) => s.ownerId === sellerId) ?? (role === 'admin' ? db.shops[0] ?? null : null);
}

// --- Seller Product CRUD ---
router.get('/products', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const db = readDb();
  const shop = resolveSellerShop(req.user!.uid, req.user!.role, String(req.query.shopId ?? ''));
  if (!shop) {
    res.json({ products: [] });
    return;
  }
  res.json({ products: db.products.filter((p) => p.shopId === shop.id) });
});

router.post('/products', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const shop = resolveSellerShop(req.user!.uid, req.user!.role, req.body?.shopId);
  if (!shop) {
    res.status(403).json({ error: 'No approved shop found for your account.' });
    return;
  }
  if (shop.status !== 'active' && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Your shop is currently suspended.' });
    return;
  }

  const title = safeTrim(req.body?.title, 140);
  const price = Number(req.body?.price ?? 0);
  if (!title || price <= 0) {
    res.status(400).json({ error: 'Product title and positive price are required.' });
    return;
  }

  const now = new Date().toISOString();
  const product = updateDb((data) => {
    const prod: Product = {
      id: makeId('prod'),
      sellerId: shop.ownerId,
      shopId: shop.id,
      shopSlug: shop.slug,
      shopName: shop.name,
      title,
      description: safeTrim(req.body?.description, 1500),
      categorySlug: safeTrim(req.body?.categorySlug, 40) || 'womenswear',
      subcategory: safeTrim(req.body?.subcategory, 40) || 'Essentials',
      gender: (['men', 'women', 'kids', 'unisex'].includes(req.body?.gender) ? req.body.gender : 'unisex') as Gender,
      styles: Array.isArray(req.body?.styles) && req.body.styles.length ? (req.body.styles as FashionStyle[]) : ['minimalist'],
      colors: Array.isArray(req.body?.colors) && req.body.colors.length ? req.body.colors.map(String) : ['Black'],
      sizes: Array.isArray(req.body?.sizes) && req.body.sizes.length ? req.body.sizes.map(String) : ['S', 'M', 'L'],
      price,
      discountPrice: req.body?.discountPrice && Number(req.body.discountPrice) > 0 ? Number(req.body.discountPrice) : undefined,
      stock: Math.max(0, Number(req.body?.stock ?? 10)),
      images:
        Array.isArray(req.body?.images) && req.body.images.filter(Boolean).length
          ? req.body.images.filter(Boolean).map(String)
          : ['https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=85'],
      material: safeTrim(req.body?.material, 120) || 'Cotton Blend',
      sku: safeTrim(req.body?.sku, 60) || `SKU-${Date.now().toString(36).toUpperCase()}`,
      featured: Boolean(req.body?.featured),
      rating: 0,
      reviewCount: 0,
      viewsCount: 0,
      salesCount: 0,
      status: req.body?.status === 'draft' ? 'draft' : 'active',
      createdAt: now,
      updatedAt: now,
    };
    data.products.unshift(prod);
    return prod;
  });

  res.status(201).json({ product });
});

router.put('/products/:productId', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const { productId } = req.params;
  const updated = updateDb((data) => {
    const prod = data.products.find((p) => p.id === productId);
    if (!prod) return { error: 'Product not found.', status: 404 };
    if (prod.sellerId !== req.user!.uid && req.user!.role !== 'admin') {
      return { error: 'You can only edit your own products.', status: 403 };
    }
    const fields = ['title', 'description', 'categorySlug', 'subcategory', 'material', 'sku'] as const;
    for (const f of fields) {
      if (typeof req.body?.[f] === 'string') {
        prod[f] = safeTrim(req.body[f], 1500);
      }
    }
    if (['men', 'women', 'kids', 'unisex'].includes(req.body?.gender)) prod.gender = req.body.gender;
    if (Array.isArray(req.body?.styles)) prod.styles = req.body.styles;
    if (Array.isArray(req.body?.colors)) prod.colors = req.body.colors;
    if (Array.isArray(req.body?.sizes)) prod.sizes = req.body.sizes;
    if (Array.isArray(req.body?.images) && req.body.images.length) prod.images = req.body.images;
    if (typeof req.body?.price === 'number' && req.body.price > 0) prod.price = req.body.price;
    if (req.body?.discountPrice !== undefined) {
      prod.discountPrice = req.body.discountPrice > 0 ? Number(req.body.discountPrice) : undefined;
    }
    if (typeof req.body?.stock === 'number' && req.body.stock >= 0) {
      const prev = prod.stock;
      prod.stock = Math.floor(req.body.stock);
      if (prev !== prod.stock) {
        data.inventoryLogs.unshift({
          id: makeId('inv'),
          productId: prod.id,
          productTitle: prod.title,
          sellerId: prod.sellerId,
          previousStock: prev,
          newStock: prod.stock,
          delta: prod.stock - prev,
          reason: 'Seller manual update',
          createdAt: new Date().toISOString(),
        });
      }
    }
    if (['active', 'draft', 'archived'].includes(req.body?.status)) prod.status = req.body.status;
    if (typeof req.body?.featured === 'boolean') prod.featured = req.body.featured;
    prod.updatedAt = new Date().toISOString();
    return { product: prod };
  });

  if ('error' in updated) {
    res.status(updated.status ?? 400).json({ error: updated.error });
    return;
  }
  res.json(updated);
});

router.delete('/products/:productId', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const { productId } = req.params;
  const result = updateDb((data) => {
    const idx = data.products.findIndex((p) => p.id === productId);
    if (idx === -1) return { error: 'Product not found.', status: 404 };
    if (data.products[idx].sellerId !== req.user!.uid && req.user!.role !== 'admin') {
      return { error: 'You can only delete your own products.', status: 403 };
    }
    const [removed] = data.products.splice(idx, 1);
    return { deletedId: removed.id };
  });
  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Inventory adjustment ---
router.post('/inventory/adjust', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const productId = safeTrim(req.body?.productId, 80);
  const newStock = Math.max(0, Math.floor(Number(req.body?.newStock ?? 0)));
  const reason = safeTrim(req.body?.reason, 160) || 'Manual stock adjustment';

  const result = updateDb((data) => {
    const prod = data.products.find((p) => p.id === productId);
    if (!prod) return { error: 'Product not found.', status: 404 };
    if (prod.sellerId !== req.user!.uid && req.user!.role !== 'admin') {
      return { error: 'Forbidden.', status: 403 };
    }
    const previousStock = prod.stock;
    prod.stock = newStock;
    prod.updatedAt = new Date().toISOString();
    const log = {
      id: makeId('inv'),
      productId: prod.id,
      productTitle: prod.title,
      sellerId: prod.sellerId,
      previousStock,
      newStock,
      delta: newStock - previousStock,
      reason,
      createdAt: new Date().toISOString(),
    };
    data.inventoryLogs.unshift(log);
    return { product: prod, log };
  });

  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Seller Order Transitions ---
router.patch('/orders/:sellerOrderId/status', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const { sellerOrderId } = req.params;
  const nextStatus = safeTrim(req.body?.status, 40) as OrderStatus;
  const note = safeTrim(req.body?.note, 300);

  const result = updateDb((data) => {
    const so = data.sellerOrders.find((x) => x.id === sellerOrderId);
    if (!so) return { error: 'Seller order not found.', status: 404 };
    if (so.sellerId !== req.user!.uid && req.user!.role !== 'admin') {
      return { error: 'Forbidden.', status: 403 };
    }
    if (req.user!.role !== 'admin' && !canSellerTransitionOrder(so.status, nextStatus)) {
      return { error: `Invalid transition from ${so.status} to ${nextStatus}.`, status: 400 };
    }
    const now = new Date().toISOString();
    so.status = nextStatus;
    so.updatedAt = now;

    const parent = data.orders.find((o) => o.id === so.orderId);
    if (parent) {
      parent.status = nextStatus;
      if (nextStatus === 'delivered' && parent.paymentMethod === 'cod') {
        parent.paymentStatus = 'simulated_paid';
      }
      parent.timeline.push({
        status: nextStatus,
        location: so.shopName,
        note: note || `Status updated to ${nextStatus.replace(/_/g, ' ')}.`,
        timestamp: now,
      });
      parent.updatedAt = now;
      data.notifications.unshift({
        id: makeId('notif'),
        userId: parent.customerId,
        title: `Order ${parent.trackingId}: ${nextStatus.replace(/_/g, ' ')}`,
        body: `${so.shopName} updated your order status.`,
        type: 'order_update',
        link: `/orders/${parent.id}`,
        read: false,
        createdAt: now,
      });
    }
    return { sellerOrder: so };
  });

  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Seller Coupons ---
router.post('/coupons', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const shop = resolveSellerShop(req.user!.uid, req.user!.role);
  const code = safeTrim(req.body?.code, 30).toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'Coupon code is required.' });
    return;
  }
  const coupon = updateDb((data) => {
    const created = {
      id: makeId('cpn'),
      code,
      sellerId: req.user!.uid,
      shopId: shop?.id,
      shopName: shop?.name ?? 'All VESTRA Shops',
      discountType: req.body?.discountType === 'fixed' ? ('fixed' as const) : ('percentage' as const),
      value: Math.max(1, Number(req.body?.value ?? 10)),
      minOrderAmount: Math.max(0, Number(req.body?.minOrderAmount ?? 0)),
      maxUses: Math.max(1, Number(req.body?.maxUses ?? 100)),
      usedCount: 0,
      expiresAt: req.body?.expiresAt || new Date(Date.now() + 60 * 86400000).toISOString(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    data.coupons.unshift(created);
    return created;
  });
  res.status(201).json({ coupon });
});

router.patch('/coupons/:couponId', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const result = updateDb((data) => {
    const c = data.coupons.find((x) => x.id === req.params.couponId);
    if (!c) return { error: 'Coupon not found.', status: 404 };
    if (c.sellerId !== req.user!.uid && req.user!.role !== 'admin') {
      return { error: 'Forbidden.', status: 403 };
    }
    if (typeof req.body?.active === 'boolean') c.active = req.body.active;
    if (typeof req.body?.maxUses === 'number' && req.body.maxUses >= 1) c.maxUses = Math.floor(req.body.maxUses);
    if (typeof req.body?.expiresAt === 'string' && req.body.expiresAt.trim()) c.expiresAt = req.body.expiresAt.trim();
    return { coupon: c };
  });
  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

router.delete('/coupons/:couponId', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const result = updateDb((data) => {
    const idx = data.coupons.findIndex((x) => x.id === req.params.couponId);
    if (idx === -1) return { error: 'Coupon not found.', status: 404 };
    const coupon = data.coupons[idx];
    if (coupon.sellerId !== req.user!.uid && req.user!.role !== 'admin') {
      return { error: 'You can only delete your own coupons.', status: 403 };
    }
    data.coupons.splice(idx, 1);
    return { deletedId: coupon.id };
  });
  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Seller Store Settings ---
router.put('/shop', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const result = updateDb((data) => {
    const shop =
      req.user!.role === 'admin' && req.body?.shopId
        ? data.shops.find((s) => s.id === req.body.shopId)
        : data.shops.find((s) => s.ownerId === req.user!.uid);
    if (!shop) return { error: 'Shop not found.', status: 404 };
    if (typeof req.body?.name === 'string' && req.body.name.trim()) shop.name = safeTrim(req.body.name, 100);
    if (typeof req.body?.description === 'string') shop.description = safeTrim(req.body.description, 800);
    if (typeof req.body?.city === 'string') shop.city = safeTrim(req.body.city, 80);
    if (typeof req.body?.contactEmail === 'string') shop.contactEmail = safeTrim(req.body.contactEmail, 160);
    if (typeof req.body?.contactPhone === 'string') shop.contactPhone = safeTrim(req.body.contactPhone, 40);
    if (typeof req.body?.policies === 'string') shop.policies = safeTrim(req.body.policies, 600);
    if (typeof req.body?.bannerUrl === 'string' && req.body.bannerUrl.trim()) shop.bannerUrl = safeTrim(req.body.bannerUrl, 500);
    shop.updatedAt = new Date().toISOString();
    return { shop };
  });
  if ('error' in result) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// --- Seller Analytics ---
router.get('/analytics', requireRole('seller', 'admin'), (req: AuthedRequest, res) => {
  const db = readDb();
  const shop = resolveSellerShop(req.user!.uid, req.user!.role, String(req.query.shopId ?? ''));
  if (!shop) {
    res.json({ error: 'No shop found.' });
    return;
  }
  const products = db.products.filter((p) => p.shopId === shop.id);
  const sellerOrders = db.sellerOrders.filter(
    (so) => so.shopId === shop.id && so.status !== 'cancelled' && so.status !== 'refunded'
  );
  const netRevenue = sellerOrders.reduce((s, o) => s + o.netTotal, 0);
  const totalOrders = sellerOrders.length;
  const totalUnitsSold = sellerOrders.reduce((s, o) => s + o.itemsCount, 0);
  const totalViews = products.reduce((s, p) => s + p.viewsCount, 0);
  const averageOrderValue = totalOrders > 0 ? Math.round(netRevenue / totalOrders) : 0;
  const conversionRate = totalViews > 0 ? Number(((totalOrders / totalViews) * 100).toFixed(2)) : 0;

  const topProducts = [...products]
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      title: p.title,
      sales: p.salesCount,
      revenue: p.salesCount * (p.discountPrice ?? p.price),
      stock: p.stock,
      views: p.viewsCount,
    }));

  const lowStockProducts = products
    .filter((p) => p.status === 'active' && p.stock <= 5)
    .map((p) => ({ id: p.id, title: p.title, stock: p.stock }));

  res.json({
    shop: { id: shop.id, name: shop.name, slug: shop.slug },
    metrics: {
      netRevenue,
      totalOrders,
      totalUnitsSold,
      totalViews,
      averageOrderValue,
      conversionRate,
      activeProducts: products.filter((p) => p.status === 'active').length,
      topProducts,
      lowStockProducts,
    },
  });
});

export default router;
