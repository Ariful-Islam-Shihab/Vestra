# VESTRA — Multi-Vendor Fashion Marketplace

VESTRA is a full-stack multi-vendor fashion marketplace with **separated `frontend/` and `backend/` folders**, a persistent **local database** (`backend/data/vestra-db.json`), real **session-based authentication**, a **terminal-only admin account creator**, **Gemini AI Fashion Assistant** (`GEMINI_API_KEY` from `.env`), **personalized recommendations**, **shop search & owner storefronts**, and full **Customer / Seller / Admin** workflows.

## Folder Structure

```
Vestra/
├── .env                  # Put GEMINI_API_KEY here
├── package.json          # Root convenience scripts
├── frontend/             # React 19 + Vite + TypeScript + Tailwind v4 (port 5173)
├── backend/              # Express + TypeScript + Local JSON DB + Gemini AI (port 4000)
│   ├── data/             # Auto-generated vestra-db.json
│   └── src/cli/          # Terminal-only createAdmin.ts & seedDb.ts
└── tests/e2e.mjs         # End-to-end automated verification suite
```

## Quick Start

1. **Install dependencies** (frontend & backend):
   ```powershell
   npm run install:all
   ```

2. **Create your Admin account** (terminal-only — disabled in web API):
   ```powershell
   npm run create-admin
   ```
   Or non-interactively:
   ```powershell
   npm --prefix backend run create-admin -- --email admin@vestra.local --name "Your Name" --password "YourStrongPassword123!"
   ```

3. **Run Backend API** (port `4000`):
   ```powershell
   npm run dev:backend
   ```

4. **Run Frontend App** (port `5173`, proxies `/api` to `http://localhost:4000`):
   ```powershell
   npm run dev:frontend
   ```

5. **Run End-to-End Tests** (while backend is running):
   ```powershell
   npm run test:e2e
   ```

## Seeded Local Accounts

| Role | Email | Password | Style / Purpose |
|---|---|---|---|
| Customer A | `ananya@vestra.example` | `Vestra123!` | Minimalist / Luxury / Neutral tones |
| Customer B | `tanvir@vestra.example` | `Vestra123!` | Streetwear / Casual / Budget |
| Seller | `soraia@vestra.example` | `Vestra123!` | Approved shop owner (Soraia Studio) |
| Admin | *(Create via terminal)* | *(You choose)* | `npm run create-admin` |
