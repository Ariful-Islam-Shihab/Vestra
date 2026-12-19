import { Router } from 'express';
import { readDb, updateDb } from '../db/store.js';
import { requireAuth, type AuthedRequest } from '../lib/auth.js';
import { generateTrackingId, getEffectivePrice, makeId, safeTrim } from '../lib/format.js';
import type { CartItem, OrderItemSnapshot, SellerOrder } from '../types.js';

const router = Router();

// --- Cart ---
router.get('/cart', requireAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  res.json({ cart: db.cartByUser[req.user!.uid] ?? [] });
});

router.post('/cart', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const productId = safeTrim(req.body?.productId, 80);
  const size = safeTrim(req.body?.size, 30) || 'M';
  const color = safeTrim(req.body?.color, 40) || 'Default';
  const quantity = Math.max(1, Math.min(20, Number(req.body?.quantity ?? 1)));

  const db = readDb();
  const product = db.products.find((p) => p.id === productId && p.status === 'active');
  if (!product) {
    res.status(404).json({ error: 'Product not available.' });
    return;
  }
  if (product.stock <= 0) {
    res.status(400).json({ error: 'Product is out of stock.' });
    return;
  }

  const cart = updateDb((data) => {
    const list = data.cartByUser[uid] ?? [];
    const key = `${productId}_${size}_${color}`;
    const existing = list.find((item) => item.id === key);
    const unitPrice = getEffectivePrice(product);
    if (existing) {
      existing.quantity = Math.min(product.stock, existing.quantity + quantity);
      existing.maxStock = product.stock;
      existing.unitPrice = unitPrice;
    } else {
      const newItem: CartItem = {
        id: key,
        productId: product.id,
        sellerId: product.sellerId,
        shopId: product.shopId,
        shopName: product.shopName,
        shopSlug: product.shopSlug,
        title: product.title,
        image: product.images[0] ?? '',
        size,
        color,
        unitPrice,
        quantity: Math.min(product.stock, quantity),
        maxStock: product.stock,
      };
      list.push(newItem);
    }
    data.cartByUser[uid] = list;
    data.interactions.push({
      id: makeId('int'),
      userId: uid,
      productId: product.id,
      eventType: 'cart',
      categorySlug: product.categorySlug,
      createdAt: new Date().toISOString(),
    });
    return list;
  });

  res.json({ cart });
});

router.patch('/cart/:itemId', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const { itemId } = req.params;
  const hasQty = req.body?.quantity !== undefined;
  const nextQty = hasQty ? Number(req.body.quantity) : undefined;
  const nextSize = typeof req.body?.size === 'string' && req.body.size.trim() ? safeTrim(req.body.size, 30) : undefined;
  const nextColor = typeof req.body?.color === 'string' && req.body.color.trim() ? safeTrim(req.body.color, 40) : undefined;

  const cart = updateDb((data) => {
    let list = data.cartByUser[uid] ?? [];
    if (hasQty && (nextQty ?? 0) <= 0) {
      list = list.filter((i) => i.id !== itemId);
    } else {
      const idx = list.findIndex((i) => i.id === itemId);
      if (idx !== -1) {
        const target = list[idx];
        const qty = nextQty !== undefined ? Math.min(target.maxStock, nextQty) : target.quantity;
        const size = nextSize ?? target.size;
        const color = nextColor ?? target.color;
        const newKey = `${target.productId}_${size}_${color}`;

        if (newKey !== target.id) {
          const mergeIdx = list.findIndex((i, iIdx) => i.id === newKey && iIdx !== idx);
          if (mergeIdx !== -1) {
            list[mergeIdx].quantity = Math.min(list[mergeIdx].maxStock, list[mergeIdx].quantity + qty);
            list.splice(idx, 1);
          } else {
            target.id = newKey;
            target.size = size;
            target.color = color;
            target.quantity = qty;
          }
        } else {
          target.quantity = qty;
        }
      }
    }
    data.cartByUser[uid] = list;
    return list;
  });
  res.json({ cart });
});

