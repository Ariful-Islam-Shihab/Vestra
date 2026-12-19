export type UserRole = 'customer' | 'seller' | 'admin';
export type AccountStatus = 'active' | 'suspended';

export type ApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'requires_info'
  | 'suspended';

export type OrderStatus =
  | 'order_placed'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'refund_processing'
  | 'refunded';

export type PaymentMethod = 'cod' | 'simulated_online';
export type PaymentStatus = 'pending' | 'simulated_paid' | 'refunded';
export type Gender = 'men' | 'women' | 'kids' | 'unisex';

export type FashionStyle =
  | 'minimalist'
  | 'casual'
  | 'streetwear'
  | 'formal'
  | 'smart-casual'
  | 'traditional'
  | 'vintage'
  | 'luxury';

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface UserProfile {
  uid: string;
  role: UserRole;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  accountStatus: AccountStatus;
  suspensionReason?: string;
  addresses?: SavedAddress[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface SellerApplication {
  id: string;
  ownerId: string;
  fullName: string;
  email: string;
  phone: string;
  shopName: string;
  shopSlug: string;
  shopCategory: string;
  shopDescription: string;
  businessAddress: string;
  businessContact: string;
  nidReference: string;
  tradeLicenseReference: string;
  authDocReference: string;
  storefrontNote?: string;
  status: ApplicationStatus;
  reviewNotes?: string;
  history: { status: ApplicationStatus; note: string; at: string; actor: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface Shop {
  id: string;
  ownerId: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  city: string;
  contactEmail: string;
  contactPhone: string;
  policies: string;
  logoUrl?: string;
  bannerUrl: string;
  status: 'active' | 'suspended';
  rating: number;
  reviewCount: number;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  featured: boolean;
  imageUrl: string;
}

export interface Product {
  id: string;
  sellerId: string;
  shopId: string;
  shopSlug: string;
  shopName: string;
  title: string;
  description: string;
  categorySlug: string;
  subcategory: string;
  gender: Gender;
  styles: FashionStyle[];
  colors: string[];
  sizes: string[];
  price: number;
  discountPrice?: number;
  stock: number;
  images: string[];
  imageTone?: string;
  material: string;
  sku: string;
  featured: boolean;
  rating: number;
  reviewCount: number;
  viewsCount: number;
  salesCount: number;
  status: 'active' | 'draft' | 'archived' | 'removed';
  isSeeded?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  sellerId: string;
  shopId: string;
  shopName: string;
  shopSlug: string;
  title: string;
  image: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

export interface TrackingEvent {
  status: OrderStatus;
  location: string;
  note: string;
  timestamp: string;
}

export interface OrderItemSnapshot {
  productId: string;
  title: string;
  image: string;
  shopId: string;
  shopName: string;
  sellerId: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  deliveryInstructions?: string;
  trackingId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  couponCode?: string;
  items: OrderItemSnapshot[];
  itemsCount: number;
  timeline: TrackingEvent[];
  attributedRecommendation?: boolean;
  isSeeded?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SellerOrder {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  sellerId: string;
  shopId: string;
  shopName: string;
  trackingId: string;
  status: OrderStatus;
  subtotal: number;
  discountAmount: number;
  refundAmount: number;
  netTotal: number;
  itemsCount: number;
  items: OrderItemSnapshot[];
  isSeeded?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  shopId: string;
  authorId: string;
  authorName: string;
  orderId: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface UserPreferences {
  userId: string;
  categories: string[];
  styles: FashionStyle[];
  colors: string[];
  minBudget: number;
  maxBudget: number;
  sizes: string[];
  preferredShops: string[];
  naturalLanguagePrompt?: string;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export type InteractionEventType =
  | 'view'
  | 'wishlist'
  | 'cart'
  | 'purchase'
  | 'dislike'
  | 'click_rec';

export interface UserInteraction {
  id: string;
  userId: string;
  productId: string;
  eventType: InteractionEventType;
  categorySlug: string;
  section?: string;
  createdAt: string;
}

export type RecommendationEventType =
  | 'impression'
  | 'click'
  | 'add_to_cart'
  | 'purchase'
  | 'dismiss';

export interface RecommendationEvent {
  id: string;
  userId: string;
  productId: string;
  section: string;
  eventType: RecommendationEventType;
  isNewUser?: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  sellerId: string;
  shopId?: string;
  shopName?: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  createdAt: string;
}

export interface Conversation {
  id: string;
  customerId: string;
  customerName: string;
  sellerId: string;
  shopId: string;
  shopName: string;
  productId?: string;
  productTitle?: string;
  orderId?: string;
  lastMessage: string;
  unreadByCustomer: boolean;
  unreadBySeller: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderRole: UserRole;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'order_update' | 'message' | 'application' | 'promo' | 'system';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'product' | 'shop' | 'order' | 'review' | 'user';
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  notes: string;
  createdAt: string;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productTitle: string;
  sellerId: string;
  previousStock: number;
  newStock: number;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  commissionRatePercent: number;
  allowNewSellerApplications: boolean;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  sessions: SessionRecord[];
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
  settings: PlatformSettings;
}
