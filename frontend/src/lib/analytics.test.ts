import test from 'node:test';
import assert from 'node:assert/strict';
import { canSellerTransitionOrder, computeSellerAnalytics } from './analytics';
import type { Product, SellerOrder } from '../types/vestra';

const prod: Product = {
  id: 'p1',
  sellerId: 's1',
  shopId: 'sh1',
  shopSlug: 's1',
  shopName: 'Studio One',
  title: 'Linen Shirt',
  description: 'desc',
  categorySlug: 'menswear',
  subcategory: 'Shirts',
  gender: 'men',
  styles: ['minimalist'],
  colors: ['White'],
  sizes: ['M'],
  price: 2000,
  stock: 3,
  images: [],
  material: 'Linen',
  sku: 'S1',
  featured: false,
  rating: 4.8,
  reviewCount: 4,
  viewsCount: 100,
  salesCount: 2,
  status: 'active',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const makeSO = (id: string, customerId: string, status: SellerOrder['status'], subtotal: number, discount: number): SellerOrder => ({
  id,
  orderId: `o-${id}`,
  customerId,
  customerName: customerId,
  sellerId: 's1',
  shopId: 'sh1',
  shopName: 'Studio One',
  trackingId: `T-${id}`,
  status,
  subtotal,
  discountAmount: discount,
  refundAmount: status === 'refunded' ? subtotal - discount : 0,
  netTotal: subtotal - discount,
  itemsCount: 1,
  items: [
    {
      productId: 'p1',
      title: 'Linen Shirt',
      image: '',
      shopId: 'sh1',
      shopName: 'Studio One',
      sellerId: 's1',
      size: 'M',
      color: 'White',
      quantity: 1,
      unitPrice: subtotal,
      lineTotal: subtotal,
    },
  ],
  createdAt: '2026-12-10T00:00:00.000Z',
  updatedAt: '2026-12-10T00:00:00.000Z',
});

test('seller analytics excludes cancelled and refunded orders from net revenue', () => {
  const orders: SellerOrder[] = [
    makeSO('1', 'c1', 'delivered', 2000, 200),
    makeSO('2', 'c1', 'processing', 3000, 0),
    makeSO('3', 'c2', 'cancelled', 4000, 0),
    makeSO('4', 'c3', 'refunded', 1500, 0),
  ];
  const m = computeSellerAnalytics(orders, [prod], 'all');
  assert.equal(m.grossSales, 5000);
  assert.equal(m.totalDiscounts, 200);
  assert.equal(m.totalRefunds, 1500);
  assert.equal(m.netRevenue, 4800);
  assert.equal(m.averageOrderValue, 2400);
  assert.equal(m.cancelledOrders, 1);
  assert.equal(m.completedOrders, 1);
  assert.equal(m.pendingOrders, 1);
  assert.equal(m.lowStockProducts.length, 1);
  assert.equal(m.repeatCustomerRate, 33.3);
});

test('order fulfillment transitions block terminal state overrides', () => {
  assert.equal(canSellerTransitionOrder('order_placed', 'confirmed'), true);
  assert.equal(canSellerTransitionOrder('confirmed', 'processing'), true);
  assert.equal(canSellerTransitionOrder('delivered', 'cancelled'), false);
  assert.equal(canSellerTransitionOrder('refunded', 'delivered'), false);
  assert.equal(canSellerTransitionOrder('cancelled', 'confirmed'), false);
});
