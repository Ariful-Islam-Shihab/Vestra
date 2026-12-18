# VESTRA — AI-Powered Multi-Vendor Fashion Marketplace

VESTRA is a full-stack, multi-vendor fashion marketplace featuring **VESTRA Intelligence**, an adaptive hybrid recommendation engine paired with server-side **Google Gemini** workflows for natural-language preference parsing, grounded shopping assistance, and seller business intelligence.

This application was designed and built as a university Prompt Engineering capstone project demonstrating meaningful AI integration, real database persistence, role-based access control, complete multi-shop commerce workflows, analytics dashboards, and a cohesive minimal-luxury design system across three distinct portals.

---

## Table of Contents

1. [Objectives](#objectives)
2. [Core Features](#core-features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [User Roles & Access Control](#user-roles--access-control)
6. [Firestore Database Schema & Security](#firestore-database-schema--security)
7. [VESTRA Intelligence Methodology](#vestra-intelligence-methodology)
8. [Google Gemini Server-Side Integration](#google-gemini-server-side-integration)
9. [Environment Variables & Setup](#environment-variables--setup)
10. [Firebase Configuration & Authentication Setup](#firebase-configuration--authentication-setup)
11. [Demo Sandbox Accounts & Seed Data](#demo-sandbox-accounts--seed-data)
12. [Testing & Verification](#testing--verification)
13. [Deployment](#deployment)
14. [Known Limitations & Future Improvements](#known-limitations--future-improvements)
15. [Development Prompt Log](#development-prompt-log)

---

## Objectives

- Unite independent fashion boutiques, ateliers, and labels under one curated multi-vendor marketplace covering women's, men's, children's, traditional, streetwear, footwear, and accessories.
- Personalize product discovery transparently using a hybrid scoring engine that explains *why* each item is recommended, suppresses disliked items, and handles cold-start visitors gracefully.
- Keep all Gemini API usage server-side with strict structured JSON validation and allowlist grounding so the assistant never fabricates products, prices, inventory counts, or links.
- Provide dedicated, workflow-complete portals for **Customers**, **Shop Owners (Sellers)**, and **Administrators** backed by Firebase Authentication and Cloud Firestore with hardened security rules.

---

## Core Features

### Customer Storefront
- **Adaptive Editorial Homepage**: Featured campaign hero, curated style rails, and personalized sections tailored to the active user's onboarding profile and behavioral signals.
- **Global Search, Filters & Sorting**: Filter by category, department, price range, style tags, shop, stock status, rating, and discount.
- **Product Detail Pages (PDP)**: Color/size variants, interactive size guide, stock indicators, verified buyer reviews, seller storefront link, like/dislike/save recommendation feedback, and similar-piece suggestions.
- **Independent Shop Storefronts (`/shop/:shopSlug`)**: Dedicated boutique pages with shop branding, description, ratings, and curated product listings.
- **AI Fashion Assistant (`/fashion-assistant`)**: Natural-language styling queries routed through `/api/ai/fashion-assistant`, returning grounded product cards exclusively from the live catalog.
- **Multi-Shop Cart & Checkout**: Promo code validation (`VESTRA10`, `LOOM500`, `WELCOME15`), automatic splitting of parent `orders` into per-shop `sellerOrders`, Cash on Delivery (COD) plus clearly labeled simulated online payment, and simulated courier tracking timelines.
- **Profile, Wishlist, Notifications & Messaging**: Saved addresses, style onboarding preferences, natural-language preference extraction, activity history, saved items, real-time notifications, and customer-seller messaging.

### Seller Portal
- **Dedicated Registration (`/seller/register`)**: Independent onboarding application collecting business identity, shop metadata, trade license/NID details, and ownership info. Applications start in `PENDING` status and require admin approval before products can be published.
- **Dashboard & Analytics**: Revenue, orders, conversion-safe net revenue calculations (excluding cancelled/refunded orders), average order value, and Recharts visualizations.
- **AI Business Intelligence**: On-demand seller strategy memos via `/api/ai/seller-insights` analyzing real shop metrics, stock alerts, top categories, and pricing signals.
- **Product & Inventory Management**: Full CRUD for catalog listings, variants, pricing, discounts, low-stock visibility, and inventory audit logs.
- **Order Fulfillment**: Enforced state transitions (`PENDING → CONFIRMED → PACKED → SHIPPED → DELIVERED`, plus cancellation where valid) with tracking updates.
- **Promotions, Store Settings & Messages**: Manage shop coupons, storefront metadata, and direct buyer inquiries.

### Admin Control Panel
- **Seller Application Verification**: Review pending applications, inspect submitted details, and approve (automatically activating the shop), reject, or request additional information—every action creates an immutable audit log entry.
- **Marketplace Moderation**: Oversight over users, shops, products, categories, and customer reports/disputes.
- **Platform Analytics & AI Evaluation**: GMV, net revenue, shop rankings, order health, and live VESTRA Intelligence evaluation metrics (CTR, save rate, dislike rate, diversity, coverage).
- **Guarded Seed Synchronization**: One-time, sentinel-protected sync (`auditLogs/seed-sentinel-v1`) to hydrate the Firestore database safely without duplicate writes.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Lucide React, Recharts, Framer Motion |
| Backend | Node.js, Express (`server.ts`), Vite middleware in dev, bundled `server.js` in production |
| Database & Auth | Firebase Authentication, Cloud Firestore, Firestore Security Rules |
| AI | Google Gemini API via `@google/genai` (`ai.interactions.create`, `gemini-4-hydrogen`) |
| Testing | Node.js built-in test runner (`node:test`) with `tsx`, ESLint security-rules plugin, Playwright CLI browser checks |

---

## System Architecture

```text
Browser (React SPA + Tailwind CSS)
  ├── Public / Customer Storefront (/, /products, /products/:id, /shop/:slug, /fashion-assistant, /cart, /checkout, /orders)
  ├── Seller Portal (/seller/register, /seller/dashboard, /seller/products, /seller/orders, /seller/analytics, /seller/promotions, /seller/messages, /seller/settings)
  └── Admin Panel (/admin/dashboard, /admin/applications, /admin/shops, /admin/products, /admin/users, /admin/categories, /admin/reports, /admin/audit-logs, /admin/settings)
          │
          ├── Firebase JS SDK ──► Firebase Auth & Cloud Firestore (enforced by firestore.rules)
          └── /api/ai/*        ──► Express Server (server.ts) ──► @google/genai (GEMINI_API_KEY, server-side only)
                                       ├── /api/health
                                       ├── /api/ai/parse-preferences
                                       ├── /api/ai/fashion-assistant
                                       └── /api/ai/seller-insights
```

- **State Layer (`src/context/VestraContext.tsx`)**: Unifies authenticated Firebase/Firestore persistence with deterministic seed catalog fallback and `localStorage` persistence for smooth offline/sandbox evaluation.
- **Pure Domain Logic (`src/lib/`)**: Framework-independent recommendation scoring, analytics aggregation, order transition rules, and currency/date formatting covered by unit tests.
- **Server-Side AI Proxy (`server.ts`)**: Exposes structured JSON Gemini endpoints with strict input sanitization and catalog allowlist validation. Never imports `@google/genai` or exposes `GEMINI_API_KEY` on the client.

---

## User Roles & Access Control

1. **Customer (`customer`)**: Browse, search, manage profile/preferences/addresses, place multi-shop orders, review purchased items, save/like/dislike items, message sellers, and file reports.
2. **Seller (`seller`)**: Register through `/seller/register` with a `PENDING` application. Once approved by an admin, sellers manage only their own shop, products, inventory logs, coupons, messages, and split `sellerOrders`.
3. **Administrator (`admin`)**: Bootstrapped via verified email allowlist (`ashihab2310470@bscse.uiu.ac.bd`) and `/admins/{uid}` documents. No public admin registration route exists.

Role checks are enforced both in UI routing and inside `firestore.rules`.

---

## Firestore Database Schema & Security

Key collections defined in `firebase-blueprint.json` and protected by `firestore.rules`:

- `users`: Customer/seller profiles, roles, style preferences, saved addresses.
- `admins`: Privileged admin UID markers (admin-managed).
- `sellerApplications`: Verification submissions (`PENDING`, `INFO_REQUESTED`, `APPROVED`, `REJECTED`).
- `shops`: Approved multi-vendor boutique profiles and slugs.
- `categories`: Marketplace taxonomy.
- `products`: Catalog listings, variants, pricing, tags, stock counts, ratings, status.
- `inventoryLogs`: Stock adjustment audit records per seller.
- `orders` & `sellerOrders`: Parent customer orders and vendor-scoped fulfillment records.
- `reviews`: Product reviews linked to verified orders.
- `coupons`: Platform and shop-scoped promotional codes.
- `wishlists`, `interactions`, `recommendationEvents`: Personalization signals and evaluation logs.
- `conversations` & `messages`: Buyer-seller messaging threads.
- `notifications`, `reports`, `auditLogs`: System alerts, moderation tickets, and immutable admin audit trail.

### Security Highlights
- Deny-by-default rules with strict per-collection read/write checks and field-ownership validation.
- Admin privilege checks require `request.auth.token.email_verified == true` for the configured admin email or membership in `/admins/{uid}`.
- Sellers cannot self-approve applications or mutate another shop's products or orders.
- Validated cleanly with `npx eslint firestore.rules` and deployed via Firebase rules deployment.

---

## VESTRA Intelligence Methodology

The hybrid recommendation engine in `src/lib/recommendation.ts` blends five interpretable signals:

1. **Onboarding & Style Preferences**: Category, department, style tag, color, and budget alignment from explicit profile settings or parsed natural-language preferences.
2. **Content-Based Similarity**: Shared category, tags, fabric/aesthetic keywords, price band, and boutique affinity for PDP "Similar Pieces" and affinity scoring.
3. **Behavioral Weighting**: Positive weight for views, wishlist saves, likes, cart additions, and purchases; strong negative weight for explicit dislikes.
4. **Collaborative / Co-Occurrence Signals**: Item affinity inferred from marketplace interaction histories across shoppers with overlapping tastes.
5. **Cold-Start & Diversity Control**: Balances top-rated/trending items across multiple boutiques so new visitors see a diverse editorial mix instead of one shop dominating.

Every recommended card returns a structured **transparency reason** (e.g., *"Matches your Minimalist & Linen preferences"*, *"From an atelier you frequently explore"*), and all impressions/clicks/saves/dislikes feed the admin evaluation dashboard.

---

## Google Gemini Server-Side Integration

All Gemini calls run inside `server.ts` using `@google/genai` (`ai.interactions.create` with `model: 'gemini-4-hydrogen'`, `store: false`, and JSON schema `response_format`):

1. **`POST /api/ai/parse-preferences`**: Extracts structured style tags, preferred categories, colors, sizes, and budget range from natural-language user descriptions.
2. **`POST /api/ai/fashion-assistant`**: Answers styling and occasion queries strictly grounded in a compact digest of the live catalog. Responses return `recommendedProductIds`, which the server validates against an allowlist of real product IDs before responding so fabricated items are impossible.
3. **`POST /api/ai/seller-insights`**: Generates concise merchandising, pricing, inventory, and promotion recommendations from a seller's actual analytics summary.

**Graceful Fallback**: If `GEMINI_API_KEY` is not set or an upstream request fails, the server executes deterministic local matching/parsing/BI logic so core user workflows remain functional and clearly labeled.

---

## Environment Variables & Setup

Create or configure the following variables (see `.env.example`):

| Variable | Scope | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server only | Google Gemini API key injected at runtime via AI Studio Secrets / Cloud Run env vars. Never prefix with `VITE_`. |
| `APP_URL` | Server / Runtime | Public base URL where the app is hosted. |

### Local Installation & Run

```bash
npm install
npm run dev      # Starts Express + Vite middleware on port 3000 (tsx server.ts)
```

---

## Firebase Configuration & Authentication Setup

The app reads Firebase client configuration from `firebase-applet-config.json` (provisioned for project `gen-lang-client-0823870359`, Firestore database `ai-studio-e096bd8f-db38-4b4d-a68c-2681d5abed14`).

**Important Auth Note**:
- **Google Sign-In** is enabled by default with Firebase provisioning.
- **Email/Password Sign-In**: The UI includes full Email/Password registration, sign-in, and password reset forms. If Firebase returns `auth/operation-not-allowed`, enable the **Email/Password** provider in **Firebase Console → Authentication → Sign-in method** for your project.

Before sharing the app broadly, review `firestore.rules` and your Firebase Authentication settings to confirm they match your intended access model.

---

## Demo Sandbox Accounts & Seed Data

VESTRA ships with a curated catalog of **6 Dhaka/Bangladesh fashion ateliers**, **60 products**, **7 categories**, **3 pending/review seller applications**, **15 sample orders** with split `sellerOrders`, **reviews**, **3 coupons** (`VESTRA10`, `LOOM500`, `WELCOME15`), interactions, conversations, and moderation reports.

On the `/login` page, evaluators can switch instantly between **4 sandbox personas** (stored locally so the live catalog stays clean and quota-safe):

- **Customer A — Minimalist** (tailored, neutral wardrobe preferences)
- **Customer B — Streetwear** (oversized, urban streetwear preferences)
- **Seller — Soraia Studio** (approved atelier with active analytics, orders, and inventory)
- **Admin — Marketplace Ops** (full review queue, moderation, analytics, and guarded Firestore seed sync)

Admins can also run the one-time guarded **Sync Seed Data to Firestore** action from `/admin/settings` to populate Cloud Firestore collections safely.

---

## Testing & Verification

### Unit Tests (Pure Logic)
```bash
npx tsx --test src/lib/recommendation.test.ts src/lib/analytics.test.ts
```
Covers hybrid scoring, dislike suppression, transparency reasons, cold-start handling, similarity matching, evaluation metrics, net revenue exclusions (cancelled/refunded), and allowed seller order state transitions.

### Build & Static Checks
```bash
npm run build    # Runs vite build && esbuild server.ts -> server.js
npm run lint     # TypeScript typecheck (tsc --noEmit)
npx eslint firestore.rules
```

---

## Deployment

VESTRA is configured for production deployment on **Google Cloud Run** via AI Studio Build:

- Build command: `npm run build` (`vite build` outputs `dist/`, `esbuild` bundles `server.ts` to `server.js`).
- Start command: `npm start` (`node server.js`, serving static assets from `dist/` and API routes on port `3000`).
- Ensure `GEMINI_API_KEY` is configured as a runtime secret in the target environment.

---

## Known Limitations & Future Improvements

- **Online Payment & Courier Tracking**: Simulated for academic demonstration purposes; no real payment gateway or logistics webhook is connected.
- **File Uploads for Seller KYC**: Seller application verification collects document metadata/references rather than uploading sensitive government IDs to public object storage.
- **Email/Password Provider**: Must be toggled on manually in Firebase Console if password-based Firebase Auth accounts are desired alongside Google Sign-In.
- **Image Asset Reuse**: Product photography combines 6 bespoke generated studio images with subtle CSS tonal treatments across the 60 seeded variants; connecting vendor-uploaded photography via Firebase Storage is the natural next step.
- **Future Enhancements**: Real-time WebSocket chat notifications, vector-embedding semantic search across descriptions, automated multi-currency support, and webhook-backed shipping labels.

---

## Development Prompt Log

A concise summary of the iterative prompts and engineering milestones used to produce VESTRA:

1. **Product Specification & Design Brief**: Defined VESTRA as an AI-powered multi-vendor fashion marketplace with three portals, minimal-luxury editorial visual direction, Firebase backend, server-side Gemini integration, and academic documentation requirements.
2. **Firebase Provisioning & Security Architecture**: User accepted Firebase terms; provisioned Firestore database, authored `firebase-blueprint.json`, `security_spec.md`, and hardened `firestore.rules`, validated with `@firebase/eslint-plugin-security-rules`, and deployed rules.
3. **Visual Asset Generation & Design System**: Created 6 cohesive editorial studio images, configured Tailwind v4 theme tokens (`#FAF9F6`, `#202020`, `#8C7355`), and loaded `Cormorant Garamond`, `Plus Jakarta Sans`, and `JetBrains Mono`.
4. **Backend & Pure Logic Implementation**: Built Express + Vite server (`server.ts`) with structured Gemini endpoints, pure recommendation/analytics modules with `node:test` unit tests, and the 60-item multi-vendor seed catalog.
5. **Frontend Portals & State Layer**: Implemented `VestraContext` (Firebase live sync + sandbox evaluation personas) and complete Customer, Seller, and Admin portals with responsive layouts, Recharts analytics, Framer Motion micro-interactions, and role-gated routes.
6. **Documentation, Build Verification & Browser QA**: Authored `README.md`, ran unit tests, TypeScript/Vite/esbuild verification, and automated Chromium desktop/mobile visual and interactive audits to identify and fix defects prior to delivery.