router.delete('/cart', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  updateDb((data) => {
    data.cartByUser[uid] = [];
  });
  res.json({ cart: [] });
});

// --- Wishlist ---
router.post('/wishlist/toggle', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const productId = safeTrim(req.body?.productId, 80);
  if (!productId) {
    res.status(400).json({ error: 'productId required.' });
    return;
  }

  const result = updateDb((data) => {
    const list = data.wishlistByUser[uid] ?? [];
    const exists = list.includes(productId);
    data.wishlistByUser[uid] = exists ? list.filter((id) => id !== productId) : [productId, ...list];
    const prod = data.products.find((p) => p.id === productId);
    if (!exists && prod) {
      data.interactions.push({
        id: makeId('int'),
        userId: uid,
        productId,
        eventType: 'wishlist',
        categorySlug: prod.categorySlug,
        createdAt: new Date().toISOString(),
      });
    }
    return { wishlist: data.wishlistByUser[uid], added: !exists };
  });
  res.json(result);
});

// --- Preferences & Interactions ---
router.put('/preferences', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const now = new Date().toISOString();
  const prefs = updateDb((data) => {
    const next = {
      userId: uid,
      categories: Array.isArray(req.body?.categories) ? req.body.categories.slice(0, 10).map(String) : [],
      styles: Array.isArray(req.body?.styles) ? req.body.styles.slice(0, 8) : [],
      colors: Array.isArray(req.body?.colors) ? req.body.colors.slice(0, 10).map(String) : [],
      minBudget: Number(req.body?.minBudget ?? 0),
      maxBudget: Number(req.body?.maxBudget ?? 10000),
      sizes: Array.isArray(req.body?.sizes) ? req.body.sizes.slice(0, 10).map(String) : [],
      preferredShops: Array.isArray(req.body?.preferredShops) ? req.body.preferredShops.slice(0, 10).map(String) : [],
      naturalLanguagePrompt: safeTrim(req.body?.naturalLanguagePrompt, 400) || undefined,
      onboardingCompleted: true,
      updatedAt: now,
    };
    data.preferencesByUser[uid] = next;
    return next;
  });
  res.json({ preferences: prefs });
});

router.post('/interactions', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const productId = safeTrim(req.body?.productId, 80);
  const eventType = safeTrim(req.body?.eventType, 30);
  const section = safeTrim(req.body?.section, 80) || undefined;
  if (!productId || !eventType) {
    res.status(400).json({ error: 'productId and eventType are required.' });
    return;
  }

  updateDb((data) => {
    const prod = data.products.find((p) => p.id === productId);
    data.interactions.push({
      id: makeId('int'),
      userId: uid,
      productId,
      eventType: eventType as 'view',
      categorySlug: prod?.categorySlug ?? 'general',
      section,
      createdAt: new Date().toISOString(),
    });
    if (eventType === 'dislike' || eventType === 'click_rec') {
      data.recommendationEvents.push({
        id: makeId('rec'),
        userId: uid,
        productId,
        section: section ?? 'Recommended For You',
        eventType: eventType === 'dislike' ? 'dismiss' : 'click',
        createdAt: new Date().toISOString(),
      });
    }
  });
  res.json({ ok: true });
});

// --- Coupons ---
router.post('/coupons/validate', requireAuth, (req: AuthedRequest, res) => {
  const code = safeTrim(req.body?.code, 40).toUpperCase();
  const subtotal = Number(req.body?.subtotal ?? 0);
  const db = readDb();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon code not found or inactive.' });
    return;
  }
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'This coupon has expired.' });
    return;
  }
  if (coupon.usedCount >= coupon.maxUses) {
    res.status(400).json({ error: 'This coupon has reached its usage limit.' });
    return;
  }
  if (subtotal < coupon.minOrderAmount) {
    res.status(400).json({
      error: `Minimum order amount of ৳${coupon.minOrderAmount.toLocaleString('en-US')} required.`,
    });
    return;
  }
  const discountAmount =
    coupon.discountType === 'percentage'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(subtotal, coupon.value);

  res.json({ coupon, discountAmount });
});

