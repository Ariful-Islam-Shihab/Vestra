# VESTRA Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. A user document can only be created with `role: "customer"` (never `"admin"` or self-approved `"seller"`).
2. A seller application must begin with `status: "pending"` and `ownerId == request.auth.uid`.
3. Only a verified administrator (`admins/{uid}` or verified runtime admin email) can approve/reject seller applications or suspend accounts/shops.
4. Products can only be published/modified by their owning approved seller or an admin.
5. Parent orders belong to `customerId == request.auth.uid`; customers cannot alter fulfillment statuses or payment statuses after creation.
6. Seller fulfillment records (`sellerOrders`) can only be read or updated by the matching `sellerId`, the order's `customerId` (read only), or an admin.
7. Conversations and their messages subcollections are strictly gated to `customerId`, `sellerId`, or admin.
8. PII (`email`, `phone`, `defaultAddress`) is isolated under `/users/{userId}/private/info` and readable only by owner or admin.
9. Audit logs can only be created and read by admins; they are immutable.
10. Every string field is bounded with `.size() <= MAX` and every document ID matches `^[a-zA-Z0-9_\-]+$`.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Admin Escalation**: `{ uid: "u1", role: "admin", displayName: "Attacker", accountStatus: "active" }` on `/users/u1` create.
2. **Shadow Field Injection**: `{ uid: "u1", role: "customer", isVerified: true, displayName: "User", accountStatus: "active" }` on `/users/u1`.
3. **Self-Approved Seller Application**: `{ ownerId: "u2", shopName: "Scam", shopSlug: "scam", status: "approved" }`.
4. **Cross-Seller Product Edit**: Seller B updating `/products/prod_from_seller_A` `price: 1`.
5. **Cross-User Order Read**: Customer B reading `/orders/order_owned_by_A`.
6. **Customer Status Manipulation**: Customer A updating `/orders/order_A` `status: "delivered"`.
7. **PII Blanket Read**: Customer B reading `/users/u1/private/info`.
8. **Unauthorized Message Snooping**: User C reading `/conversations/conv_A_B/messages/m1`.
9. **Spoofed Sender ID**: User A writing `{ senderId: "seller_B", body: "Free refund" }` in conversation.
10. **ID Poisoning**: Document ID of length 300 characters or containing spaces/symbols on `/products/{productId}`.
11. **Non-Admin Audit Log Forgery**: Customer A writing to `/auditLogs/log1`.
12. **Terminal State Overwrite**: Seller changing a `refunded` order back to `delivered`.
