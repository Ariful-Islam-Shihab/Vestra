/**
 * VESTRA Complete End-to-End Automated Test Suite
 * Tests every flow against the live local backend API:
 *  1. Terminal-only admin creation (and public admin registration blocked)
 *  2. Customer signup, search products, search shops & visit storefront
 *  3. Gemini Fashion Chatbot ("Sweaters under 5000 taka")
 *  4. Personalized recommendations differ per customer profile
 *  5. Customer ordering -> Seller fulfilling -> Customer confirming receipt -> Review
 *  6. Shop owner full product CRUD + Analytics + Seller AI Insights
 *  7. New shop owner signup -> Admin verifies NID/Trade License & activates shop
 *  8. Admin suspends user & shop -> Suspended user CANNOT sign in, session revoked
 *  9. Reporting system from all ends + Admin resolution + Audit logs & overview
 */

import assert from 'node:assert/strict';

const BASE = process.env.VESTRA_API_URL || 'http://localhost:4000';
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@vestra.local';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'AdminPass123!';

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`  PASS  ${name}`);
  } catch (err) {
    results.push({ name, pass: false, error: err.message });
    console.error(`  FAIL  ${name}\n        -> ${err.message}`);
  }
}

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  return { status: res.status, ok: res.ok, data };
}

async function run() {
  console.log(`\nRunning VESTRA E2E Suite against ${BASE}...\n`);

  const suffix = Date.now().toString(36);
  const custEmail = `e2e-cust-${suffix}@vestra.test`;
  const newSellerEmail = `e2e-seller-${suffix}@vestra.test`;
  let custToken = '';
  let custUid = '';
  let newSellerToken = '';
  let newSellerUid = '';
  let newAppId = '';
  let newShopSlug = '';
  let adminToken = '';
  let soraiaToken = '';
  let createdProductId = '';
  let placedOrderId = '';
  let sellerOrderId = '';
  let createdReportId = '';

  // 1. Health & Security
  await test('Health check returns ok and seeded catalog count >= 35', async () => {
    const r = await api('/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.status, 'ok');
    assert.ok(r.data.counts.products >= 35, `Expected >= 35 products, got ${r.data.counts.products}`);
  });

  await test('Public registration rejects role=admin (terminal-only enforcement)', async () => {
    const r = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Hacker', email: `hacker-${suffix}@test.com`, password: 'password123', role: 'admin' },
    });
    assert.equal(r.status, 403);
  });

  // 2. Customer Signup & Discovery
  await test('Customer signup works and returns active customer profile + token', async () => {
    const r = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'E2E Shopper', email: custEmail, password: 'Password123!', phone: '+880 1700-111222' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.user.role, 'customer');
    assert.equal(r.data.user.accountStatus, 'active');
    assert.ok(r.data.token);
    custToken = r.data.token;
    custUid = r.data.user.uid;
  });

  await test('Search products for sweaters under 5000 taka', async () => {
    const r = await api('/api/products?q=sweater&maxPrice=5000');
    assert.equal(r.status, 200);
    assert.ok(r.data.products.length >= 3, 'Expected at least 3 sweaters under 5000');
    for (const p of r.data.products) {
      const eff = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
      assert.ok(eff <= 5000, `Product ${p.title} price ${eff} exceeded 5000`);
    }
  });

  await test('Search shops and visit owner storefront page with organized products', async () => {
    const search = await api('/api/shops?q=Soraia');
    assert.equal(search.status, 200);
    assert.ok(search.data.shops.some((s) => s.slug === 'soraia-studio'));

    const page = await api('/api/shops/soraia-studio');
    assert.equal(page.status, 200);
    assert.equal(page.data.shop.slug, 'soraia-studio');
    assert.ok(page.data.products.length >= 5, 'Expected Soraia Studio to have >= 5 organized products');
    assert.ok(page.data.products.every((p) => p.shopSlug === 'soraia-studio'));
  });

  // 3. Gemini Chatbot
  await test('Gemini Chatbot answers "Sweaters under 5000 taka" with grounded items <= 5000', async () => {
    const r = await api('/api/ai/fashion-assistant', {
      method: 'POST',
      body: { message: 'Sweaters under 5000 taka' },
    });
    assert.equal(r.status, 200);
    assert.ok(r.data.reply && r.data.reply.length > 5);
    assert.ok(Array.isArray(r.data.recommendations) && r.data.recommendations.length > 0, 'Expected product recommendations');
    for (const rec of r.data.recommendations) {
      assert.ok(rec.price <= 5000, `Recommended ${rec.title} price ${rec.price} exceeded 5000`);
    }
    console.log(`        (AI source: ${r.data.source}, returned ${r.data.recommendations.length} sweater picks)`);
  });

  // 4. Different people get different recommendations
  await test('Different customer profiles receive clearly different recommendations', async () => {
    const aLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'ananya@vestra.example', password: 'Vestra123!' },
    });
    const tLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'tanvir@vestra.example', password: 'Vestra123!' },
    });
    assert.equal(aLogin.status, 200);
    assert.equal(tLogin.status, 200);

    const aRec = await api('/api/recommendations', { token: aLogin.data.token });
    const tRec = await api('/api/recommendations', { token: tLogin.data.token });
    const aTop = aRec.data.recommendations.slice(0, 4).map((x) => x.product.id);
    const tTop = tRec.data.recommendations.slice(0, 4).map((x) => x.product.id);
    const overlap = aTop.filter((id) => tTop.includes(id));
    assert.ok(overlap.length < 4, `Expected different recommendations, got identical top 4: ${aTop}`);
    console.log(`        (Ananya top: ${aTop[0]} vs Tanvir top: ${tTop[0]}, overlap: ${overlap.length}/4)`);
  });

  // 5. Customer ordering -> Seller fulfilling -> Customer receiving -> Review
  await test('Customer places order, seller ships it, customer confirms receipt & reviews', async () => {
    const orderRes = await api('/api/orders', {
      method: 'POST',
      token: custToken,
      body: {
        fullName: 'E2E Shopper',
        phone: '+880 1700-111222',
        shippingAddress: 'Road 10, Banani',
        city: 'Dhaka',
        postalCode: '1213',
        paymentMethod: 'cod',
        items: [{ productId: 'prod-w-02', size: 'M', color: 'Beige', quantity: 1 }],
      },
    });
    assert.equal(orderRes.status, 201);
    placedOrderId = orderRes.data.order.id;
    sellerOrderId = orderRes.data.sellerOrders[0].id;
    assert.equal(orderRes.data.order.status, 'order_placed');

    // Login as Soraia Studio owner
    const sLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'soraia@vestra.example', password: 'Vestra123!' },
    });
    assert.equal(sLogin.status, 200);
    soraiaToken = sLogin.data.token;

    // Transition order through fulfillment
    for (const status of ['confirmed', 'processing', 'shipped']) {
      const tr = await api(`/api/seller/orders/${sellerOrderId}/status`, {
        method: 'PATCH',
        token: soraiaToken,
        body: { status, note: `E2E moved to ${status}` },
      });
      assert.equal(tr.status, 200);
    }

    // Customer confirms received
    const recv = await api(`/api/orders/${placedOrderId}/action`, {
      method: 'PATCH',
      token: custToken,
      body: { action: 'confirm_received' },
    });
    assert.equal(recv.status, 200);
    assert.equal(recv.data.order.status, 'delivered');

    // Customer posts verified review
    const rev = await api('/api/reviews', {
      method: 'POST',
      token: custToken,
      body: {
        productId: 'prod-w-02',
        orderId: placedOrderId,
        rating: 5,
        comment: 'Warm, soft sweater delivered right on time!',
      },
    });
    assert.equal(rev.status, 201);
    assert.equal(rev.data.review.verifiedPurchase, true);
  });

  // 6. Shop-owner CRUD products + Analytics + Insights
  await test('Shop owner performs full product CRUD and retrieves analytics', async () => {
    // CREATE
    const create = await api('/api/seller/products', {
      method: 'POST',
      token: soraiaToken,
      body: {
        title: `E2E Cashmere Cardigan ${suffix}`,
        description: 'Automated E2E test knitwear piece.',
        categorySlug: 'womenswear',
        subcategory: 'Sweaters',
        gender: 'women',
        styles: ['minimalist'],
        colors: ['Beige'],
        sizes: ['S', 'M'],
        price: 3800,
        stock: 12,
      },
    });
    assert.equal(create.status, 201);
    createdProductId = create.data.product.id;

    // READ
    const read = await api('/api/seller/products', { token: soraiaToken });
    assert.equal(read.status, 200);
    assert.ok(read.data.products.some((p) => p.id === createdProductId));

    // UPDATE
    const update = await api(`/api/seller/products/${createdProductId}`, {
      method: 'PUT',
      token: soraiaToken,
      body: { price: 3490, stock: 20 },
    });
    assert.equal(update.status, 200);
    assert.equal(update.data.product.price, 3490);
    assert.equal(update.data.product.stock, 20);

    // ANALYTICS
    const analytics = await api('/api/seller/analytics', { token: soraiaToken });
    assert.equal(analytics.status, 200);
    assert.ok(analytics.data.metrics.totalOrders >= 1);
    assert.ok(analytics.data.metrics.netRevenue > 0);

    // DELETE
    const del = await api(`/api/seller/products/${createdProductId}`, {
      method: 'DELETE',
      token: soraiaToken,
    });
    assert.equal(del.status, 200);
  });

  // 7. Admin login (provisioned via CLI) + New seller signup + Admin verifies ID & activates
  await test('Admin logs in using CLI-provisioned credentials', async () => {
    const r = await api('/api/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    });
    assert.equal(r.status, 200, `Admin login failed (${r.status}). Ensure createAdmin CLI ran first.`);
    assert.equal(r.data.user.role, 'admin');
    adminToken = r.data.token;
  });

  await test('New shop-owner signs up, submits ID docs, Admin verifies & activates shop', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'E2E Applicant', email: newSellerEmail, password: 'Password123!' },
    });
    assert.equal(reg.status, 201);
    newSellerToken = reg.data.token;
    newSellerUid = reg.data.user.uid;

    const apply = await api('/api/seller/apply', {
      method: 'POST',
      token: newSellerToken,
      body: {
        shopName: `E2E Loom House ${suffix}`,
        shopCategory: 'Traditional & Heritage',
        shopDescription: 'Test atelier for verification workflow.',
        businessAddress: 'Gulshan 2, Dhaka',
        businessContact: '+880 1799-000111',
        nidReference: `NID-E2E-${suffix}`,
        tradeLicenseReference: `TL-E2E-${suffix}`,
      },
    });
    assert.equal(apply.status, 201);
    newAppId = apply.data.application.id;
    newShopSlug = apply.data.application.shopSlug;

    // Admin approves after ID verification
    const review = await api(`/api/admin/applications/${newAppId}/review`, {
      method: 'POST',
      token: adminToken,
      body: { status: 'approved', notes: 'NID and Trade License verified.' },
    });
    assert.equal(review.status, 200);
    assert.equal(review.data.shop.status, 'active');

    // Verify owner is now promoted to seller and shop is live!
    const me = await api('/api/auth/me', { token: newSellerToken });
    assert.equal(me.data.user.role, 'seller');

    const shopCheck = await api(`/api/shops/${newShopSlug}`);
    assert.equal(shopCheck.status, 200);
    assert.equal(shopCheck.data.shop.status, 'active');
  });

  // 8. Admin suspends user -> suspended user CANNOT sign in & active token rejected
  await test('Admin suspends user -> login blocked (403) and active session revoked', async () => {
    const susp = await api(`/api/admin/users/${custUid}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'suspended', reason: 'E2E suspension policy check' },
    });
    assert.equal(susp.status, 200);
    assert.equal(susp.data.user.accountStatus, 'suspended');

    // Old token must fail
    const me = await api('/api/auth/me', { token: custToken });
    assert.ok(me.status === 401 || me.status === 403, `Expected 401/403, got ${me.status}`);

    // Re-login must fail with ACCOUNT_SUSPENDED
    const relogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: custEmail, password: 'Password123!' },
    });
    assert.equal(relogin.status, 403);
    assert.equal(relogin.data.code, 'ACCOUNT_SUSPENDED');
  });

  // 9. Whole Reporting System & Admin Resolution + Overview
  await test('Reports submitted from seller end appear in Admin portal and can be resolved', async () => {
    const rep = await api('/api/reports', {
      method: 'POST',
      token: newSellerToken,
      body: {
        targetType: 'user',
        targetId: custUid,
        targetLabel: custEmail,
        reason: 'Suspicious Order Pattern',
        details: 'Flagged by seller for admin review.',
      },
    });
    assert.equal(rep.status, 201);
    createdReportId = rep.data.report.id;

    const list = await api('/api/admin/reports', { token: adminToken });
    assert.equal(list.status, 200);
    assert.ok(list.data.reports.some((r) => r.id === createdReportId));

    const resolve = await api(`/api/admin/reports/${createdReportId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'resolved', resolutionNote: 'Account already reviewed and suspended.' },
    });
    assert.equal(resolve.status, 200);
    assert.equal(resolve.data.report.status, 'resolved');

    const overview = await api('/api/admin/overview', { token: adminToken });
    assert.equal(overview.status, 200);
    assert.ok(overview.data.summary.suspendedUsers >= 1);
    assert.ok(overview.data.summary.gmv > 0);

    const logs = await api('/api/admin/audit-logs', { token: adminToken });
    assert.equal(logs.status, 200);
    assert.ok(logs.data.auditLogs.length >= 3);
  });

  const failed = results.filter((r) => !r.pass);
  console.log(`\n========================================`);
  console.log(`E2E Summary: ${results.length - failed.length}/${results.length} passed`);
  console.log(`========================================\n`);

  if (failed.length > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal E2E runner error:', err);
  process.exit(1);
});