// --- Orders ---
router.post('/orders', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const fullName = safeTrim(req.body?.fullName || req.body?.customerName, 120) || req.user!.displayName;
  const phone = safeTrim(req.body?.phone || req.body?.customerPhone, 40);
  const shippingAddress = safeTrim(req.body?.shippingAddress || req.body?.address, 300);
  const city = safeTrim(req.body?.city, 80);
  const postalCode = safeTrim(req.body?.postalCode, 20);
  const deliveryInstructions = safeTrim(req.body?.deliveryInstructions, 300);
  const paymentMethod = req.body?.paymentMethod === 'simulated_online' ? 'simulated_online' : 'cod';
  const couponCode = safeTrim(req.body?.couponCode, 40).toUpperCase() || undefined;
  const explicitItems = Array.isArray(req.body?.items) ? req.body.items : null;

  if (!phone || !shippingAddress || !city) {
    res.status(400).json({ error: 'Phone, shipping address, and city are required.' });
    return;
  }

  try {
    const result = updateDb((data) => {
      const sourceItems: { productId: string; size: string; color: string; quantity: number }[] =
        explicitItems && explicitItems.length > 0
          ? explicitItems
          : (data.cartByUser[uid] ?? []).map((c) => ({
              productId: c.productId,
              size: c.size,
              color: c.color,
              quantity: c.quantity,
            }));

      if (sourceItems.length === 0) {
        throw new Error('Your shopping bag is empty.');
      }

      const snapshots: OrderItemSnapshot[] = [];
      let subtotal = 0;

      for (const reqItem of sourceItems) {
        const prod = data.products.find((p) => p.id === reqItem.productId && p.status === 'active');
        if (!prod) throw new Error(`Product ${reqItem.productId} is no longer available.`);
        const qty = Math.max(1, Number(reqItem.quantity ?? 1));
        if (prod.stock < qty) {
          throw new Error(`Insufficient stock for "${prod.title}" (${prod.stock} left).`);
        }
        const unitPrice = getEffectivePrice(prod);
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;

        // Deduct stock & bump salesCount
        const prevStock = prod.stock;
        prod.stock -= qty;
        prod.salesCount += qty;
        data.inventoryLogs.unshift({
          id: makeId('inv'),
          productId: prod.id,
          productTitle: prod.title,
          sellerId: prod.sellerId,
          previousStock: prevStock,
          newStock: prod.stock,
          delta: -qty,
          reason: 'Order placed',
          createdAt: new Date().toISOString(),
        });

        snapshots.push({
          productId: prod.id,
          title: prod.title,
          image: prod.images[0] ?? '',
          shopId: prod.shopId,
          shopName: prod.shopName,
          sellerId: prod.sellerId,
          size: reqItem.size || prod.sizes[0] || 'M',
          color: reqItem.color || prod.colors[0] || 'Default',
          quantity: qty,
          unitPrice,
          lineTotal,
        });

        data.interactions.push({
          id: makeId('int'),
          userId: uid,
          productId: prod.id,
          eventType: 'purchase',
          categorySlug: prod.categorySlug,
          createdAt: new Date().toISOString(),
        });
      }

      let discountAmount = 0;
      if (couponCode) {
        const coupon = data.coupons.find((c) => c.code.toUpperCase() === couponCode && c.active);
        if (coupon && subtotal >= coupon.minOrderAmount && coupon.usedCount < coupon.maxUses) {
          discountAmount =
            coupon.discountType === 'percentage'
              ? Math.round((subtotal * coupon.value) / 100)
              : Math.min(subtotal, coupon.value);
          coupon.usedCount += 1;
        }
      }

      const shippingCost = subtotal >= data.settings.freeShippingThreshold ? 0 : data.settings.standardShippingFee;
      const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);
      const now = new Date().toISOString();
      const orderId = makeId('ord');
      const trackingId = generateTrackingId();

      const newOrder = {
        id: orderId,
        customerId: uid,
        customerName: fullName,
        customerPhone: phone,
        shippingAddress,
        city,
        postalCode,
        deliveryInstructions,
        trackingId,
        status: 'order_placed' as const,
        paymentMethod: paymentMethod as 'cod' | 'simulated_online',
        paymentStatus: paymentMethod === 'simulated_online' ? ('simulated_paid' as const) : ('pending' as const),
        subtotal,
        discountAmount,
        shippingCost,
        totalAmount,
        couponCode,
        items: snapshots,
        itemsCount: snapshots.reduce((s, i) => s + i.quantity, 0),
        timeline: [
          {
            status: 'order_placed' as const,
            location: 'Online Checkout',
            note: `Order placed via ${paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}.`,
            timestamp: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      data.orders.unshift(newOrder);

      // Split into per-seller sub-orders
      const bySeller = new Map<string, OrderItemSnapshot[]>();
      for (const item of snapshots) {
        const arr = bySeller.get(item.sellerId) ?? [];
        arr.push(item);
        bySeller.set(item.sellerId, arr);
      }

      const createdSellerOrders: SellerOrder[] = [];
      for (const [sellerId, items] of bySeller.entries()) {
        const shopSubtotal = items.reduce((s, i) => s + i.lineTotal, 0);
        const share = subtotal > 0 ? shopSubtotal / subtotal : 0;
        const shopDiscount = Math.round(discountAmount * share);
        const so: SellerOrder = {
          id: makeId('so'),
          orderId,
          customerId: uid,
          customerName: fullName,
          sellerId,
          shopId: items[0].shopId,
          shopName: items[0].shopName,
          trackingId,
          status: 'order_placed',
          subtotal: shopSubtotal,
          discountAmount: shopDiscount,
          refundAmount: 0,
          netTotal: Math.max(0, shopSubtotal - shopDiscount),
          itemsCount: items.reduce((s, i) => s + i.quantity, 0),
          items,
          createdAt: now,
          updatedAt: now,
        };
        data.sellerOrders.unshift(so);
        createdSellerOrders.push(so);
        data.notifications.unshift({
          id: makeId('notif'),
          userId: sellerId,
          title: `New Order ${trackingId}`,
          body: `${fullName} ordered ${so.itemsCount} item(s) worth ৳${so.netTotal.toLocaleString('en-US')}.`,
          type: 'order_update',
          link: '/seller/orders',
          read: false,
          createdAt: now,
        });
      }

      data.notifications.unshift({
        id: makeId('notif'),
        userId: uid,
        title: `Order Confirmed: ${trackingId}`,
        body: `Your order of ৳${totalAmount.toLocaleString('en-US')} has been placed successfully.`,
        type: 'order_update',
        link: `/orders/${orderId}`,
        read: false,
        createdAt: now,
      });

      // Clear cart
      data.cartByUser[uid] = [];

      return { order: newOrder, sellerOrders: createdSellerOrders };
    });

    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Order placement failed.' });
  }
});

router.get('/orders', requireAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const list = req.user!.role === 'admin' ? db.orders : db.orders.filter((o) => o.customerId === req.user!.uid);
  res.json({ orders: list });
});

