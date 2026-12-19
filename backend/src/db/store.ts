import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { DatabaseSchema } from '../types.js';
import { buildSeedDatabase } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
export const DB_PATH = process.env.VESTRA_DB_PATH
  ? path.resolve(process.env.VESTRA_DB_PATH)
  : path.join(DATA_DIR, 'vestra-db.json');

let cachedDb: DatabaseSchema | null = null;
let cachedMtimeMs = 0;

function ensureDir() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function writeAtomic(data: DatabaseSchema): void {
  ensureDir();
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
  cachedDb = data;
  try {
    cachedMtimeMs = fs.statSync(DB_PATH).mtimeMs;
  } catch {
    cachedMtimeMs = Date.now();
  }
}

export function initDb(forceReseed = false): DatabaseSchema {
  ensureDir();
  if (forceReseed || !fs.existsSync(DB_PATH)) {
    const seed = buildSeedDatabase();
    writeAtomic(seed);
    return seed;
  }
  return readDb();
}

export function readDb(): DatabaseSchema {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    const seed = buildSeedDatabase();
    writeAtomic(seed);
    return seed;
  }
  const stat = fs.statSync(DB_PATH);
  if (!cachedDb || stat.mtimeMs !== cachedMtimeMs) {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    cachedDb = JSON.parse(raw) as DatabaseSchema;
    cachedMtimeMs = stat.mtimeMs;
  }
  return cachedDb;
}

export function updateDb<T>(mutator: (db: DatabaseSchema) => T): T {
  const db = readDb();
  const result = mutator(db);
  writeAtomic(db);
  return result;
}
