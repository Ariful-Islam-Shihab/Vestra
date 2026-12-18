import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  SEED_APPLICATIONS,
  SEED_CATEGORIES,
  SEED_CONVERSATIONS,
  SEED_COUPONS,
  SEED_INTERACTIONS,
  SEED_MESSAGES,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REC_EVENTS,
  SEED_REPORTS,
  SEED_REVIEWS,
  SEED_SELLER_ORDERS,
  SEED_SHOPS,
} from '../data/seedCatalog';
import {
  generateTrackingId,
  getEffectivePrice,
  makeId,
  ORDER_STATUS_LABELS,
  slugify,
} from '../lib/format';
import { scoreProductsForUser } from '../lib/recommendation';
import { canSellerTransitionOrder } from '../lib/analytics';
import { resolveSignupDisplayName } from '../lib/session';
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
  SavedAddress,
  ScoredRecommendation,
  SellerApplication,
  SellerOrder,
  Shop,
  UserInteraction,
  UserPreferences,
  UserProfile,
} from '../types/vestra';

const STORAGE_KEY = 'vestra_marketplace_state_v2';

interface PersistedSlice {
  shops: Shop[];
  categories: Category[];
  products: Product[];
  applications: SellerApplication[];
  orders: Order[];
  sellerOrders: SellerOrder[];
  reviews: Review[];
  coupons: Coupon[];
  cartByUser: Record<string, CartItem[]>;
  wishlistByUser: Record<string, string[]>;
  recentlyViewedByUser: Record<string, string[]>;
  preferencesByUser: Record<string, UserPreferences>;
  interactions: UserInteraction[];
  recommendationEvents: RecommendationEvent[];
  conversations: Conversation[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  reports: ReportItem[];
  auditLogs: AuditLog[];
  inventoryLogs: InventoryLog[];
  usersDirectory: UserProfile[];
  demoPersona: DemoPersonaKey | null;
  lastSubmittedAppId: string | null;
}

export type DemoPersonaKey = 'customer_minimal' | 'customer_street' | 'seller_soraia' | 'admin_demo';

const DEMO_USERS: Record<DemoPersonaKey, { profile: UserProfile; prefs?: UserPreferences }> = {
  customer_minimal: {
    profile: {
      uid: 'cust-ananya',
      role: 'customer',
      displayName: 'Ananya Chowdhury',
      email: 'ananya.demo@vestra.example',
      phone: '+880 1711-223344',
      accountStatus: 'active',
      addresses: [
        {
          id: 'addr-1',
          label: 'Home',
          fullName: 'Ananya Chowdhury',
          phone: '+880 1711-223344',
          address: 'House 22, Road 7, Dhanmondi',
          city: 'Dhaka',
          postalCode: '1205',
          isDefault: true,
        },
      ],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    prefs: {
      userId: 'cust-ananya',
      categories: ['womenswear', 'accessories'],
      styles: ['minimalist', 'luxury', 'formal'],
      colors: ['White', 'Beige', 'Brown'],
      minBudget: 1500,
      maxBudget: 8500,
      sizes: ['S', 'M'],
      preferredShops: ['soraia-studio', 'mati-goods'],
      onboardingCompleted: true,
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  },
  customer_street: {
    profile: {
      uid: 'cust-tanvir',
      role: 'customer',
      displayName: 'Tanvir Ahmed',
      email: 'tanvir.demo@vestra.example',
      phone: '+880 1811-556677',
      accountStatus: 'active',
      addresses: [
        {
          id: 'addr-2',
          label: 'Campus Apartment',
          fullName: 'Tanvir Ahmed',
          phone: '+880 1811-556677',
          address: 'Block C, Bashundhara R/A',
          city: 'Dhaka',
          postalCode: '1229',
          isDefault: true,
        },
      ],
      createdAt: '2026-10-15T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    prefs: {
      userId: 'cust-tanvir',
      categories: ['streetwear', 'menswear', 'footwear'],
      styles: ['streetwear', 'casual'],
      colors: ['Black', 'Gray', 'Brown'],
      minBudget: 800,
      maxBudget: 3500,
      sizes: ['L', 'XL'],
      preferredShops: ['kora-street', 'monolith-menswear'],
      onboardingCompleted: true,
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  },
  seller_soraia: {
    profile: {
      uid: 'seller-soraia',
      role: 'seller',
      displayName: 'Soraia Studio',
      email: 'atelier@soraiastudio.example',
      phone: '+880 1711-000101',
      accountStatus: 'active',
      createdAt: '2026-08-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  },
  admin_demo: {
    profile: {
      uid: 'admin-preview',
      role: 'admin',
      displayName: 'Platform Admin (Sandbox)',
      email: 'admin.sandbox@vestra.example',
      accountStatus: 'active',
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  },
};

function createInitialState(): PersistedSlice {
  const seedUsers: UserProfile[] = [
    DEMO_USERS.customer_minimal.profile,
    DEMO_USERS.customer_street.profile,
    {
      uid: 'cust-rafid',
      role: 'customer',
      displayName: 'Rafid Hasan',
      email: 'rafid@vestra.example',
      accountStatus: 'active',
      createdAt: '2026-10-08T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      uid: 'cust-maliha',
      role: 'customer',
      displayName: 'Maliha Karim',
      email: 'maliha@vestra.example',
      accountStatus: 'active',
      createdAt: '2026-10-12T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    ...SEED_SHOPS.map((shop) => ({
      uid: shop.ownerId,
      role: 'seller' as const,
      displayName: shop.name,
      email: shop.contactEmail,
      phone: shop.contactPhone,
      accountStatus: 'active' as const,
      createdAt: shop.createdAt,
      updatedAt: shop.updatedAt,
    })),
  ];

  return {
    shops: SEED_SHOPS,
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    applications: SEED_APPLICATIONS,
    orders: SEED_ORDERS,
    sellerOrders: SEED_SELLER_ORDERS,
    reviews: SEED_REVIEWS,
    coupons: SEED_COUPONS,
    cartByUser: {},
    wishlistByUser: {
      'cust-ananya': ['prod-001', 'prod-021'],
      'cust-tanvir': ['prod-031', 'prod-033'],
    },
    recentlyViewedByUser: {
      'cust-ananya': ['prod-001', 'prod-011', 'prod-021'],
      'cust-tanvir': ['prod-031', 'prod-033', 'prod-035'],
    },
    preferencesByUser: {
      'cust-ananya': DEMO_USERS.customer_minimal.prefs!,
      'cust-tanvir': DEMO_USERS.customer_street.prefs!,
    },
    interactions: SEED_INTERACTIONS,
    recommendationEvents: SEED_REC_EVENTS,
    conversations: SEED_CONVERSATIONS,
    messages: SEED_MESSAGES,
    notifications: [
      {
        id: 'notif-seed-1',
        userId: 'cust-ananya',
        title: 'New reply from Soraia Studio',
        body: 'Yes, the Medium fits true to size with a slightly relaxed shoulder.',
        type: 'message',
        link: '/messages',
        read: false,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'notif-seed-2',
        userId: 'seller-soraia',
        title: 'Low stock alert',
        body: 'Fine Knit Merino Cardigan has only 4 units remaining.',
        type: 'system',
        link: '/seller/inventory',
        read: false,
        createdAt: new Date(Date.now() - 43200000).toISOString(),
      },
    ],
    reports: SEED_REPORTS,
    auditLogs: [
      {
        id: 'aud-seed-1',
        adminId: 'admin-preview',
        adminEmail: 'trust@vestra.example',
        action: 'APPLICATION_REQUESTED_INFO',
        targetType: 'sellerApplication',
        targetId: 'app-verve',
        notes: 'Requested active trade license certificate.',
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      },
    ],
    inventoryLogs: [],
    usersDirectory: seedUsers,
    demoPersona: null,
    lastSubmittedAppId: null,
  };
}

function loadState(): PersistedSlice {
  try {
    // Clear legacy v1 key that leaked global wishlist/recentlyViewed/guest prefs
    localStorage.removeItem('vestra_marketplace_state_v1');
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
    const defaults = createInitialState();
    const cleanPrefs = { ...(parsed.preferencesByUser ?? defaults.preferencesByUser) };
    delete cleanPrefs.guest;
    return {
      ...defaults,
      ...parsed,
      cartByUser: parsed.cartByUser && typeof parsed.cartByUser === 'object' ? parsed.cartByUser : {},
      wishlistByUser: parsed.wishlistByUser && typeof parsed.wishlistByUser === 'object' ? parsed.wishlistByUser : defaults.wishlistByUser,
      recentlyViewedByUser: parsed.recentlyViewedByUser && typeof parsed.recentlyViewedByUser === 'object' ? parsed.recentlyViewedByUser : defaults.recentlyViewedByUser,
      preferencesByUser: cleanPrefs,
      products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : defaults.products,
      shops: Array.isArray(parsed.shops) && parsed.shops.length > 0 ? parsed.shops : defaults.shops,
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : defaults.categories,
    };
  } catch {
    return createInitialState();
  }
}

interface CheckoutPayload {
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  deliveryInstructions?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}

interface VestraContextValue {
  // Auth
  authReady: boolean;
  firebaseUser: User | null;
  currentUser: UserProfile | null;
  isDemoSession: boolean;
  activeShop: Shop | null;
  myApplication: SellerApplication | null;
  lastSubmittedAppId: string | null;
  sessionGuestOrderIds: string[];
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerCustomerEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  switchDemoPersona: (persona: DemoPersonaKey | null) => void;
  logout: () => Promise<void>;
  updateCurrentProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'addresses'>>) => Promise<void>;

  // Toast feedback
  toast: string | null;
  showToast: (msg: string) => void;

  // Data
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

  // Actions
  addToCart: (product: Product, size: string, color: string, quantity?: number, fromRecommendation?: boolean) => void;
  updateCartQty: (itemId: string, qty: number) => void;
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
  requestCustomerOrderAction: (orderId: string, nextStatus: 'cancelled' | 'return_requested') => Promise<void>;
  submitReview: (productId: string, orderId: string, rating: number, comment: string) => Promise<void>;

  // Seller application & shop actions
  submitSellerApplication: (data: Omit<SellerApplication, 'id' | 'ownerId' | 'status' | 'history' | 'createdAt' | 'updatedAt'> & { email: string; password?: string }) => Promise<SellerApplication>;
  resubmitSellerApplication: (appId: string, updates: Partial<Pick<SellerApplication, 'shopName' | 'shopDescription' | 'shopCategory' | 'businessAddress' | 'businessContact' | 'nidReference' | 'tradeLicenseReference' | 'authDocReference'>>) => Promise<void>;
  saveSellerProduct: (input: Omit<Product, 'id' | 'sellerId' | 'shopId' | 'shopSlug' | 'shopName' | 'rating' | 'reviewCount' | 'viewsCount' | 'salesCount' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Product>;
  archiveProduct: (productId: string, nextStatus: Product['status']) => Promise<void>;
  adjustInventory: (productId: string, newStock: number, reason: string) => Promise<void>;
  createCoupon: (input: Omit<Coupon, 'id' | 'sellerId' | 'usedCount' | 'createdAt'>) => Promise<void>;
  updateShopSettings: (shopId: string, updates: Partial<Pick<Shop, 'name' | 'description' | 'city' | 'contactEmail' | 'contactPhone' | 'policies'>>) => Promise<void>;

  // Admin actions
  reviewSellerApplication: (appId: string, status: ApplicationStatus, reviewNotes: string) => Promise<void>;
  toggleUserSuspension: (uid: string) => Promise<void>;
  toggleShopSuspension: (shopId: string) => Promise<void>;
  addCategory: (name: string, description: string) => Promise<void>;
  resolveReport: (reportId: string, status: ReportItem['status'], resolutionNote: string) => Promise<void>;
  submitReport: (input: Omit<ReportItem, 'id' | 'reporterId' | 'reporterName' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  syncSeedToFirestore: () => Promise<string>;

  // Messaging & Notifications
  startConversation: (shopId: string, productId?: string, orderId?: string) => string;
  sendMessage: (conversationId: string, body: string) => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const VestraContext = createContext<VestraContextValue | null>(null);

export const VestraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedSlice>(() => loadState());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseProfile, setFirebaseProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sessionGuestOrderIds, setSessionGuestOrderIds] = useState<string[]>([]);
  const pendingSignupNameRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist local state slice reliably
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Startup Firestore connectivity validation + Auth listener
  useEffect(() => {
    testConnection().catch(() => {});

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setFirebaseProfile(null);
        setAuthReady(true);
        return;
      }

      const now = new Date().toISOString();
      const isBootstrapAdmin =
        user.emailVerified &&
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        let role: UserProfile['role'] = isBootstrapAdmin ? 'admin' : 'customer';
        let firestoreDisplayName: string | null = null;
        let accountStatus: UserProfile['accountStatus'] = 'active';
        let createdAt = now;

        if (snap.exists()) {
          const data = snap.data();
          role = isBootstrapAdmin ? 'admin' : ((data.role as UserProfile['role']) || 'customer');
          firestoreDisplayName = (data.displayName as string) || null;
          accountStatus = (data.accountStatus as UserProfile['accountStatus']) || 'active';
          createdAt = (data.createdAt as string) || now;
        }

        const displayName = resolveSignupDisplayName({
          pendingName: pendingSignupNameRef.current,
          firestoreName: firestoreDisplayName,
          authDisplayName: user.displayName,
          email: user.email,
        });

        if (!snap.exists()) {
          // Only create customer profile automatically; admins verified by token email or admins collection
          await setDoc(userRef, {
            uid: user.uid,
            role: 'customer',
            displayName,
            photoURL: user.photoURL || '',
            accountStatus: 'active',
            createdAt: now,
            updatedAt: now,
          });
          await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
            email: user.email || '',
            updatedAt: now,
          });
        } else if (firestoreDisplayName !== displayName && (pendingSignupNameRef.current || user.displayName)) {
          // Self-heal if an earlier sign-up race saved the email prefix instead of the real display name
          await updateDoc(userRef, {
            displayName: displayName.slice(0, 120),
            updatedAt: now,
          }).catch(() => {});
        }

        // Check admins marker document if not bootstrapped admin email
        if (!isBootstrapAdmin) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', user.uid));
            if (adminSnap.exists()) {
              role = 'admin';
            }
          } catch {
            // Non-admins receive expected denial
          }
        }

        const profile: UserProfile = {
          uid: user.uid,
          role,
          displayName,
          email: user.email || '',
          photoURL: user.photoURL || undefined,
          accountStatus,
          createdAt,
          updatedAt: now,
        };
        setFirebaseProfile(profile);

        // Clear any demo sandbox session and upsert directory entry when real user signs in
        setState((prev) => {
          const existsInDir = prev.usersDirectory.some((u) => u.uid === profile.uid);
          const nextDir = existsInDir
            ? prev.usersDirectory.map((u) => (u.uid === profile.uid ? { ...u, displayName: profile.displayName, email: profile.email, role: profile.role } : u))
            : [profile, ...prev.usersDirectory];
          return { ...prev, demoPersona: null, usersDirectory: nextDir };
        });

        // Fetch user's Firestore preferences if present
        try {
          const prefSnap = await getDoc(doc(db, 'userPreferences', user.uid));
          if (prefSnap.exists()) {
            const p = prefSnap.data() as UserPreferences;
            setState((prev) => ({
              ...prev,
              preferencesByUser: { ...prev.preferencesByUser, [user.uid]: p },
            }));
          }
        } catch {
          // Fallback silently to local prefs
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Optional live Firestore sync for authenticated user's notifications
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', firebaseUser.uid),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) return;
        const remote = snap.docs.map((d) => ({ ...(d.data() as NotificationItem), id: d.id }));
        setState((prev) => {
          const merged = new Map<string, NotificationItem>();
          for (const n of prev.notifications) merged.set(n.id, n);
          for (const n of remote) merged.set(n.id, n);
          return {
            ...prev,
            notifications: Array.from(merged.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            ),
          };
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      }
    );
    return () => unsub();
  }, [authReady, firebaseUser?.uid]);

  const currentUser: UserProfile | null = useMemo(() => {
    if (firebaseProfile) return firebaseProfile;
    if (state.demoPersona && DEMO_USERS[state.demoPersona]) {
      const base = DEMO_USERS[state.demoPersona].profile;
      const dirOverride = state.usersDirectory.find((u) => u.uid === base.uid);
      return dirOverride ? { ...base, displayName: dirOverride.displayName, phone: dirOverride.phone, addresses: dirOverride.addresses ?? base.addresses } : base;
    }
    return null;
  }, [firebaseProfile, state.demoPersona, state.usersDirectory]);

  const isDemoSession = Boolean(!firebaseProfile && state.demoPersona);
  const activeCartKey = currentUser?.uid ?? 'guest';

  const cart = useMemo(() => state.cartByUser[activeCartKey] ?? [], [state.cartByUser, activeCartKey]);
  const wishlist = useMemo(
    () => (currentUser ? state.wishlistByUser[currentUser.uid] ?? [] : []),
    [currentUser, state.wishlistByUser]
  );
  const recentlyViewed = useMemo(
    () => (currentUser ? state.recentlyViewedByUser[currentUser.uid] ?? [] : []),
    [currentUser, state.recentlyViewedByUser]
  );

  const activeShop = useMemo(() => {
    if (!currentUser) return null;
    return state.shops.find((s) => s.ownerId === currentUser.uid) ?? null;
  }, [currentUser, state.shops]);

  const myApplication = useMemo(() => {
    if (!currentUser) return null;
    return (
      state.applications.find(
        (a) => a.ownerId === currentUser.uid || a.email.toLowerCase() === currentUser.email.toLowerCase()
      ) ?? null
    );
  }, [currentUser, state.applications]);

  const currentPreferences = useMemo(() => {
    if (!currentUser) return null;
    return state.preferencesByUser[currentUser.uid] ?? null;
  }, [currentUser, state.preferencesByUser]);

  const userInteractions = useMemo(() => {
    if (!currentUser) return [];
    return state.interactions.filter((i) => i.userId === currentUser.uid);
  }, [currentUser, state.interactions]);

  const recommendations = useMemo(() => {
    return scoreProductsForUser(
      state.products,
      currentPreferences,
      userInteractions,
      state.interactions,
      { userId: currentUser?.uid, limit: 24 }
    );
  }, [state.products, currentPreferences, userInteractions, state.interactions, currentUser?.uid]);

  // --- Auth Methods ---
  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    showToast('Signed in with Google.');
  }, [showToast]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    showToast('Welcome back to VESTRA.');
  }, [showToast]);

  const registerCustomerEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cleanName = name.trim();
      const cleanEmail = email.trim();
      if (!cleanName) throw new Error('Please enter your full name.');
      pendingSignupNameRef.current = cleanName;
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        const now = new Date().toISOString();
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          role: 'customer',
          displayName: cleanName,
          photoURL: '',
          accountStatus: 'active',
          createdAt: now,
          updatedAt: now,
        });
        await setDoc(doc(db, 'users', cred.user.uid, 'private', 'info'), {
          email: cleanEmail,
          updatedAt: now,
        });
        const newProfile: UserProfile = {
          uid: cred.user.uid,
          role: 'customer',
          displayName: cleanName,
          email: cleanEmail,
          accountStatus: 'active',
          createdAt: now,
          updatedAt: now,
        };
        setFirebaseProfile(newProfile);
        setState((prev) => {
          const exists = prev.usersDirectory.some((u) => u.uid === newProfile.uid);
          return {
            ...prev,
            demoPersona: null,
            usersDirectory: exists
              ? prev.usersDirectory.map((u) => (u.uid === newProfile.uid ? newProfile : u))
              : [newProfile, ...prev.usersDirectory],
          };
        });
        showToast(`Welcome, ${cleanName}. Let us personalize your wardrobe.`);
      } finally {
        pendingSignupNameRef.current = null;
      }
    },
    [showToast]
  );

  const resetPassword = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      showToast('Password reset link sent to your email.');
    },
    [showToast]
  );

  const switchDemoPersona = useCallback(
    (persona: DemoPersonaKey | null) => {
      setState((prev) => ({ ...prev, demoPersona: persona }));
      if (persona) {
        showToast(`Switched sandbox view to ${DEMO_USERS[persona].profile.displayName}.`);
      } else {
        showToast('Exited sandbox view.');
      }
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    setFirebaseProfile(null);
    setFirebaseUser(null);
    setSessionGuestOrderIds([]);
    setState((prev) => {
      const nextPrefs = { ...prev.preferencesByUser };
      const nextWishlist = { ...prev.wishlistByUser };
      const nextRecent = { ...prev.recentlyViewedByUser };
      const nextCart = { ...prev.cartByUser };
      delete nextPrefs.guest;
      delete nextWishlist.guest;
      delete nextRecent.guest;
      delete nextCart.guest;
      return {
        ...prev,
        demoPersona: null,
        lastSubmittedAppId: null,
        preferencesByUser: nextPrefs,
        wishlistByUser: nextWishlist,
        recentlyViewedByUser: nextRecent,
        cartByUser: nextCart,
      };
    });
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    showToast('Signed out.');
  }, [showToast]);

  const updateCurrentProfile = useCallback(
    async (updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'addresses'>>) => {
      if (!currentUser) return;
      const now = new Date().toISOString();
      const cleanedUpdates = {
        ...updates,
        displayName: updates.displayName !== undefined ? updates.displayName.trim() : undefined,
      };
      if (cleanedUpdates.displayName === '') {
        showToast('Display name cannot be empty.');
        return;
      }
      if (firebaseUser && !isDemoSession) {
        try {
          if (cleanedUpdates.displayName) {
            await updateProfile(firebaseUser, { displayName: cleanedUpdates.displayName });
            await updateDoc(doc(db, 'users', firebaseUser.uid), {
              displayName: cleanedUpdates.displayName.slice(0, 120),
              updatedAt: now,
            });
          }
          await setDoc(
            doc(db, 'users', firebaseUser.uid, 'private', 'info'),
            {
              email: firebaseUser.email || currentUser.email,
              phone: cleanedUpdates.phone ?? currentUser.phone ?? '',
              defaultAddress: cleanedUpdates.addresses?.[0]?.address ?? '',
              updatedAt: now,
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
        setFirebaseProfile((prev) =>
          prev
            ? {
                ...prev,
                ...(cleanedUpdates.displayName ? { displayName: cleanedUpdates.displayName } : {}),
                ...(cleanedUpdates.phone !== undefined ? { phone: cleanedUpdates.phone } : {}),
                ...(cleanedUpdates.addresses !== undefined ? { addresses: cleanedUpdates.addresses } : {}),
                updatedAt: now,
              }
            : prev
        );
      }
      setState((prev) => ({
        ...prev,
        usersDirectory: prev.usersDirectory.map((u) =>
          u.uid === currentUser.uid
            ? {
                ...u,
                ...(cleanedUpdates.displayName ? { displayName: cleanedUpdates.displayName } : {}),
                ...(cleanedUpdates.phone !== undefined ? { phone: cleanedUpdates.phone } : {}),
                ...(cleanedUpdates.addresses !== undefined ? { addresses: cleanedUpdates.addresses } : {}),
                updatedAt: now,
              }
            : u
        ),
      }));
      showToast('Profile updated.');
    },
    [currentUser, firebaseUser, isDemoSession, showToast]
  );

  // --- Interactions & Recommendations ---
  const logInteraction = useCallback(
    (product: Product, eventType: UserInteraction['eventType'], section?: string) => {
      const uid = currentUser?.uid ?? 'guest';
      const record: UserInteraction = {
        id: makeId('int'),
        userId: uid,
        productId: product.id,
        eventType,
        categorySlug: product.categorySlug,
        section,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        interactions: [record, ...prev.interactions].slice(0, 400),
      }));
      if (firebaseUser && !isDemoSession) {
        setDoc(doc(db, 'userInteractions', record.id), {
          userId: firebaseUser.uid,
          productId: product.id,
          eventType,
          categorySlug: product.categorySlug,
          section: section ?? '',
          createdAt: record.createdAt,
        }).catch(() => {});
      }
    },
    [currentUser?.uid, firebaseUser, isDemoSession]
  );

  const recordRecommendationEvent = useCallback(
    (productId: string, section: string, eventType: RecommendationEventType) => {
      const uid = currentUser?.uid ?? 'guest';
      const isNewUser =
        state.interactions.filter((i) => i.userId === uid && i.eventType === 'purchase').length === 0;
      const ev: RecommendationEvent = {
        id: makeId('rec'),
        userId: uid,
        productId,
        section,
        eventType,
        isNewUser,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        recommendationEvents: [ev, ...prev.recommendationEvents].slice(0, 500),
      }));
      if (firebaseUser && !isDemoSession) {
        setDoc(doc(db, 'recommendationEvents', ev.id), {
          userId: firebaseUser.uid,
          productId,
          section: section.slice(0, 80),
          eventType,
          createdAt: ev.createdAt,
        }).catch(() => {});
      }
    },
    [currentUser?.uid, firebaseUser, isDemoSession, state.interactions]
  );

  const dislikeRecommendation = useCallback(
    (productId: string) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product) return;
      logInteraction(product, 'dislike', 'recommendation');
      recordRecommendationEvent(productId, 'recommendation', 'dismiss');
      showToast('Got it — we will show fewer pieces like this.');
    },
    [state.products, logInteraction, recordRecommendationEvent, showToast]
  );

  const recordProductView = useCallback(
    (productId: string) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product) return;
      setState((prev) => ({
        ...prev,
        recentlyViewedByUser: currentUser
          ? {
              ...prev.recentlyViewedByUser,
              [currentUser.uid]: [
                productId,
                ...(prev.recentlyViewedByUser[currentUser.uid] ?? []).filter((id) => id !== productId),
              ].slice(0, 12),
            }
          : prev.recentlyViewedByUser,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, viewsCount: p.viewsCount + 1 } : p
        ),
      }));
      if (currentUser) logInteraction(product, 'view');
    },
    [state.products, currentUser, logInteraction]
  );

  // --- Cart & Wishlist ---
  const addToCart = useCallback(
    (product: Product, size: string, color: string, quantity = 1, fromRecommendation = false) => {
      if (product.stock <= 0) {
        showToast('This piece is currently out of stock.');
        return;
      }
      const unitPrice = getEffectivePrice(product);
      const itemId = `${product.id}-${size}-${color}`;
      setState((prev) => {
        const currentCart = prev.cartByUser[activeCartKey] ?? [];
        const existing = currentCart.find((i) => i.id === itemId);
        const nextQty = Math.min(product.stock, (existing?.quantity ?? 0) + quantity);
        const nextCart = existing
          ? currentCart.map((i) => (i.id === itemId ? { ...i, quantity: nextQty, maxStock: product.stock } : i))
          : [
              ...currentCart,
              {
                id: itemId,
                productId: product.id,
                sellerId: product.sellerId,
                shopId: product.shopId,
                shopName: product.shopName,
                shopSlug: product.shopSlug,
                title: product.title,
                image: product.images[0],
                size,
                color,
                unitPrice,
                quantity: Math.min(product.stock, quantity),
                maxStock: product.stock,
              },
            ];
        return { ...prev, cartByUser: { ...prev.cartByUser, [activeCartKey]: nextCart } };
      });
      if (currentUser) logInteraction(product, 'cart');
      if (fromRecommendation && currentUser) {
        recordRecommendationEvent(product.id, 'recommendation', 'add_to_cart');
      }
      showToast(`Added ${product.title} to your bag.`);
    },
    [activeCartKey, currentUser, logInteraction, recordRecommendationEvent, showToast]
  );

  const updateCartQty = useCallback((itemId: string, qty: number) => {
    setState((prev) => {
      const currentCart = prev.cartByUser[activeCartKey] ?? [];
      const nextCart =
        qty <= 0
          ? currentCart.filter((i) => i.id !== itemId)
          : currentCart.map((i) => (i.id === itemId ? { ...i, quantity: Math.min(i.maxStock, qty) } : i));
      return { ...prev, cartByUser: { ...prev.cartByUser, [activeCartKey]: nextCart } };
    });
  }, [activeCartKey]);

  const removeFromCart = useCallback(
    (itemId: string) => {
      setState((prev) => ({
        ...prev,
        cartByUser: {
          ...prev.cartByUser,
          [activeCartKey]: (prev.cartByUser[activeCartKey] ?? []).filter((i) => i.id !== itemId),
        },
      }));
      showToast('Item removed from bag.');
    },
    [activeCartKey, showToast]
  );

  const clearCart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      cartByUser: { ...prev.cartByUser, [activeCartKey]: [] },
    }));
  }, [activeCartKey]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!currentUser) {
        showToast('Please sign in to save pieces to your wishlist.');
        return;
      }
      const product = state.products.find((p) => p.id === productId);
      const userList = state.wishlistByUser[currentUser.uid] ?? [];
      const adding = !userList.includes(productId);
      setState((prev) => {
        const list = prev.wishlistByUser[currentUser.uid] ?? [];
        const nextList = list.includes(productId)
          ? list.filter((id) => id !== productId)
          : [productId, ...list];
        return {
          ...prev,
          wishlistByUser: { ...prev.wishlistByUser, [currentUser.uid]: nextList },
        };
      });
      if (product) {
        if (adding) logInteraction(product, 'wishlist');
        showToast(adding ? 'Saved to wishlist.' : 'Removed from wishlist.');
      }
    },
    [currentUser, state.products, state.wishlistByUser, logInteraction, showToast]
  );

  const savePreferences = useCallback(
    async (prefs: Omit<UserPreferences, 'userId' | 'updatedAt'>) => {
      if (!currentUser) {
        showToast('Please sign in to save style preferences.');
        throw new Error('Sign in required to save style preferences.');
      }
      const uid = currentUser.uid;
      const now = new Date().toISOString();
      const record: UserPreferences = {
        ...prefs,
        userId: uid,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        preferencesByUser: { ...prev.preferencesByUser, [uid]: record },
      }));
      if (firebaseUser && !isDemoSession) {
        await setDoc(doc(db, 'userPreferences', firebaseUser.uid), record).catch((err) =>
          handleFirestoreError(err, OperationType.WRITE, `userPreferences/${firebaseUser.uid}`)
        );
      }
      showToast('Style preferences saved — your feed is now tailored.');
    },
    [currentUser, firebaseUser, isDemoSession, showToast]
  );

  const validateCoupon = useCallback(
    (code: string, subtotal: number) => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return { valid: false, discount: 0, message: 'Enter a coupon code.' };
      const coupon = state.coupons.find((c) => c.code.toUpperCase() === normalized);
      if (!coupon || !coupon.active) {
        return { valid: false, discount: 0, message: 'Coupon code is invalid or inactive.' };
      }
      if (new Date(coupon.expiresAt).getTime() < Date.now()) {
        return { valid: false, discount: 0, message: 'This coupon has expired.' };
      }
      if (coupon.usedCount >= coupon.maxUses) {
        return { valid: false, discount: 0, message: 'Coupon usage limit reached.' };
      }
      if (subtotal < coupon.minOrderAmount) {
        return {
          valid: false,
          discount: 0,
          message: `Minimum order of ৳${coupon.minOrderAmount.toLocaleString('en-US')} required.`,
        };
      }
      const rawDiscount =
        coupon.discountType === 'percentage'
          ? Math.round((subtotal * coupon.value) / 100)
          : coupon.value;
      const discount = Math.min(subtotal, rawDiscount);
      return {
        valid: true,
        coupon,
        discount,
        message: `Applied ${coupon.code} (−৳${discount.toLocaleString('en-US')})`,
      };
    },
    [state.coupons]
  );

  // --- Checkout & Orders ---
  const placeOrder = useCallback(
    async (payload: CheckoutPayload): Promise<Order> => {
      if (cart.length === 0) throw new Error('Your shopping bag is empty.');
      const now = new Date().toISOString();
      const customerId = currentUser?.uid ?? `guest-${Date.now().toString(36)}`;
      const orderId = makeId('ord');
      const trackingId = generateTrackingId();

      // Re-verify live prices and stock from catalog
      const items = cart.map((ci) => {
        const prod = state.products.find((p) => p.id === ci.productId);
        if (!prod || prod.stock < ci.quantity) {
          throw new Error(`Insufficient inventory for ${ci.title}.`);
        }
        const unitPrice = getEffectivePrice(prod);
        return {
          productId: prod.id,
          title: prod.title,
          image: prod.images[0],
          shopId: prod.shopId,
          shopName: prod.shopName,
          sellerId: prod.sellerId,
          size: ci.size,
          color: ci.color,
          quantity: ci.quantity,
          unitPrice,
          lineTotal: unitPrice * ci.quantity,
        };
      });

      const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
      const couponCheck = payload.couponCode
        ? validateCoupon(payload.couponCode, subtotal)
        : { valid: false, discount: 0, coupon: undefined };
      const discountAmount = couponCheck.valid ? couponCheck.discount : 0;
      const shippingCost = subtotal >= 5000 ? 0 : 120;
      const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);

      const newOrder: Order = {
        id: orderId,
        customerId,
        customerName: payload.customerName.trim(),
        customerPhone: payload.customerPhone.trim(),
        shippingAddress: payload.shippingAddress.trim(),
        city: payload.city.trim(),
        postalCode: payload.postalCode.trim(),
        deliveryInstructions: payload.deliveryInstructions?.trim(),
        trackingId,
        status: 'order_placed',
        paymentMethod: payload.paymentMethod,
        paymentStatus: payload.paymentMethod === 'simulated_online' ? 'simulated_paid' : 'pending',
        subtotal,
        discountAmount,
        shippingCost,
        totalAmount,
        couponCode: couponCheck.valid ? couponCheck.coupon?.code : undefined,
        items,
        itemsCount: items.reduce((s, i) => s + i.quantity, 0),
        timeline: [
          {
            status: 'order_placed',
            location: `${payload.city.trim()} Intake`,
            note:
              payload.paymentMethod === 'simulated_online'
                ? 'Order placed with simulated online payment (no real charge processed).'
                : 'Order placed with Cash on Delivery.',
            timestamp: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      // Split into seller-specific fulfillment sub-orders
      const grouped = new Map<string, typeof items>();
      for (const item of items) {
        if (!grouped.has(item.sellerId)) grouped.set(item.sellerId, []);
        grouped.get(item.sellerId)!.push(item);
      }

      const newSellerOrders: SellerOrder[] = Array.from(grouped.entries()).map(
        ([sellerId, sItems], idx) => {
          const sSubtotal = sItems.reduce((s, i) => s + i.lineTotal, 0);
          const sDiscount = Math.round(discountAmount * (sSubtotal / Math.max(1, subtotal)));
          return {
            id: `${orderId}-s${idx}`,
            orderId,
            customerId,
            customerName: newOrder.customerName,
            sellerId,
            shopId: sItems[0].shopId,
            shopName: sItems[0].shopName,
            trackingId,
            status: 'order_placed',
            subtotal: sSubtotal,
            discountAmount: sDiscount,
            refundAmount: 0,
            netTotal: Math.max(0, sSubtotal - sDiscount),
            itemsCount: sItems.reduce((s, i) => s + i.quantity, 0),
            items: sItems,
            createdAt: now,
            updatedAt: now,
          };
        }
      );

      // Update inventory, sales counts, coupons, and notifications
      setState((prev) => {
        const qtyByProd = new Map<string, number>();
        for (const it of items) qtyByProd.set(it.productId, (qtyByProd.get(it.productId) ?? 0) + it.quantity);

        const nextNotifications: NotificationItem[] = [
          {
            id: makeId('notif'),
            userId: customerId,
            title: `Order ${trackingId} placed`,
            body: `Your order of ৳${totalAmount.toLocaleString('en-US')} across ${newSellerOrders.length} shop(s) is confirmed.`,
            type: 'order_update',
            link: `/orders/${orderId}`,
            read: false,
            createdAt: now,
          },
          ...newSellerOrders.map((so) => ({
            id: makeId('notif'),
            userId: so.sellerId,
            title: `New fulfillment order ${trackingId}`,
            body: `${so.itemsCount} item(s) · Net ৳${so.netTotal.toLocaleString('en-US')}.`,
            type: 'order_update' as const,
            link: '/seller/orders',
            read: false,
            createdAt: now,
          })),
        ];

        return {
          ...prev,
          orders: [newOrder, ...prev.orders],
          sellerOrders: [...newSellerOrders, ...prev.sellerOrders],
          products: prev.products.map((p) => {
            const dec = qtyByProd.get(p.id);
            if (!dec) return p;
            return {
              ...p,
              stock: Math.max(0, p.stock - dec),
              salesCount: p.salesCount + dec,
            };
          }),
          coupons: couponCheck.valid && couponCheck.coupon
            ? prev.coupons.map((c) =>
                c.id === couponCheck.coupon!.id ? { ...c, usedCount: c.usedCount + 1 } : c
              )
            : prev.coupons,
          notifications: [...nextNotifications, ...prev.notifications],
          cartByUser: { ...prev.cartByUser, [activeCartKey]: [] },
        };
      });

      if (!currentUser) {
        setSessionGuestOrderIds((prev) => [orderId, ...prev]);
      }

      // Record purchase interactions
      for (const it of items) {
        const prod = state.products.find((p) => p.id === it.productId);
        if (prod && currentUser) logInteraction(prod, 'purchase');
        if (currentUser) recordRecommendationEvent(it.productId, 'checkout', 'purchase');
      }

      // Persist order records to Firestore when signed in
      if (firebaseUser && !isDemoSession) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'orders', newOrder.id), {
            customerId: firebaseUser.uid,
            customerName: newOrder.customerName,
            customerPhone: newOrder.customerPhone,
            shippingAddress: newOrder.shippingAddress,
            trackingId: newOrder.trackingId,
            status: newOrder.status,
            paymentMethod: newOrder.paymentMethod,
            paymentStatus: newOrder.paymentStatus,
            subtotal: newOrder.subtotal,
            discountAmount: newOrder.discountAmount,
            shippingCost: newOrder.shippingCost,
            totalAmount: newOrder.totalAmount,
            couponCode: newOrder.couponCode ?? '',
            itemsCount: newOrder.itemsCount,
            createdAt: now,
            updatedAt: now,
          });
          for (const so of newSellerOrders) {
            batch.set(doc(db, 'sellerOrders', so.id), {
              orderId: so.orderId,
              customerId: firebaseUser.uid,
              sellerId: so.sellerId,
              shopId: so.shopId,
              shopName: so.shopName,
              trackingId: so.trackingId,
              status: so.status,
              subtotal: so.subtotal,
              discountAmount: so.discountAmount,
              netTotal: so.netTotal,
              itemsCount: so.itemsCount,
              createdAt: now,
              updatedAt: now,
            });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `orders/${newOrder.id}`);
        }
      }

      showToast(`Order ${trackingId} confirmed.`);
      return newOrder;
    },
    [cart, activeCartKey, state.products, currentUser, validateCoupon, logInteraction, recordRecommendationEvent, firebaseUser, isDemoSession, showToast]
  );

  const updateOrderStatusBySeller = useCallback(
    async (sellerOrderId: string, nextStatus: OrderStatus, note?: string) => {
      const target = state.sellerOrders.find((so) => so.id === sellerOrderId);
      if (!target) return;
      if (!canSellerTransitionOrder(target.status, nextStatus)) {
        showToast(`Cannot move order from ${ORDER_STATUS_LABELS[target.status]} to ${ORDER_STATUS_LABELS[nextStatus]}.`);
        return;
      }
      const now = new Date().toISOString();
      setState((prev) => {
        const nextSellerOrders = prev.sellerOrders.map((so) =>
          so.id === sellerOrderId
            ? {
                ...so,
                status: nextStatus,
                refundAmount: nextStatus === 'refunded' ? so.netTotal : so.refundAmount,
                updatedAt: now,
              }
            : so
        );
        const siblingStatuses = nextSellerOrders
          .filter((so) => so.orderId === target.orderId)
          .map((so) => so.status);
        const parentStatus = siblingStatuses.every((s) => s === 'delivered')
          ? 'delivered'
          : nextStatus;

        const nextOrders = prev.orders.map((o) =>
          o.id === target.orderId
            ? {
                ...o,
                status: parentStatus,
                paymentStatus: nextStatus === 'refunded' ? ('refunded' as const) : o.paymentStatus,
                timeline: [
                  ...o.timeline,
                  {
                    status: nextStatus,
                    location: `${target.shopName} Dispatch`,
                    note: note || `Simulated courier updated to ${ORDER_STATUS_LABELS[nextStatus]}.`,
                    timestamp: now,
                  },
                ],
                updatedAt: now,
              }
            : o
        );

        const notif: NotificationItem = {
          id: makeId('notif'),
          userId: target.customerId,
          title: `Order ${target.trackingId}: ${ORDER_STATUS_LABELS[nextStatus]}`,
          body: note || `${target.shopName} updated your shipment status.`,
          type: 'order_update',
          link: `/orders/${target.orderId}`,
          read: false,
          createdAt: now,
        };

        return {
          ...prev,
          sellerOrders: nextSellerOrders,
          orders: nextOrders,
          notifications: [notif, ...prev.notifications],
        };
      });

      if (firebaseUser && !isDemoSession) {
        updateDoc(doc(db, 'sellerOrders', sellerOrderId), {
          status: nextStatus,
          updatedAt: now,
        }).catch(() => {});
      }
      showToast(`Fulfillment updated to ${ORDER_STATUS_LABELS[nextStatus]}.`);
    },
    [state.sellerOrders, firebaseUser, isDemoSession, showToast]
  );

  const requestCustomerOrderAction = useCallback(
    async (orderId: string, nextStatus: 'cancelled' | 'return_requested') => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                timeline: [
                  ...o.timeline,
                  {
                    status: nextStatus,
                    location: 'Customer Portal',
                    note:
                      nextStatus === 'cancelled'
                        ? 'Customer requested order cancellation.'
                        : 'Customer requested return/refund inspection.',
                    timestamp: now,
                  },
                ],
                updatedAt: now,
              }
            : o
        ),
        sellerOrders: prev.sellerOrders.map((so) =>
          so.orderId === orderId ? { ...so, status: nextStatus, updatedAt: now } : so
        ),
      }));
      showToast(nextStatus === 'cancelled' ? 'Order cancelled.' : 'Return request submitted.');
    },
    [showToast]
  );

  const submitReview = useCallback(
    async (productId: string, orderId: string, rating: number, comment: string) => {
      if (!currentUser) throw new Error('Sign in required to review.');
      const prod = state.products.find((p) => p.id === productId);
      if (!prod) throw new Error('Product not found.');
      const duplicate = state.reviews.some(
        (r) => r.productId === productId && r.authorId === currentUser.uid
      );
      if (duplicate) throw new Error('You have already reviewed this piece.');

      const now = new Date().toISOString();
      const review: Review = {
        id: makeId('rev'),
        productId,
        shopId: prod.shopId,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        orderId,
        rating,
        comment: comment.trim().slice(0, 1500),
        verifiedPurchase: true,
        createdAt: now,
      };
      setState((prev) => {
        const nextReviews = [review, ...prev.reviews];
        const prodReviews = nextReviews.filter((r) => r.productId === productId);
        const avg = Math.round((prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length) * 10) / 10;
        return {
          ...prev,
          reviews: nextReviews,
          products: prev.products.map((p) =>
            p.id === productId ? { ...p, rating: avg, reviewCount: prodReviews.length } : p
          ),
        };
      });
      if (firebaseUser && !isDemoSession) {
        setDoc(doc(db, 'reviews', review.id), {
          productId,
          shopId: prod.shopId,
          authorId: firebaseUser.uid,
          authorName: currentUser.displayName,
          orderId,
          rating,
          comment: review.comment,
          verifiedPurchase: true,
          createdAt: now,
        }).catch(() => {});
      }
      showToast('Thank you for sharing your verified review.');
    },
    [currentUser, state.products, state.reviews, firebaseUser, isDemoSession, showToast]
  );

  // --- Seller Application & Portal ---
  const submitSellerApplication = useCallback(
    async (
      data: Omit<
        SellerApplication,
        'id' | 'ownerId' | 'status' | 'history' | 'createdAt' | 'updatedAt'
      > & { email: string; password?: string }
    ): Promise<SellerApplication> => {
      let ownerId = currentUser?.uid ?? `applicant-${Date.now().toString(36)}`;
      if (!firebaseUser && data.password && data.password.length >= 6) {
        pendingSignupNameRef.current = data.fullName.trim();
        try {
          const cred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
          await updateProfile(cred.user, { displayName: data.fullName.trim() });
          ownerId = cred.user.uid;
          const nowAuth = new Date().toISOString();
          await setDoc(doc(db, 'users', cred.user.uid), {
            uid: cred.user.uid,
            role: 'customer',
            displayName: data.fullName.trim(),
            photoURL: '',
            accountStatus: 'active',
            createdAt: nowAuth,
            updatedAt: nowAuth,
          });
          setFirebaseProfile({
            uid: cred.user.uid,
            role: 'customer',
            displayName: data.fullName.trim(),
            email: data.email.trim(),
            accountStatus: 'active',
            createdAt: nowAuth,
            updatedAt: nowAuth,
          });
        } catch {
          // If email/password auth isn't enabled yet in console, keep application workflow live locally
        } finally {
          pendingSignupNameRef.current = null;
        }
      }

      const now = new Date().toISOString();
      const app: SellerApplication = {
        id: makeId('app'),
        ownerId,
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        shopName: data.shopName.trim(),
        shopSlug: slugify(data.shopName),
        shopCategory: data.shopCategory,
        shopDescription: data.shopDescription.trim(),
        businessAddress: data.businessAddress.trim(),
        businessContact: data.businessContact.trim(),
        nidReference: data.nidReference.trim(),
        tradeLicenseReference: data.tradeLicenseReference.trim(),
        authDocReference: data.authDocReference.trim(),
        storefrontNote: data.storefrontNote?.trim(),
        status: 'pending',
        history: [
          {
            status: 'pending',
            note: 'Dedicated seller application submitted for review.',
            at: now,
            actor: data.fullName.trim(),
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => ({ ...prev, applications: [app, ...prev.applications], lastSubmittedAppId: app.id }));

      if (auth.currentUser) {
        setDoc(doc(db, 'sellerApplications', app.id), {
          ownerId: auth.currentUser.uid,
          fullName: app.fullName,
          email: app.email,
          phone: app.phone,
          shopName: app.shopName,
          shopSlug: app.shopSlug,
          shopCategory: app.shopCategory,
          shopDescription: app.shopDescription,
          businessAddress: app.businessAddress,
          businessContact: app.businessContact,
          nidReference: app.nidReference,
          tradeLicenseReference: app.tradeLicenseReference,
          authDocReference: app.authDocReference,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        }).catch(() => {});
      }

      showToast('Seller application submitted with Pending status.');
      return app;
    },
    [currentUser?.uid, firebaseUser, showToast]
  );

  const resubmitSellerApplication = useCallback(
    async (
      appId: string,
      updates: Partial<
        Pick<
          SellerApplication,
          | 'shopName'
          | 'shopDescription'
          | 'shopCategory'
          | 'businessAddress'
          | 'businessContact'
          | 'nidReference'
          | 'tradeLicenseReference'
          | 'authDocReference'
        >
      >
    ) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === appId
            ? {
                ...a,
                ...updates,
                status: 'pending',
                history: [
                  ...a.history,
                  {
                    status: 'pending',
                    note: 'Applicant updated requested details and resubmitted.',
                    at: now,
                    actor: a.fullName,
                  },
                ],
                updatedAt: now,
              }
            : a
        ),
      }));
      showToast('Application resubmitted for verification.');
    },
    [showToast]
  );

  const saveSellerProduct = useCallback(
    async (
      input: Omit<
        Product,
        | 'id'
        | 'sellerId'
        | 'shopId'
        | 'shopSlug'
        | 'shopName'
        | 'rating'
        | 'reviewCount'
        | 'viewsCount'
        | 'salesCount'
        | 'createdAt'
        | 'updatedAt'
      > & { id?: string }
    ): Promise<Product> => {
      if (!activeShop || activeShop.status !== 'active') {
        throw new Error('Only approved, active sellers can publish products.');
      }
      const now = new Date().toISOString();
      let saved: Product;

      if (input.id) {
        const existing = state.products.find((p) => p.id === input.id);
        if (!existing) throw new Error('Product not found.');
        saved = {
          ...existing,
          ...input,
          id: existing.id,
          updatedAt: now,
        };
        setState((prev) => ({
          ...prev,
          products: prev.products.map((p) => (p.id === saved.id ? saved : p)),
        }));
        showToast('Product updated in marketplace.');
      } else {
        saved = {
          ...input,
          id: makeId('prod'),
          sellerId: activeShop.ownerId,
          shopId: activeShop.id,
          shopSlug: activeShop.slug,
          shopName: activeShop.name,
          rating: 0,
          reviewCount: 0,
          viewsCount: 0,
          salesCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        setState((prev) => ({ ...prev, products: [saved, ...prev.products] }));
        showToast('Product published to central marketplace.');
      }

      if (firebaseUser && !isDemoSession) {
        setDoc(doc(db, 'products', saved.id), {
          sellerId: saved.sellerId,
          shopId: saved.shopId,
          shopSlug: saved.shopSlug,
          shopName: saved.shopName,
          title: saved.title,
          description: saved.description,
          categorySlug: saved.categorySlug,
          subcategory: saved.subcategory,
          gender: saved.gender,
          styles: saved.styles,
          colors: saved.colors,
          sizes: saved.sizes,
          price: saved.price,
          discountPrice: saved.discountPrice ?? saved.price,
          stock: saved.stock,
          images: saved.images,
          featured: saved.featured,
          status: saved.status,
          material: saved.material,
          sku: saved.sku,
          createdAt: saved.createdAt,
          updatedAt: now,
        }).catch(() => {});
      }

      return saved;
    },
    [activeShop, state.products, firebaseUser, isDemoSession, showToast]
  );

  const archiveProduct = useCallback(
    async (productId: string, nextStatus: Product['status']) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, status: nextStatus, updatedAt: now } : p
        ),
      }));
      showToast(`Product status set to ${nextStatus}.`);
    },
    [showToast]
  );

  const adjustInventory = useCallback(
    async (productId: string, newStock: number, reason: string) => {
      const prod = state.products.find((p) => p.id === productId);
      if (!prod) return;
      const clamped = Math.max(0, Math.round(newStock));
      const log: InventoryLog = {
        id: makeId('inv'),
        productId,
        productTitle: prod.title,
        sellerId: prod.sellerId,
        previousStock: prod.stock,
        newStock: clamped,
        delta: clamped - prod.stock,
        reason: reason.trim() || 'Manual stock adjustment',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, stock: clamped, updatedAt: log.createdAt } : p
        ),
        inventoryLogs: [log, ...prev.inventoryLogs],
      }));
      showToast(`Inventory updated for ${prod.title} (${clamped} units).`);
    },
    [state.products, showToast]
  );

  const createCoupon = useCallback(
    async (input: Omit<Coupon, 'id' | 'sellerId' | 'usedCount' | 'createdAt'>) => {
      if (!currentUser) return;
      const coupon: Coupon = {
        ...input,
        code: input.code.trim().toUpperCase(),
        id: makeId('cpn'),
        sellerId: currentUser.uid,
        shopId: activeShop?.id,
        shopName: activeShop?.name,
        usedCount: 0,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, coupons: [coupon, ...prev.coupons] }));
      showToast(`Coupon ${coupon.code} created.`);
    },
    [currentUser, activeShop, showToast]
  );

  const updateShopSettings = useCallback(
    async (
      shopId: string,
      updates: Partial<Pick<Shop, 'name' | 'description' | 'city' | 'contactEmail' | 'contactPhone' | 'policies'>>
    ) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        shops: prev.shops.map((s) => (s.id === shopId ? { ...s, ...updates, updatedAt: now } : s)),
      }));
      showToast('Store settings saved.');
    },
    [showToast]
  );

  // --- Admin Actions ---
  const appendAudit = (action: string, targetType: string, targetId: string, notes: string): AuditLog => ({
    id: makeId('aud'),
    adminId: currentUser?.uid ?? 'admin',
    adminEmail: currentUser?.email ?? 'admin@vestra.example',
    action,
    targetType,
    targetId,
    notes,
    createdAt: new Date().toISOString(),
  });

  const reviewSellerApplication = useCallback(
    async (appId: string, status: ApplicationStatus, reviewNotes: string) => {
      if (currentUser?.role !== 'admin') {
        showToast('Administrator privileges required.');
        return;
      }
      const target = state.applications.find((a) => a.id === appId);
      if (!target) return;
      const now = new Date().toISOString();
      const audit = appendAudit(`APPLICATION_${status.toUpperCase()}`, 'sellerApplication', appId, reviewNotes || status);

      setState((prev) => {
        const nextApps = prev.applications.map((a) =>
          a.id === appId
            ? {
                ...a,
                status,
                reviewNotes,
                history: [
                  ...a.history,
                  { status, note: reviewNotes || `Status updated to ${status}.`, at: now, actor: currentUser.displayName },
                ],
                updatedAt: now,
              }
            : a
        );

        let nextShops = prev.shops;
        let nextUsers = prev.usersDirectory;
        if (status === 'approved') {
          const exists = prev.shops.some((s) => s.slug === target.shopSlug || s.ownerId === target.ownerId);
          if (!exists) {
            const newShop: Shop = {
              id: `shop-${target.shopSlug}`,
              ownerId: target.ownerId,
              slug: target.shopSlug,
              name: target.shopName,
              description: target.shopDescription,
              category: target.shopCategory,
              city: target.businessAddress.split(',').pop()?.trim() || 'Dhaka',
              contactEmail: target.email,
              contactPhone: target.phone,
              policies: '7-day exchange policy on unworn items with original tags.',
              bannerUrl: '/src/assets/images/hero_vestra_campaign_1797613207866.jpg',
              status: 'active',
              rating: 5.0,
              reviewCount: 0,
              featured: false,
              createdAt: now,
              updatedAt: now,
            };
            nextShops = [newShop, ...prev.shops];
          }
          nextUsers = prev.usersDirectory.map((u) =>
            u.uid === target.ownerId ? { ...u, role: 'seller' } : u
          );
        }

        const notif: NotificationItem = {
          id: makeId('notif'),
          userId: target.ownerId,
          title: `Seller Application: ${status.replace(/_/g, ' ')}`,
          body: reviewNotes || `Your application for ${target.shopName} has been updated.`,
          type: 'application',
          link: status === 'approved' ? '/seller/dashboard' : '/seller/application-status',
          read: false,
          createdAt: now,
        };

        return {
          ...prev,
          applications: nextApps,
          shops: nextShops,
          usersDirectory: nextUsers,
          auditLogs: [audit, ...prev.auditLogs],
          notifications: [notif, ...prev.notifications],
        };
      });

      showToast(`${target.shopName} marked as ${status.replace(/_/g, ' ')}.`);
    },
    [currentUser, state.applications, showToast]
  );

  const toggleUserSuspension = useCallback(
    async (uid: string) => {
      if (currentUser?.role !== 'admin') return;
      const target = state.usersDirectory.find((u) => u.uid === uid);
      if (!target) return;
      const next = target.accountStatus === 'active' ? 'suspended' : 'active';
      setState((prev) => ({
        ...prev,
        usersDirectory: prev.usersDirectory.map((u) =>
          u.uid === uid ? { ...u, accountStatus: next } : u
        ),
        auditLogs: [
          appendAudit(`USER_${next.toUpperCase()}`, 'user', uid, `${target.displayName} set to ${next}`),
          ...prev.auditLogs,
        ],
      }));
      showToast(`${target.displayName} is now ${next}.`);
    },
    [currentUser, state.usersDirectory, showToast]
  );

  const toggleShopSuspension = useCallback(
    async (shopId: string) => {
      if (currentUser?.role !== 'admin') return;
      const target = state.shops.find((s) => s.id === shopId);
      if (!target) return;
      const next = target.status === 'active' ? 'suspended' : 'active';
      setState((prev) => ({
        ...prev,
        shops: prev.shops.map((s) => (s.id === shopId ? { ...s, status: next } : s)),
        auditLogs: [
          appendAudit(`SHOP_${next.toUpperCase()}`, 'shop', shopId, `${target.name} set to ${next}`),
          ...prev.auditLogs,
        ],
      }));
      showToast(`${target.name} is now ${next}.`);
    },
    [currentUser, state.shops, showToast]
  );

  const addCategory = useCallback(
    async (name: string, description: string) => {
      if (currentUser?.role !== 'admin') return;
      const slug = slugify(name);
      if (!slug || state.categories.some((c) => c.slug === slug)) {
        showToast('Category already exists or name is invalid.');
        return;
      }
      setState((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          {
            slug,
            name: name.trim(),
            description: description.trim(),
            featured: false,
            imageUrl: '/src/assets/images/hero_vestra_campaign_1797613207866.jpg',
          },
        ],
        auditLogs: [appendAudit('CATEGORY_CREATED', 'category', slug, name), ...prev.auditLogs],
      }));
      showToast(`Category "${name}" added.`);
    },
    [currentUser, state.categories, showToast]
  );

  const resolveReport = useCallback(
    async (reportId: string, status: ReportItem['status'], resolutionNote: string) => {
      if (currentUser?.role !== 'admin') return;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        reports: prev.reports.map((r) =>
          r.id === reportId ? { ...r, status, resolutionNote, updatedAt: now } : r
        ),
        auditLogs: [
          appendAudit(`REPORT_${status.toUpperCase()}`, 'report', reportId, resolutionNote),
          ...prev.auditLogs,
        ],
      }));
      showToast(`Report updated to ${status}.`);
    },
    [currentUser, showToast]
  );

  const submitReport = useCallback(
    async (input: Omit<ReportItem, 'id' | 'reporterId' | 'reporterName' | 'status' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const rep: ReportItem = {
        ...input,
        id: makeId('rep'),
        reporterId: currentUser?.uid ?? 'guest',
        reporterName: currentUser?.displayName ?? 'Shopper',
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({ ...prev, reports: [rep, ...prev.reports] }));
      showToast('Report submitted for moderation review.');
    },
    [currentUser, showToast]
  );

  // Explicit admin-only guarded seed sync (<= 10 core docs per quota efficiency guidelines)
  const syncSeedToFirestore = useCallback(async (): Promise<string> => {
    if (!firebaseUser || currentUser?.role !== 'admin') {
      return 'Sign in with the verified administrator account to sync core seed records to Firestore.';
    }
    const sentinel = await getDoc(doc(db, 'auditLogs', 'seed-sentinel-v1')).catch(() => null);
    if (sentinel?.exists()) {
      return 'Core seed records are already synced in Firestore.';
    }
    const batch = writeBatch(db);
    const now = new Date().toISOString();
    for (const shop of SEED_SHOPS.slice(0, 6)) {
      batch.set(doc(db, 'shops', shop.id), {
        ownerId: shop.ownerId,
        slug: shop.slug,
        name: shop.name,
        description: shop.description,
        category: shop.category,
        city: shop.city,
        status: shop.status,
        rating: shop.rating,
        reviewCount: shop.reviewCount,
        featured: shop.featured,
        createdAt: now,
        updatedAt: now,
      });
    }
    batch.set(doc(db, 'auditLogs', 'seed-sentinel-v1'), {
      adminId: firebaseUser.uid,
      action: 'CORE_SEED_SYNC',
      targetType: 'system',
      targetId: 'seed-sentinel-v1',
      notes: 'Synced initial 6 storefronts to Firestore.',
      createdAt: now,
    });
    await batch.commit();
    return 'Synced 6 core storefronts and sentinel record to Firestore.';
  }, [firebaseUser, currentUser?.role]);

  // --- Messaging ---
  const startConversation = useCallback(
    (shopId: string, productId?: string, orderId?: string): string => {
      const shop = state.shops.find((s) => s.id === shopId);
      if (!shop) return '';
      if (!currentUser) {
        showToast('Please sign in to message an atelier.');
        return '';
      }
      const customerId = currentUser.uid;
      const customerName = currentUser.displayName;
      const existing = state.conversations.find(
        (c) => c.shopId === shopId && c.customerId === customerId
      );
      if (existing) return existing.id;
      const prod = productId ? state.products.find((p) => p.id === productId) : undefined;
      const now = new Date().toISOString();
      const conv: Conversation = {
        id: makeId('conv'),
        customerId,
        customerName,
        sellerId: shop.ownerId,
        shopId: shop.id,
        shopName: shop.name,
        productId,
        productTitle: prod?.title,
        orderId,
        lastMessage: 'Conversation started.',
        unreadByCustomer: false,
        unreadBySeller: false,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({ ...prev, conversations: [conv, ...prev.conversations] }));
      return conv.id;
    },
    [state.shops, state.conversations, state.products, currentUser]
  );

  const sendMessage = useCallback(
    async (conversationId: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      const conv = state.conversations.find((c) => c.id === conversationId);
      if (!conv) return;
      const senderId = currentUser?.uid ?? conv.customerId;
      const senderRole = currentUser?.role ?? 'customer';
      const senderName = currentUser?.displayName ?? conv.customerName;
      const now = new Date().toISOString();
      const msg: ChatMessage = {
        id: makeId('msg'),
        conversationId,
        senderId,
        senderRole,
        senderName,
        body: trimmed.slice(0, 2000),
        createdAt: now,
      };

      const recipientId = senderId === conv.sellerId ? conv.customerId : conv.sellerId;
      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, msg],
        conversations: prev.conversations.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                lastMessage: msg.body,
                unreadByCustomer: senderId === conv.sellerId,
                unreadBySeller: senderId !== conv.sellerId,
                updatedAt: now,
              }
            : c
        ),
        notifications: [
          {
            id: makeId('notif'),
            userId: recipientId,
            title: `Message from ${senderName}`,
            body: msg.body.slice(0, 120),
            type: 'message',
            link: senderRole === 'seller' ? '/messages' : '/seller/messages',
            read: false,
            createdAt: now,
          },
          ...prev.notifications,
        ],
      }));
    },
    [state.conversations, currentUser]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.uid ? { ...n, read: true } : n
      ),
    }));
  }, [currentUser]);

  const value: VestraContextValue = {
    authReady,
    firebaseUser,
    currentUser,
    isDemoSession,
    activeShop,
    myApplication,
    lastSubmittedAppId: state.lastSubmittedAppId,
    sessionGuestOrderIds,
    signInWithGoogle,
    signInEmail,
    registerCustomerEmail,
    resetPassword,
    switchDemoPersona,
    logout,
    updateCurrentProfile,
    toast,
    showToast,
    shops: state.shops,
    categories: state.categories,
    products: state.products,
    applications: state.applications,
    orders: state.orders,
    sellerOrders: state.sellerOrders,
    reviews: state.reviews,
    coupons: state.coupons,
    cart,
    wishlist,
    recentlyViewed,
    currentPreferences,
    interactions: state.interactions,
    recommendationEvents: state.recommendationEvents,
    conversations: state.conversations,
    messages: state.messages,
    notifications: state.notifications,
    reports: state.reports,
    auditLogs: state.auditLogs,
    inventoryLogs: state.inventoryLogs,
    usersDirectory: state.usersDirectory,
    recommendations,
    addToCart,
    updateCartQty,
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
    adjustInventory,
    createCoupon,
    updateShopSettings,
    reviewSellerApplication,
    toggleUserSuspension,
    toggleShopSuspension,
    addCategory,
    resolveReport,
    submitReport,
    syncSeedToFirestore,
    startConversation,
    sendMessage,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <VestraContext.Provider value={value}>{children}</VestraContext.Provider>;
};

export function useVestra(): VestraContextValue {
  const ctx = useContext(VestraContext);
  if (!ctx) throw new Error('useVestra must be used inside VestraProvider');
  return ctx;
}