router.get('/orders/:orderId', requireAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const order = db.orders.find((o) => o.id === req.params.orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (order.customerId !== req.user!.uid && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  res.json({ order });
});

// Customer confirms order received OR requests cancellation/return
router.patch('/orders/:orderId/action', requireAuth, (req: AuthedRequest, res) => {
  const { orderId } = req.params;
  const action = safeTrim(req.body?.action, 40);
  const note = safeTrim(req.body?.note, 300);
  const uid = req.user!.uid;

  const updated = updateDb((data) => {
    const order = data.orders.find((o) => o.id === orderId);
    if (!order) return { error: 'Order not found.', status: 404 };
    if (order.customerId !== uid && req.user!.role !== 'admin') return { error: 'Forbidden.', status: 403 };

    const now = new Date().toISOString();
    if (action === 'confirm_received') {
      order.status = 'delivered';
      if (order.paymentMethod === 'cod') order.paymentStatus = 'simulated_paid';
      order.timeline.push({
        status: 'delivered',
        location: order.city,
        note: note || 'Customer confirmed receipt of order.',
        timestamp: now,
      });
    } else if (action === 'cancel') {
      if (!['order_placed', 'confirmed'].includes(order.status)) {
        return { error: 'Order cannot be cancelled after processing has begun.', status: 400 };
      }
      order.status = 'cancelled';
      order.timeline.push({
        status: 'cancelled',
        location: 'Customer Portal',
        note: note || 'Cancelled by customer.',
        timestamp: now,
      });
    } else if (action === 'request_return') {
      if (order.status !== 'delivered') {
        return { error: 'Returns can only be requested for delivered orders.', status: 400 };
      }
      order.status = 'return_requested';
      order.timeline.push({
        status: 'return_requested',
        location: 'Customer Portal',
        note: note || 'Return requested by customer.',
        timestamp: now,
      });
    } else {
      return { error: 'Invalid order action.', status: 400 };
    }

    order.updatedAt = now;
    data.sellerOrders
      .filter((so) => so.orderId === orderId)
      .forEach((so) => {
        so.status = order.status;
        so.updatedAt = now;
      });
    return { order };
  });

  if ('error' in updated) {
    res.status(updated.status ?? 400).json({ error: updated.error });
    return;
  }
  res.json(updated);
});

// --- Reviews ---
router.post('/reviews', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const productId = safeTrim(req.body?.productId, 80);
  const orderId = safeTrim(req.body?.orderId, 80);
  const rating = Math.max(1, Math.min(5, Number(req.body?.rating ?? 5)));
  const comment = safeTrim(req.body?.comment, 800);

  if (!productId || !comment) {
    res.status(400).json({ error: 'Product and review comment are required.' });
    return;
  }

  const review = updateDb((data) => {
    const prod = data.products.find((p) => p.id === productId);
    if (!prod) return null;
    const hasBought = data.orders.some(
      (o) => o.customerId === uid && o.items.some((i) => i.productId === productId)
    );
    const rev = {
      id: makeId('rev'),
      productId,
      shopId: prod.shopId,
      authorId: uid,
      authorName: req.user!.displayName,
      orderId: orderId || 'direct',
      rating,
      comment,
      verifiedPurchase: hasBought,
      createdAt: new Date().toISOString(),
    };
    data.reviews.unshift(rev);
    const prodRevs = data.reviews.filter((r) => r.productId === productId);
    prod.reviewCount = prodRevs.length;
    prod.rating = Number((prodRevs.reduce((s, r) => s + r.rating, 0) / prodRevs.length).toFixed(2));
    return rev;
  });

  if (!review) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.status(201).json({ review });
});

