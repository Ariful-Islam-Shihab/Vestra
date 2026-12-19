import { Router } from 'express';
import { readDb, updateDb } from '../db/store.js';
import { optionalAuth, sanitizeUser, type AuthedRequest } from '../lib/auth.js';
import { getEffectivePrice } from '../lib/format.js';
import { scoreProductsForUser } from '../lib/recommendation.js';

const router = Router();

// Full bootstrap payload for initial frontend load
router.get('/bootstrap', optionalAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const user = req.user ?? null;

  const activeShopIds = new Set(db.shops.filter((s) => s.status === 'active').map((s) => s.id));

  // Public sees active shops & products (admins/sellers see all relevant records)
  const visibleShops =
    user?.role === 'admin'
      ? db.shops
      : db.shops.filter((s) => s.status === 'active' || (user && s.ownerId === user.uid));

  const visibleProducts =
    user?.role === 'admin'
      ? db.products
      : db.products.filter(
          (p) =>
            (p.status === 'active' && activeShopIds.has(p.shopId)) ||
            (user && p.sellerId === user.uid)
        );

  const userOrders = user
    ? user.role === 'admin'
      ? db.orders
      : db.orders.filter((o) => o.customerId === user.uid)
    : [];

  const sellerOrders = user
    ? user.role === 'admin'
      ? db.sellerOrders
      : db.sellerOrders.filter((so) => so.sellerId === user.uid)
    : [];

  const applications = user
    ? user.role === 'admin'
      ? db.applications
      : db.applications.filter((a) => a.ownerId === user.uid)
    : [];

  const conversations = user
    ? user.role === 'admin'
      ? db.conversations
      : db.conversations.filter((c) => c.customerId === user.uid || c.sellerId === user.uid)
    : [];

  const convIds = new Set(conversations.map((c) => c.id));
  const messages = user ? db.messages.filter((m) => convIds.has(m.conversationId)) : [];

  const notifications = user
    ? db.notifications.filter((n) => n.userId === user.uid)
    : [];

  const reports = user
    ? user.role === 'admin'
      ? db.reports
      : db.reports.filter((r) => r.reporterId === user.uid)
    : [];

  const coupons = user?.role === 'admin'
    ? db.coupons
    : user?.role === 'seller'
    ? db.coupons.filter((c) => c.sellerId === user.uid || c.sellerId === 'platform')
    : db.coupons.filter((c) => c.active);

  const prefs = user ? db.preferencesByUser[user.uid] ?? null : null;
  const userWishlist = user ? db.wishlistByUser[user.uid] ?? [] : [];
  const userInteractions = user ? db.interactions.filter((i) => i.userId === user.uid) : [];

  const recommendations = scoreProductsForUser(
    visibleProducts.filter((p) => p.status === 'active' && activeShopIds.has(p.shopId)),
    prefs,
    userInteractions,
    userWishlist
  ).slice(0, 24);

  res.json({
    user,
    shops: visibleShops,
    categories: db.categories,
    products: visibleProducts,
    reviews: db.reviews,
    coupons,
    orders: userOrders,
    sellerOrders,
    applications,
    conversations,
    messages,
    notifications,
    reports,
    cart: user ? db.cartByUser[user.uid] ?? [] : [],
    wishlist: userWishlist,
    recentlyViewed: user ? db.recentlyViewedByUser[user.uid] ?? [] : [],
    preferences: prefs,
    recommendations,
    interactions: user?.role === 'admin' ? db.interactions : userInteractions,
    recommendationEvents:
      user?.role === 'admin'
        ? db.recommendationEvents
        : user
        ? db.recommendationEvents.filter((e) => e.userId === user.uid)
        : [],
    auditLogs: user?.role === 'admin' ? db.auditLogs : [],
    inventoryLogs:
      user?.role === 'admin'
        ? db.inventoryLogs
        : user?.role === 'seller'
        ? db.inventoryLogs.filter((l) => l.sellerId === user.uid)
        : [],
    usersDirectory: user?.role === 'admin' ? db.users.map(sanitizeUser) : [],
    settings: db.settings,
  });
});

