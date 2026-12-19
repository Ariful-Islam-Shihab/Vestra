import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRecommendationMetrics,
  getSimilarProducts,
  scoreProductsForUser,
} from './recommendation';
import type { Product, RecommendationEvent, UserInteraction, UserPreferences } from '../types/vestra';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    sellerId: 's1',
    shopId: 'sh1',
    shopSlug: 'monolith',
    shopName: 'Monolith',
    title: 'Minimalist Oversized Shirt',
    description: 'Neutral organic cotton shirt',
    categorySlug: 'menswear',
    subcategory: 'Shirts',
    gender: 'men',
    styles: ['minimalist', 'casual'],
    colors: ['Beige', 'Gray'],
    sizes: ['M', 'L'],
    price: 2000,
    discountPrice: 1800,
    stock: 10,
    images: [],
    material: 'Cotton',
    sku: 'SKU-1',
    featured: true,
    rating: 4.9,
    reviewCount: 20,
    viewsCount: 200,
    salesCount: 40,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'p2',
    sellerId: 's2',
    shopId: 'sh2',
    shopSlug: 'kora',
    shopName: 'Kora',
    title: 'Streetwear Graphic Hoodie',
    description: 'Heavyweight oversized hoodie',
    categorySlug: 'streetwear',
    subcategory: 'Hoodies',
    gender: 'women',
    styles: ['streetwear', 'casual'],
    colors: ['Pastels', 'Black'],
    sizes: ['S', 'M'],
    price: 2600,
    stock: 15,
    images: [],
    material: 'Fleece',
    sku: 'SKU-2',
    featured: false,
    rating: 4.7,
    reviewCount: 14,
    viewsCount: 300,
    salesCount: 35,
    status: 'active',
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'p3',
    sellerId: 's3',
    shopId: 'sh3',
    shopSlug: 'loom',
    shopName: 'Dhaka Loom',
    title: 'Handloom Jamdani Saree',
    description: 'Traditional silk-cotton saree',
    categorySlug: 'traditional',
    subcategory: 'Saree',
    gender: 'women',
    styles: ['traditional', 'luxury'],
    colors: ['Brown', 'Beige'],
    sizes: ['Free Size'],
    price: 15000,
    stock: 3,
    images: [],
    material: 'Silk-Cotton',
    sku: 'SKU-3',
    featured: true,
    rating: 5.0,
    reviewCount: 10,
    viewsCount: 150,
    salesCount: 12,
    status: 'active',
    createdAt: '2026-01-03T00:00:00.000Z',
    updatedAt: '2026-01-03T00:00:00.000Z',
  },
];

test('different customer onboarding preferences produce distinct top recommendations', () => {
  const prefMinimalistMen: UserPreferences = {
    userId: 'u-a',
    categories: ['menswear'],
    styles: ['minimalist'],
    colors: ['Gray', 'Beige'],
    minBudget: 500,
    maxBudget: 3000,
    sizes: ['L'],
    preferredShops: [],
    onboardingCompleted: true,
    updatedAt: '2026-01-10T00:00:00.000Z',
  };
  const prefStreetwearWomen: UserPreferences = {
    userId: 'u-b',
    categories: ['streetwear'],
    styles: ['streetwear'],
    colors: ['Pastels', 'Black'],
    minBudget: 500,
    maxBudget: 3000,
    sizes: ['S'],
    preferredShops: [],
    onboardingCompleted: true,
    updatedAt: '2026-01-10T00:00:00.000Z',
  };

  const resA = scoreProductsForUser(sampleProducts, prefMinimalistMen, [], []);
  const resB = scoreProductsForUser(sampleProducts, prefStreetwearWomen, [], []);

  assert.equal(resA[0].product.id, 'p1');
  assert.equal(resB[0].product.id, 'p2');
  assert.ok(resA[0].reasons.length > 0);
});

test('disliked product is suppressed from recommendations', () => {
  const interactions: UserInteraction[] = [
    {
      id: 'i1',
      userId: 'u-a',
      productId: 'p1',
      eventType: 'dislike',
      categorySlug: 'menswear',
      createdAt: '2026-01-11T00:00:00.000Z',
    },
  ];
  const res = scoreProductsForUser(sampleProducts, null, interactions, []);
  assert.equal(res.some((r) => r.product.id === 'p1'), false);
});

test('similar products excludes target product', () => {
  const sims = getSimilarProducts(sampleProducts[0], sampleProducts, 2);
  assert.equal(sims.length, 2);
  assert.equal(sims.some((s) => s.product.id === 'p1'), false);
});

test('recommendation metrics calculate CTR, ATC rate, and coverage accurately', () => {
  const events: RecommendationEvent[] = [
    { id: '1', userId: 'u1', productId: 'p1', section: 'Rec', eventType: 'impression', isNewUser: true, createdAt: '2026-01-01T00:00:00Z' },
    { id: '2', userId: 'u1', productId: 'p2', section: 'Rec', eventType: 'impression', isNewUser: false, createdAt: '2026-01-01T00:00:00Z' },
    { id: '3', userId: 'u1', productId: 'p1', section: 'Rec', eventType: 'click', isNewUser: true, createdAt: '2026-01-01T00:00:00Z' },
    { id: '4', userId: 'u1', productId: 'p1', section: 'Rec', eventType: 'add_to_cart', isNewUser: true, createdAt: '2026-01-01T00:00:00Z' },
    { id: '5', userId: 'u1', productId: 'p1', section: 'Rec', eventType: 'purchase', isNewUser: true, createdAt: '2026-01-01T00:00:00Z' },
  ];
  const m = computeRecommendationMetrics(events, 4);
  assert.equal(m.impressions, 2);
  assert.equal(m.clicks, 1);
  assert.equal(m.ctr, 50);
  assert.equal(m.coverage, 50);
  assert.equal(m.newUserCtr, 100);
  assert.equal(m.returningUserCtr, 0);
});