// --- Reports / Disputes (from Customer, Seller, or any authenticated end) ---
router.post('/reports', requireAuth, (req: AuthedRequest, res) => {
  const targetType = safeTrim(req.body?.targetType, 20) as 'product' | 'shop' | 'order' | 'review' | 'user';
  const targetId = safeTrim(req.body?.targetId, 120);
  const targetLabel = safeTrim(req.body?.targetLabel, 160) || targetId;
  const reason = safeTrim(req.body?.reason, 120);
  const details = safeTrim(req.body?.details, 1000);

  if (!targetType || !targetId || !reason) {
    res.status(400).json({ error: 'targetType, targetId, and reason are required.' });
    return;
  }

  const now = new Date().toISOString();
  const report = updateDb((data) => {
    const item = {
      id: makeId('rep'),
      reporterId: req.user!.uid,
      reporterName: req.user!.displayName,
      targetType,
      targetId,
      targetLabel,
      reason,
      details,
      status: 'open' as const,
      createdAt: now,
      updatedAt: now,
    };
    data.reports.unshift(item);
    // Notify all admins
    data.users
      .filter((u) => u.role === 'admin')
      .forEach((admin) => {
        data.notifications.unshift({
          id: makeId('notif'),
          userId: admin.uid,
          title: `New ${targetType} report: ${reason}`,
          body: `${req.user!.displayName} reported ${targetLabel}.`,
          type: 'system',
          link: '/admin/reports',
          read: false,
          createdAt: now,
        });
      });
    return item;
  });

  res.status(201).json({ report });
});

