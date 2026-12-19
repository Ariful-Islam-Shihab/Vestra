import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canUserViewOrder,
  findVisibleSellerApplication,
  resolveSignupDisplayName,
  scopeConversationsForUser,
  scopeNotificationsForUser,
  scopeOrdersForUser,
} from './session.ts';
import type {
  Conversation,
  NotificationItem,
  Order,
  SellerApplication,
  SellerOrder,
  Shop,
  UserProfile,
} from '../types/vestra.ts';

const customerA: UserProfile = {
  uid: 'cust-a',
  role: 'customer',
  displayName: 'Ananya Chowdhury',
  email: 'ananya@example.com',
  accountStatus: 'active',
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
};

const sellerA: UserProfile = {
  uid: 'seller-a',
  role: 'seller',
  displayName: 'Soraia Studio',
  email: 'soraia@example.com',
  accountStatus: 'active',
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
};

const adminUser: UserProfile = {
  uid: 'admin-1',
  role: 'admin',
  displayName: 'Platform Admin',
  email: 'admin@example.com',
  accountStatus: 'active',
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
};

describe('resolveSignupDisplayName', () => {
  it('prefers explicit pending sign-up name over email prefix during async auth race', () => {
    const name = resolveSignupDisplayName({
      pendingName: '  Farhana Rahman  ',
      firestoreName: 'farhana99',
      authDisplayName: null,
      email: 'farhana99@gmail.com',
    });
    assert.equal(name, 'Farhana Rahman');
  });

  it('prefers real auth displayName over accidental email-prefix stored in Firestore', () => {
    const name = resolveSignupDisplayName({
      firestoreName: 'shihab',
      authDisplayName: 'Shihab Ahmed',
      email: 'shihab@bscse.uiu.ac.bd',
    });
    assert.equal(name, 'Shihab Ahmed');
  });

  it('preserves user-edited custom Firestore displayName over auth displayName', () => {
    const name = resolveSignupDisplayName({
      firestoreName: 'A. S. Chowdhury',
      authDisplayName: 'Ananya Chowdhury',
      email: 'ananya@example.com',
    });
    assert.equal(name, 'A. S. Chowdhury');
  });
});

describe('Signed-out isolation helpers', () => {
  const sampleOrders = [
    { id: 'o1', customerId: 'cust-a' },
    { id: 'o2', customerId: 'cust-b' },
  ] as Order[];

  const sampleSellerOrders = [
    { id: 'so1', orderId: 'o1', sellerId: 'seller-a' },
  ] as SellerOrder[];

  const sampleConvs = [
    { id: 'c1', customerId: 'cust-a', sellerId: 'seller-a', shopId: 'shop-a' },
    { id: 'c2', customerId: 'cust-b', sellerId: 'seller-b', shopId: 'shop-b' },
  ] as Conversation[];

  const sampleNotifs = [
    { id: 'n1', userId: 'cust-a' },
    { id: 'n2', userId: 'seller-a' },
  ] as NotificationItem[];

  const sampleApps = [
    { id: 'app-1', ownerId: 'other-user', email: 'other@example.com' },
    { id: 'app-2', ownerId: 'cust-a', email: 'ananya@example.com' },
  ] as SellerApplication[];

  const shopA = { id: 'shop-a', ownerId: 'seller-a' } as Shop;

  it('returns empty orders, conversations, notifications, and applications for signed-out guests', () => {
    assert.deepEqual(scopeOrdersForUser(sampleOrders, null), []);
    assert.deepEqual(scopeConversationsForUser(sampleConvs, null, null, false), []);
    assert.deepEqual(scopeNotificationsForUser(sampleNotifs, null), []);
    assert.equal(findVisibleSellerApplication(sampleApps, null, null), null);
    assert.equal(canUserViewOrder(sampleOrders[0], sampleSellerOrders, null, []), false);
  });

  it('scopes orders, conversations, notifications, and applications strictly to the active user', () => {
    assert.deepEqual(scopeOrdersForUser(sampleOrders, customerA).map((o) => o.id), ['o1']);
    assert.deepEqual(scopeOrdersForUser(sampleOrders, adminUser).map((o) => o.id), ['o1', 'o2']);
    assert.equal(canUserViewOrder(sampleOrders[0], sampleSellerOrders, sellerA, []), true);
    assert.equal(canUserViewOrder(sampleOrders[1], sampleSellerOrders, sellerA, []), false);
    assert.equal(canUserViewOrder(sampleOrders[1], sampleSellerOrders, null, ['o2']), true);
    assert.deepEqual(
      scopeConversationsForUser(sampleConvs, sellerA, shopA, true).map((c) => c.id),
      ['c1']
    );
    assert.deepEqual(scopeNotificationsForUser(sampleNotifs, customerA).map((n) => n.id), ['n1']);
    assert.equal(findVisibleSellerApplication(sampleApps, customerA)?.id, 'app-2');
    assert.equal(findVisibleSellerApplication(sampleApps, null, 'app-1')?.id, 'app-1');
  });
});
