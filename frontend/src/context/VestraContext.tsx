import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../lib/api';
import { getEffectivePrice } from '../lib/format';
import { scoreProductsForUser } from '../lib/recommendation';
import type {
  ApplicationStatus,
  AuditLog,
  CartItem,
  Category,
  ChatMessage,
  Conversation,
  Coupon,
  InventoryLog,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  RecommendationEvent,
  RecommendationEventType,
  ReportItem,
  Review,
  ScoredRecommendation,
  SellerApplication,
  SellerOrder,
  Shop,
  UserInteraction,
  UserPreferences,
  UserProfile,
} from '../types/vestra';

export type DemoPersonaKey = 'customer_minimal' | 'customer_street' | 'seller_soraia' | 'admin_demo';

export interface CheckoutPayload {
  fullName?: string;
  phone?: string;
  address?: string;
  customerName?: string;
  customerPhone?: string;
  shippingAddress?: string;
  city: string;
  postalCode: string;
  deliveryInstructions?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}

interface BootstrapResponse {
  user: UserProfile | null;
  shops: Shop[];
  categories: Category[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  orders: Order[];
  sellerOrders: SellerOrder[];
  applications: SellerApplication[];
  conversations: Conversation[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  reports: ReportItem[];
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  preferences: UserPreferences | null;
  recommendations: ScoredRecommendation[];
  interactions: UserInteraction[];
  recommendationEvents: RecommendationEvent[];
  auditLogs: AuditLog[];
  inventoryLogs: InventoryLog[];
  usersDirectory: UserProfile[];
}

export interface VestraContextValue {
  authReady: boolean;
  firebaseUser: null;
  currentUser: UserProfile | null;
  isDemoSession: boolean;
  activeShop: Shop | null;
  myApplication: SellerApplication | null;
  lastSubmittedAppId: string | null;
  sessionGuestOrderIds: string[];
  refreshState: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<UserProfile>;
  registerCustomerEmail: (name: string, email: string, password: string, phone?: string) => Promise<UserProfile>;
  resetPassword: (email: string) => Promise<void>;
  switchDemoPersona: (persona: DemoPersonaKey | null) => void;
  logout: () => Promise<void>;
  updateCurrentProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'addresses'>>) => Promise<void>;

  toast: string | null;
  showToast: (msg: string) => void;

  shops: Shop[];
  categories: Category[];
  products: Product[];
  applications: SellerApplication[];
  orders: Order[];
  sellerOrders: SellerOrder[];
  reviews: Review[];
  coupons: Coupon[];
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  currentPreferences: UserPreferences | null;
  interactions: UserInteraction[];
  recommendationEvents: RecommendationEvent[];
  conversations: Conversation[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  reports: ReportItem[];
  auditLogs: AuditLog[];
  inventoryLogs: InventoryLog[];
  usersDirectory: UserProfile[];
  recommendations: ScoredRecommendation[];

  addToCart: (product: Product, size: string, color: string, quantity?: number, fromRecommendation?: boolean) => void;
  updateCartQty: (itemId: string, qty: number) => void;
  updateCartVariant: (itemId: string, updates: { size?: string; color?: string; quantity?: number }) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  recordProductView: (productId: string) => void;
  recordRecommendationEvent: (productId: string, section: string, eventType: RecommendationEventType) => void;
  dislikeRecommendation: (productId: string) => void;
  savePreferences: (prefs: Omit<UserPreferences, 'userId' | 'updatedAt'>) => Promise<void>;
  validateCoupon: (code: string, subtotal: number) => { valid: boolean; coupon?: Coupon; discount: number; message: string };
  placeOrder: (payload: CheckoutPayload) => Promise<Order>;
  updateOrderStatusBySeller: (sellerOrderId: string, nextStatus: OrderStatus, note?: string) => Promise<void>;
  requestCustomerOrderAction: (orderId: string, nextStatus: 'cancelled' | 'return_requested' | 'confirm_received') => Promise<void>;
  submitReview: (productId: string, orderId: string, rating: number, comment: string) => Promise<void>;

  submitSellerApplication: (data: Omit<SellerApplication, 'id' | 'ownerId' | 'status' | 'history' | 'createdAt' | 'updatedAt'> & { email: string; password?: string }) => Promise<SellerApplication>;
  resubmitSellerApplication: (appId: string, updates: Partial<Pick<SellerApplication, 'shopName' | 'shopDescription' | 'shopCategory' | 'businessAddress' | 'businessContact' | 'nidReference' | 'tradeLicenseReference' | 'authDocReference'>>) => Promise<void>;
  saveSellerProduct: (input: Omit<Product, 'id' | 'sellerId' | 'shopId' | 'shopSlug' | 'shopName' | 'rating' | 'reviewCount' | 'viewsCount' | 'salesCount' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Product>;
  archiveProduct: (productId: string, nextStatus: Product['status']) => Promise<void>;
  deleteSellerProduct: (productId: string) => Promise<void>;
  adjustInventory: (productId: string, newStock: number, reason: string) => Promise<void>;
  createCoupon: (input: Omit<Coupon, 'id' | 'sellerId' | 'usedCount' | 'createdAt'>) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;
  updateShopSettings: (shopId: string, updates: Partial<Pick<Shop, 'name' | 'description' | 'city' | 'contactEmail' | 'contactPhone' | 'policies'>>) => Promise<void>;

  reviewSellerApplication: (appId: string, status: ApplicationStatus, reviewNotes: string) => Promise<void>;
  toggleUserSuspension: (uid: string, reason?: string) => Promise<void>;
  toggleShopSuspension: (shopId: string, note?: string) => Promise<void>;
  addCategory: (name: string, description: string) => Promise<void>;
  resolveReport: (reportId: string, status: ReportItem['status'], resolutionNote: string) => Promise<void>;
  submitReport: (input: Omit<ReportItem, 'id' | 'reporterId' | 'reporterName' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  syncSeedToFirestore: () => Promise<string>;

  startConversation: (shopId: string, productId?: string, orderId?: string) => string;
  startConversationAsync: (shopId: string, productId?: string, orderId?: string) => Promise<string>;
  refreshConversations: () => Promise<void>;
  sendMessage: (conversationId: string, body: string) => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const VestraContext = createContext<VestraContextValue | null>(null);

export const VestraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<SellerOrder[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [currentPreferences, setCurrentPreferences] = useState<UserPreferences | null>(null);
  const [interactions, setInteractions] = useState<UserInteraction[]>([]);
  const [recommendationEvents, setRecommendationEvents] = useState<RecommendationEvent[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);
  const [usersDirectory, setUsersDirectory] = useState<UserProfile[]>([]);
  const [serverRecommendations, setServerRecommendations] = useState<ScoredRecommendation[]>([]);
  const [lastSubmittedAppId, setLastSubmittedAppId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const data = await apiFetch<BootstrapResponse>('/api/bootstrap');
      setCurrentUser(data.user);
      setShops(data.shops ?? []);
      setCategories(data.categories ?? []);
      setProducts(data.products ?? []);
      setReviews(data.reviews ?? []);
      setCoupons(data.coupons ?? []);
      setOrders(data.orders ?? []);
      setSellerOrders(data.sellerOrders ?? []);
      setApplications(data.applications ?? []);
      setConversations(data.conversations ?? []);
      setMessages(data.messages ?? []);
      setNotifications(data.notifications ?? []);
      setReports(data.reports ?? []);
      setCart(data.cart ?? []);
      setWishlist(data.wishlist ?? []);
      setRecentlyViewed(data.recentlyViewed ?? []);
      setCurrentPreferences(data.preferences ?? null);
      setInteractions(data.interactions ?? []);
      setRecommendationEvents(data.recommendationEvents ?? []);
      setAuditLogs(data.auditLogs ?? []);
      setInventoryLogs(data.inventoryLogs ?? []);
      setUsersDirectory(data.usersDirectory ?? []);
      setServerRecommendations(data.recommendations ?? []);
      if (!data.user && getStoredToken()) {
        setStoredToken(null);
      }
    } catch (err) {
      console.error('Failed to load VESTRA backend state:', err);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    refreshState();
  }, [refreshState]);

  const activeShop = useMemo(() => {
    if (!currentUser) return null;
    if (currentUser.role === 'seller') {
      return shops.find((s) => s.ownerId === currentUser.uid) ?? null;
    }
    if (currentUser.role === 'admin') {
      return shops[0] ?? null;
    }
    return null;
  }, [currentUser, shops]);

  const myApplication = useMemo(() => {
    if (!currentUser) return null;
    return applications.find((a) => a.ownerId === currentUser.uid) ?? null;
  }, [currentUser, applications]);

  const recommendations = useMemo(() => {
    if (serverRecommendations.length > 0) return serverRecommendations;
    return scoreProductsForUser(products, currentPreferences, interactions, wishlist);
  }, [serverRecommendations, products, currentPreferences, interactions, wishlist]);

  // --- Auth ---
  const signInWithGoogle = useCallback(async () => {
    showToast('Please sign in with your email and password on the local server.');
    throw new Error('Use email & password sign-in with the local backend.');
  }, [showToast]);

  const signInEmail = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setStoredToken(data.token);
      await refreshState();
      showToast(`Welcome back, ${data.user.displayName.split(' ')[0]}`);
      return data.user;
    },
    [refreshState, showToast]
  );

  const registerCustomerEmail = useCallback(
    async (name: string, email: string, password: string, phone = ''): Promise<UserProfile> => {
      const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ displayName: name, email, password, phone }),
      });
      setStoredToken(data.token);
      await refreshState();
      showToast('Account created successfully.');
      return data.user;
    },
    [refreshState, showToast]
  );

  const resetPassword = useCallback(async (_email: string) => {
    showToast('Password resets are handled by your administrator in local mode.');
  }, [showToast]);

  const switchDemoPersona = useCallback((_persona: DemoPersonaKey | null) => {
    showToast('Preview sandbox is disabled. Please sign in with a real account.');
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    await refreshState();
    showToast('Signed out.');
  }, [refreshState, showToast]);

  const updateCurrentProfile = useCallback(
    async (updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'addresses'>>) => {
      await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      await refreshState();
      showToast('Profile updated.');
    },
    [refreshState, showToast]
  );

  // --- Customer actions ---
  const addToCart = useCallback(
    (product: Product, size: string, color: string, quantity = 1) => {
      if (!currentUser) {
        showToast('Please sign in to add items to your bag.');
        return;
      }
      // Optimistic local update
      const key = `${product.id}_${size}_${color}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.id === key);
        if (existing) {
          return prev.map((i) =>
            i.id === key ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) } : i
          );
        }
        return [
          ...prev,
          {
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
            unitPrice: getEffectivePrice(product),
            quantity,
            maxStock: product.stock,
          },
        ];
      });
      apiFetch<{ cart: CartItem[] }>('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, size, color, quantity }),
      })
        .then((res) => setCart(res.cart))
        .catch((err) => showToast(err instanceof Error ? err.message : 'Could not update bag.'));
      showToast(`Added ${product.title} to bag`);
    },
    [currentUser, showToast]
  );

  const updateCartQty = useCallback((itemId: string, qty: number) => {
    setCart((prev) =>
      qty <= 0 ? prev.filter((i) => i.id !== itemId) : prev.map((i) => (i.id === itemId ? { ...i, quantity: qty } : i))
    );
    apiFetch<{ cart: CartItem[] }>(`/api/cart/${encodeURIComponent(itemId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity: qty }),
    })
      .then((res) => setCart(res.cart))
      .catch(() => {});
  }, []);

  const updateCartVariant = useCallback((itemId: string, updates: { size?: string; color?: string; quantity?: number }) => {
    apiFetch<{ cart: CartItem[] }>(`/api/cart/${encodeURIComponent(itemId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
      .then((res) => {
        setCart(res.cart);
        showToast('Bag item updated.');
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Could not update item.'));
  }, [showToast]);

  const removeFromCart = useCallback(
    (itemId: string) => {
      updateCartQty(itemId, 0);
    },
    [updateCartQty]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    apiFetch('/api/cart', { method: 'DELETE' }).catch(() => {});
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!currentUser) {
        showToast('Please sign in to save items to your wishlist.');
        return;
      }
      apiFetch<{ wishlist: string[]; added: boolean }>('/api/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      })
        .then((res) => {
          setWishlist(res.wishlist);
          showToast(res.added ? 'Saved to wishlist' : 'Removed from wishlist');
        })
        .catch(() => {});
    },
    [currentUser, showToast]
  );

  const recordProductView = useCallback((productId: string) => {
    if (!getStoredToken()) return;
    apiFetch('/api/interactions', {
      method: 'POST',
      body: JSON.stringify({ productId, eventType: 'view' }),
    }).catch(() => {});
  }, []);

  const recordRecommendationEvent = useCallback(
    (productId: string, section: string, eventType: RecommendationEventType) => {
      if (!getStoredToken()) return;
      if (eventType === 'click') {
        apiFetch('/api/interactions', {
          method: 'POST',
          body: JSON.stringify({ productId, eventType: 'click_rec', section }),
        }).catch(() => {});
      }
    },
    []
  );

  const dislikeRecommendation = useCallback(
    async (productId: string) => {
      if (!currentUser) return;
      await apiFetch('/api/interactions', {
        method: 'POST',
        body: JSON.stringify({ productId, eventType: 'dislike' }),
      });
      await refreshState();
      showToast('We will show fewer items like this.');
    },
    [currentUser, refreshState, showToast]
  );

  const savePreferences = useCallback(
    async (prefs: Omit<UserPreferences, 'userId' | 'updatedAt'>) => {
      await apiFetch('/api/preferences', {
        method: 'PUT',
        body: JSON.stringify(prefs),
      });
      await refreshState();
      showToast('Style preferences saved. Your recommendations are updated.');
    },
    [refreshState, showToast]
  );

  const validateCoupon = useCallback(
    (code: string, subtotal: number) => {
      const normalized = code.trim().toUpperCase();
      const coupon = coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
      if (!coupon) return { valid: false, discount: 0, message: 'Invalid or inactive coupon code.' };
      if (subtotal < coupon.minOrderAmount) {
        return {
          valid: false,
          discount: 0,
          message: `Minimum order of ৳${coupon.minOrderAmount.toLocaleString('en-US')} required.`,
        };
      }
      const discount =
        coupon.discountType === 'percentage'
          ? Math.round((subtotal * coupon.value) / 100)
          : Math.min(subtotal, coupon.value);
      return { valid: true, coupon, discount, message: `Coupon ${coupon.code} applied!` };
    },
    [coupons]
  );

  const placeOrder = useCallback(
    async (payload: CheckoutPayload): Promise<Order> => {
      const data = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          fullName: payload.fullName || payload.customerName,
          phone: payload.phone || payload.customerPhone,
          shippingAddress: payload.address || payload.shippingAddress,
          city: payload.city,
          postalCode: payload.postalCode,
          deliveryInstructions: payload.deliveryInstructions,
          paymentMethod: payload.paymentMethod,
          couponCode: payload.couponCode,
        }),
      });
      await refreshState();
      showToast(`Order ${data.order.trackingId} placed successfully.`);
      return data.order;
    },
    [refreshState, showToast]
  );

  const updateOrderStatusBySeller = useCallback(
    async (sellerOrderId: string, nextStatus: OrderStatus, note = '') => {
      await apiFetch(`/api/seller/orders/${encodeURIComponent(sellerOrderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, note }),
      });
      await refreshState();
      showToast(`Order updated to ${nextStatus.replace(/_/g, ' ')}.`);
    },
    [refreshState, showToast]
  );

  const requestCustomerOrderAction = useCallback(
    async (orderId: string, nextStatus: 'cancelled' | 'return_requested' | 'confirm_received') => {
      const action = nextStatus === 'cancelled' ? 'cancel' : nextStatus === 'return_requested' ? 'request_return' : 'confirm_received';
      await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/action`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      await refreshState();
      showToast(`Order updated (${nextStatus.replace(/_/g, ' ')}).`);
    },
    [refreshState, showToast]
  );

  const submitReview = useCallback(
    async (productId: string, orderId: string, rating: number, comment: string) => {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ productId, orderId, rating, comment }),
      });
      await refreshState();
      showToast('Thank you for your review.');
    },
    [refreshState, showToast]
  );

  // --- Seller actions ---
  const submitSellerApplication = useCallback(
    async (data: Omit<SellerApplication, 'id' | 'ownerId' | 'status' | 'history' | 'createdAt' | 'updatedAt'> & { email: string; password?: string }) => {
      // If user is not signed in yet and supplied password, register customer account first
      if (!currentUser && data.password) {
        await registerCustomerEmail(data.fullName, data.email, data.password, data.phone);
      }
      const res = await apiFetch<{ application: SellerApplication }>('/api/seller/apply', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setLastSubmittedAppId(res.application.id);
      await refreshState();
      showToast('Seller application submitted for admin ID verification.');
      return res.application;
    },
    [currentUser, registerCustomerEmail, refreshState, showToast]
  );

  const resubmitSellerApplication = useCallback(
    async (_appId: string, updates: Partial<Pick<SellerApplication, 'shopName' | 'shopDescription' | 'shopCategory' | 'businessAddress' | 'businessContact' | 'nidReference' | 'tradeLicenseReference' | 'authDocReference'>>) => {
      await apiFetch('/api/seller/apply', {
        method: 'POST',
        body: JSON.stringify(updates),
      });
      await refreshState();
      showToast('Application resubmitted for review.');
    },
    [refreshState, showToast]
  );

  const saveSellerProduct = useCallback(
    async (input: Omit<Product, 'id' | 'sellerId' | 'shopId' | 'shopSlug' | 'shopName' | 'rating' | 'reviewCount' | 'viewsCount' | 'salesCount' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const path = input.id ? `/api/seller/products/${encodeURIComponent(input.id)}` : '/api/seller/products';
      const method = input.id ? 'PUT' : 'POST';
      const res = await apiFetch<{ product: Product }>(path, {
        method,
        body: JSON.stringify(input),
      });
      await refreshState();
      showToast(input.id ? 'Product updated.' : 'Product published.');
      return res.product;
    },
    [refreshState, showToast]
  );

  const archiveProduct = useCallback(
    async (productId: string, nextStatus: Product['status']) => {
      await apiFetch(`/api/seller/products/${encodeURIComponent(productId)}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await refreshState();
      showToast(`Product set to ${nextStatus}.`);
    },
    [refreshState, showToast]
  );

  const deleteSellerProduct = useCallback(
    async (productId: string) => {
      await apiFetch(`/api/seller/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      });
      await refreshState();
      showToast('Product deleted.');
    },
    [refreshState, showToast]
  );

  const adjustInventory = useCallback(
    async (productId: string, newStock: number, reason: string) => {
      await apiFetch('/api/seller/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({ productId, newStock, reason }),
      });
      await refreshState();
      showToast('Inventory updated.');
    },
    [refreshState, showToast]
  );

  const createCoupon = useCallback(
    async (input: Omit<Coupon, 'id' | 'sellerId' | 'usedCount' | 'createdAt'>) => {
      await apiFetch('/api/seller/coupons', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      await refreshState();
      showToast(`Coupon ${input.code.toUpperCase()} created.`);
    },
    [refreshState, showToast]
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      await apiFetch(`/api/seller/coupons/${encodeURIComponent(couponId)}`, {
        method: 'DELETE',
      });
      await refreshState();
      showToast('Coupon deleted.');
    },
    [refreshState, showToast]
  );

  const updateShopSettings = useCallback(
    async (shopId: string, updates: Partial<Pick<Shop, 'name' | 'description' | 'city' | 'contactEmail' | 'contactPhone' | 'policies'>>) => {
      await apiFetch('/api/seller/shop', {
        method: 'PUT',
        body: JSON.stringify({ shopId, ...updates }),
      });
      await refreshState();
      showToast('Store settings saved.');
    },
    [refreshState, showToast]
  );

  // --- Admin actions ---
  const reviewSellerApplication = useCallback(
    async (appId: string, status: ApplicationStatus, reviewNotes: string) => {
      await apiFetch(`/api/admin/applications/${encodeURIComponent(appId)}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, notes: reviewNotes }),
      });
      await refreshState();
      showToast(`Application marked as ${status.replace(/_/g, ' ')}.`);
    },
    [refreshState, showToast]
  );

  const toggleUserSuspension = useCallback(
    async (uid: string, reason?: string) => {
      const target = usersDirectory.find((u) => u.uid === uid);
      const nextStatus = target?.accountStatus === 'suspended' ? 'active' : 'suspended';
      await apiFetch(`/api/admin/users/${encodeURIComponent(uid)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, reason: reason || (nextStatus === 'suspended' ? 'Suspended by administrator.' : 'Reactivated by administrator.') }),
      });
      await refreshState();
      showToast(`User account ${nextStatus}.`);
    },
    [usersDirectory, refreshState, showToast]
  );

  const toggleShopSuspension = useCallback(
    async (shopId: string, note?: string) => {
      const target = shops.find((s) => s.id === shopId);
      const nextStatus = target?.status === 'suspended' ? 'active' : 'suspended';
      await apiFetch(`/api/admin/shops/${encodeURIComponent(shopId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, note }),
      });
      await refreshState();
      showToast(`Shop ${nextStatus}.`);
    },
    [shops, refreshState, showToast]
  );

  const addCategory = useCallback(
    async (name: string, description: string) => {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      });
      await refreshState();
      showToast(`Category "${name}" saved.`);
    },
    [refreshState, showToast]
  );

  const resolveReport = useCallback(
    async (reportId: string, status: ReportItem['status'], resolutionNote: string) => {
      await apiFetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNote }),
      });
      await refreshState();
      showToast(`Report marked as ${status}.`);
    },
    [refreshState, showToast]
  );

  const submitReport = useCallback(
    async (input: Omit<ReportItem, 'id' | 'reporterId' | 'reporterName' | 'status' | 'createdAt' | 'updatedAt'>) => {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      await refreshState();
      showToast('Report submitted to VESTRA administration.');
    },
    [refreshState, showToast]
  );

  const syncSeedToFirestore = useCallback(async () => {
    await refreshState();
    return 'Synced with local database.';
  }, [refreshState]);

  // --- Messaging & Notifications ---
  const startConversation = useCallback(
    (shopId: string, productId?: string, orderId?: string) => {
      if (!currentUser) {
        showToast('Please sign in to message this shop.');
        return '';
      }
      const existing = conversations.find((c) => c.customerId === currentUser.uid && c.shopId === shopId);
      if (existing) return existing.id;
      apiFetch<{ conversation: Conversation }>('/api/conversations', {
        method: 'POST',
        body: JSON.stringify({ shopId, productId, orderId }),
      })
        .then(() => refreshState())
        .catch(() => {});
      return '';
    },
    [currentUser, conversations, refreshState, showToast]
  );

  const refreshConversations = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const data = await apiFetch<{ conversations: Conversation[]; messages: ChatMessage[] }>('/api/conversations');
      setConversations(data.conversations ?? []);
      setMessages(data.messages ?? []);
    } catch {
      // silent poll error
    }
  }, []);

  const startConversationAsync = useCallback(
    async (shopId: string, productId?: string, orderId?: string): Promise<string> => {
      if (!currentUser) {
        showToast('Please sign in to message this shop.');
        return '';
      }
      const existing = conversations.find(
        (c) => c.customerId === currentUser.uid && c.shopId === shopId && (!productId || c.productId === productId)
      );
      if (existing) return existing.id;
      const res = await apiFetch<{ conversation: Conversation }>('/api/conversations', {
        method: 'POST',
        body: JSON.stringify({ shopId, productId, orderId }),
      });
      await refreshConversations();
      return res.conversation.id;
    },
    [currentUser, conversations, refreshConversations, showToast]
  );

  const sendMessage = useCallback(
    async (conversationId: string, body: string) => {
      await apiFetch(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      await refreshConversations();
    },
    [refreshConversations]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    apiFetch('/api/notifications/read-all', { method: 'POST' }).catch(() => {});
  }, []);

  const value: VestraContextValue = {
    authReady,
    firebaseUser: null,
    currentUser,
    isDemoSession: false,
    activeShop,
    myApplication,
    lastSubmittedAppId,
    sessionGuestOrderIds: [],
    refreshState,
    signInWithGoogle,
    signInEmail,
    registerCustomerEmail,
    resetPassword,
    switchDemoPersona,
    logout,
    updateCurrentProfile,
    toast,
    showToast,
    shops,
    categories,
    products,
    applications,
    orders,
    sellerOrders,
    reviews,
    coupons,
    cart,
    wishlist,
    recentlyViewed,
    currentPreferences,
    interactions,
    recommendationEvents,
    conversations,
    messages,
    notifications,
    reports,
    auditLogs,
    inventoryLogs,
    usersDirectory,
    recommendations,
    addToCart,
    updateCartQty,
    updateCartVariant,
    removeFromCart,
    clearCart,
    toggleWishlist,
    recordProductView,
    recordRecommendationEvent,
    dislikeRecommendation,
    savePreferences,
    validateCoupon,
    placeOrder,
    updateOrderStatusBySeller,
    requestCustomerOrderAction,
    submitReview,
    submitSellerApplication,
    resubmitSellerApplication,
    saveSellerProduct,
    archiveProduct,
    deleteSellerProduct,
    adjustInventory,
    createCoupon,
    deleteCoupon,
    updateShopSettings,
    reviewSellerApplication,
    toggleUserSuspension,
    toggleShopSuspension,
    addCategory,
    resolveReport,
    submitReport,
    syncSeedToFirestore,
    startConversation,
    startConversationAsync,
    refreshConversations,
    sendMessage,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <VestraContext.Provider value={value}>{children}</VestraContext.Provider>;
};

export function useVestra(): VestraContextValue {
  const ctx = useContext(VestraContext);
  if (!ctx) throw new Error('useVestra must be used within VestraProvider');
  return ctx;
}
