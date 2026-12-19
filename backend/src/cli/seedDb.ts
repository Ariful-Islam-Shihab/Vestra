import { initDb, DB_PATH } from '../db/store.js';

const force = process.argv.includes('--force');
const db = initDb(force);
console.log(
  `VESTRA DB ${force ? 're-seeded' : 'initialized'} at ${DB_PATH}\n` +
    `  Shops: ${db.shops.length}\n` +
    `  Categories: ${db.categories.length}\n` +
    `  Products: ${db.products.length}\n` +
    `  Users: ${db.users.length}\n` +
    `  Orders: ${db.orders.length}\n` +
    `  Seller Applications: ${db.applications.length}\n` +
    `  Reports: ${db.reports.length}`
);
