import type {
  Conversation,
  NotificationItem,
  Order,
  SellerApplication,
  SellerOrder,
  Shop,
  UserProfile,
} from '../types/vestra';

/**
 * Resolves the authoritative display name during Firebase Auth sign-in/sign-up,
 * ensuring an explicit name supplied during registration always wins over the
 * email-prefix fallback before async updateProfile() settles.
 */
export function resolveSignupDisplayName(input: {
  pendingName?: string | null;
  firestoreName?: string | null;
  authDisplayName?: string | null;
  email?: string | null;
}): string {
  const clean = (v?: string | null) => (typeof v === 'string' ? v.trim() : '');
  const pending = clean(input.pendingName);
  if (pending) return pending;

  const authName = clean(input.authDisplayName);
  const stored = clean(input.firestoreName);

  // If Firestore has a real name that isn't just an accidental email prefix, prefer it
  const emailPrefix = clean(input.email).split('@')[0]?.toLowerCase() ?? '';
  if (stored && (stored.toLowerCase() !== emailPrefix || !authName)) {
    return stored;
  }
  if (authName) return authName;
  if (stored) return stored;
  if (emailPrefix) return emailPrefix;
  return 'VESTRA Member';
}

export function scopeOrdersForUser(orders: Order[], user: UserProfile | null): Order[] {
  if (!user) return [];
  if (user.role === 'admin') return orders;
  return orders.filter((o) => o.customerId === user.uid);
}

export function canUserViewOrder(
  order: Order,
  sellerOrders: SellerOrder[],
  user: UserProfile | null,
  sessionGuestOrderIds: string[] = []
): boolean {
  if (sessionGuestOrderIds.includes(order.id)) return true;
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (order.customerId === user.uid) return true;
  if (user.role === 'seller') {
    return sellerOrders.some((so) => so.orderId === order.id && so.sellerId === user.uid);
  }
  return false;
}

export function scopeConversationsForUser(
  conversations: Conversation[],
  user: UserProfile | null,
  activeShop: Shop | null,
  sellerMode: boolean
): Conversation[] {
  if (!user) return [];
  if (sellerMode) {
    if (activeShop) return conversations.filter((c) => c.shopId === activeShop.id);
    if (user.role === 'admin') return conversations;
    return [];
  }
  if (user.role === 'admin') return conversations;
  return conversations.filter((c) => c.customerId === user.uid || c.sellerId === user.uid);
}

export function scopeNotificationsForUser(
  notifications: NotificationItem[],
  user: UserProfile | null
): NotificationItem[] {
  if (!user) return [];
  return notifications.filter((n) => n.userId === user.uid);
}

export function findVisibleSellerApplication(
  applications: SellerApplication[],
  user: UserProfile | null,
  submittedAppId?: string | null
): SellerApplication | null {
  if (user) {
    const owned = applications.find(
      (a) => a.ownerId === user.uid || a.email.toLowerCase() === user.email.toLowerCase()
    );
    if (owned) return owned;
  }
  if (submittedAppId) {
    return applications.find((a) => a.id === submittedAppId) ?? null;
  }
  return null;
}

export function getAuthErrorMessage(err: unknown, mode: 'login' | 'register' = 'login'): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
  const raw = err instanceof Error ? err.message : '';
  if (code === 'auth/operation-not-allowed' || raw.includes('operation-not-allowed')) {
    return mode === 'register'
      ? 'Email/Password registration requires enabling Email/Password in Firebase Console → Authentication → Sign-in method. You can register right away using Google Sign-In.'
      : 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In or enable Email/Password under Firebase Auth → Sign-in method.';
  }
  if (code === 'auth/email-already-in-use') return 'An account with this email already exists. Please sign in instead.';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') return 'Incorrect email or password.';
  if (code === 'auth/user-not-found') return 'No account found with this email address.';
  if (code === 'auth/weak-password') return 'Password must be at least 6 characters long.';
  if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
  if (code === 'auth/popup-closed-by-user') return 'Google sign-in popup was closed before finishing.';
  return raw || 'Authentication failed. Please try again.';
}