// Search & filter products
router.get('/products', optionalAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const activeShopIds = new Set(db.shops.filter((s) => s.status === 'active').map((s) => s.id));
  const q = String(req.query.q ?? '').trim().toLowerCase();
  const category = String(req.query.category ?? '').trim();
  const gender = String(req.query.gender ?? '').trim();
  const shopSlug = String(req.query.shop ?? '').trim();
  const color = String(req.query.color ?? '').trim();
  const minPrice = Number(req.query.minPrice ?? 0);
  const maxPrice = Number(req.query.maxPrice ?? 0);
  const sort = String(req.query.sort ?? 'popular');

  let list = db.products.filter((p) => p.status === 'active' && activeShopIds.has(p.shopId));

  if (category && category !== 'all') {
    list = list.filter((p) => p.categorySlug === category);
  }
  if (gender && gender !== 'all') {
    list = list.filter((p) => p.gender === gender);
  }
  if (shopSlug && shopSlug !== 'all') {
    list = list.filter((p) => p.shopSlug === shopSlug);
  }
  if (color && color !== 'all') {
    list = list.filter((p) => p.colors.some((c) => c.toLowerCase() === color.toLowerCase()));
  }
  if (minPrice > 0) {
    list = list.filter((p) => getEffectivePrice(p) >= minPrice);
  }
  if (maxPrice > 0) {
    list = list.filter((p) => getEffectivePrice(p) <= maxPrice);
  }
  if (q) {
    list = list.filter((p) => {
      const hay = `${p.title} ${p.description} ${p.shopName} ${p.categorySlug} ${p.subcategory} ${p.styles.join(' ')} ${p.colors.join(' ')} ${p.material}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });
  }

  list.sort((a, b) => {
    if (sort === 'price_asc') return getEffectivePrice(a) - getEffectivePrice(b);
    if (sort === 'price_desc') return getEffectivePrice(b) - getEffectivePrice(a);
    if (sort === 'rating') return b.rating - a.rating;
    if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
    return b.salesCount - a.salesCount;
  });

  res.json({ products: list, total: list.length });
});

router.get('/products/:productId', optionalAuth, (req: AuthedRequest, res) => {
  const { productId } = req.params;
  const db = readDb();
  const product = db.products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  // Increment view count asynchronously
  updateDb((data) => {
    const p = data.products.find((x) => x.id === productId);
    if (p) p.viewsCount += 1;
    if (req.user) {
      const list = data.recentlyViewedByUser[req.user.uid] ?? [];
      data.recentlyViewedByUser[req.user.uid] = [productId, ...list.filter((id) => id !== productId)].slice(0, 12);
    }
  });

  const shop = db.shops.find((s) => s.id === product.shopId) ?? null;
  const reviews = db.reviews.filter((r) => r.productId === productId);
  res.json({ product, shop, reviews });
});

// Search & browse shops
router.get('/shops', optionalAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const q = String(req.query.q ?? '').trim().toLowerCase();
  const category = String(req.query.category ?? '').trim().toLowerCase();

  let list = req.user?.role === 'admin' ? db.shops : db.shops.filter((s) => s.status === 'active');

  if (category && category !== 'all') {
    list = list.filter((s) => s.category.toLowerCase().includes(category));
  }
  if (q) {
    list = list.filter((s) => {
      const hay = `${s.name} ${s.slug} ${s.category} ${s.city} ${s.description}`.toLowerCase();
      return hay.includes(q);
    });
  }

  const enriched = list.map((shop) => {
    const shopProducts = db.products.filter((p) => p.shopId === shop.id && p.status === 'active');
    return {
      ...shop,
      productCount: shopProducts.length,
      previewImages: shopProducts.slice(0, 3).map((p) => p.images[0]).filter(Boolean),
    };
  });

  res.json({ shops: enriched, total: enriched.length });
});

router.get('/shops/:shopSlug', optionalAuth, (req: AuthedRequest, res) => {
  const { shopSlug } = req.params;
  const db = readDb();
  const shop = db.shops.find((s) => s.slug === shopSlug);
  if (!shop || (shop.status !== 'active' && req.user?.role !== 'admin' && req.user?.uid !== shop.ownerId)) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }
  const products = db.products.filter((p) => p.shopId === shop.id && p.status === 'active');
  res.json({ shop, products });
});

router.get('/categories', (_req, res) => {
  const db = readDb();
  res.json({ categories: db.categories });
});

router.get('/recommendations', optionalAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const activeShopIds = new Set(db.shops.filter((s) => s.status === 'active').map((s) => s.id));
  const pool = db.products.filter((p) => p.status === 'active' && activeShopIds.has(p.shopId));
  const user = req.user;
  const prefs = user ? db.preferencesByUser[user.uid] : null;
  const interactions = user ? db.interactions.filter((i) => i.userId === user.uid) : [];
  const wishlist = user ? db.wishlistByUser[user.uid] ?? [] : [];
  const ranked = scoreProductsForUser(pool, prefs, interactions, wishlist);
  res.json({ recommendations: ranked.slice(0, 20) });
});

export default router;
