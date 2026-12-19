import crypto from 'crypto';
import type { OrderStatus, Product } from '../types.js';

export function makeId(prefix: string): string {
  const rand = crypto.randomBytes(4).toString('hex');
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function generateTrackingId(): string {
  const num = crypto.randomInt(100000, 999999);
  return `VST-${num}`;
}

export function getEffectivePrice(p: Pick<Product, 'price' | 'discountPrice'>): number {
  if (typeof p.discountPrice === 'number' && p.discountPrice > 0 && p.discountPrice < p.price) {
    return p.discountPrice;
  }
  return p.price;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  order_placed: 'Order Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return Requested',
  refund_processing: 'Refund Processing',
  refunded: 'Refunded',
};

export const SELLER_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  order_placed: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: ['return_requested'],
  return_requested: ['refund_processing', 'delivered'],
  refund_processing: ['refunded'],
  refunded: [],
  cancelled: [],
};

export function canSellerTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return (SELLER_ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}

export function safeTrim(value: unknown, max = 1000): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