// --- Messaging (with real-time polling endpoint) ---
router.get('/conversations', requireAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const uid = req.user!.uid;
  const conversations =
    req.user!.role === 'admin'
      ? db.conversations
      : db.conversations.filter((c) => c.customerId === uid || c.sellerId === uid);
  const convIds = new Set(conversations.map((c) => c.id));
  const messages = db.messages.filter((m) => convIds.has(m.conversationId));
  res.json({ conversations, messages });
});

router.post('/conversations', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const shopId = safeTrim(req.body?.shopId, 80);
  const productId = safeTrim(req.body?.productId, 80) || undefined;
  const orderId = safeTrim(req.body?.orderId, 80) || undefined;

  const conv = updateDb((data) => {
    const shop = data.shops.find((s) => s.id === shopId);
    if (!shop) return null;
    const existing = data.conversations.find(
      (c) => c.customerId === uid && c.shopId === shop.id && (!productId || c.productId === productId)
    );
    if (existing) return existing;
    const prod = productId ? data.products.find((p) => p.id === productId) : undefined;
    const now = new Date().toISOString();
    const created = {
      id: makeId('conv'),
      customerId: uid,
      customerName: req.user!.displayName,
      sellerId: shop.ownerId,
      shopId: shop.id,
      shopName: shop.name,
      productId,
      productTitle: prod?.title,
      orderId,
      lastMessage: 'Conversation started',
      unreadByCustomer: false,
      unreadBySeller: true,
      createdAt: now,
      updatedAt: now,
    };
    data.conversations.unshift(created);
    return created;
  });

  if (!conv) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }
  res.status(201).json({ conversation: conv });
});

router.post('/conversations/:convId/messages', requireAuth, (req: AuthedRequest, res) => {
  const { convId } = req.params;
  const body = safeTrim(req.body?.body, 1200);
  if (!body) {
    res.status(400).json({ error: 'Message body is required.' });
    return;
  }

  const msg = updateDb((data) => {
    const conv = data.conversations.find((c) => c.id === convId);
    if (!conv) return null;
    if (
      conv.customerId !== req.user!.uid &&
      conv.sellerId !== req.user!.uid &&
      req.user!.role !== 'admin'
    ) {
      return 'FORBIDDEN' as const;
    }
    const now = new Date().toISOString();
    const isSeller = req.user!.uid === conv.sellerId;
    const created = {
      id: makeId('msg'),
      conversationId: convId,
      senderId: req.user!.uid,
      senderRole: req.user!.role,
      senderName: isSeller ? conv.shopName : req.user!.displayName,
      body,
      createdAt: now,
    };
    data.messages.push(created);
    conv.lastMessage = body;
    conv.updatedAt = now;
    if (isSeller) {
      conv.unreadByCustomer = true;
      conv.unreadBySeller = false;
    } else {
      conv.unreadBySeller = true;
      conv.unreadByCustomer = false;
    }
    return created;
  });

  if (msg === null) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  if (msg === 'FORBIDDEN') {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  res.status(201).json({ message: msg });
});

// --- Notifications ---
router.post('/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  updateDb((data) => {
    data.notifications
      .filter((n) => n.userId === uid)
      .forEach((n) => {
        n.read = true;
      });
  });
  res.json({ ok: true });
});

export default router;
