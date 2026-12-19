import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { initDb, DB_PATH } from './db/store.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import customerRoutes from './routes/customer.js';
import sellerRoutes from './routes/seller.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from backend/ first, then fallback to project root .env
const backendEnv = path.resolve(__dirname, '..', '.env');
const rootEnv = path.resolve(__dirname, '..', '..', '.env');
if (fs.existsSync(backendEnv)) dotenv.config({ path: backendEnv });
if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv, override: false });

const PORT = Number(process.env.PORT || process.env.BACKEND_PORT || 4000);

// Initialize local persistent database (seeds automatically on first run)
const db = initDb(false);

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'vestra-backend',
    dbPath: DB_PATH,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10),
    counts: {
      shops: db.shops.length,
      products: db.products.length,
      users: db.users.length,
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', customerRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`VESTRA Backend API running on http://localhost:${PORT}`);
  console.log(`Local DB: ${DB_PATH}`);
  console.log(
    `Gemini API key: ${process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10 ? 'Configured' : 'Not configured (using smart catalog fallback)'}`
  );
});
