import readline from 'readline';
import crypto from 'crypto';
import { readDb, updateDb, DB_PATH } from '../db/store.js';
import { makeId } from '../lib/format.js';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  if (found) return found.slice(prefix.length).trim();
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1].trim();
  return undefined;
}

function promptLine(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log('==============================================');
  console.log('  VESTRA — Terminal-Only Admin Provisioning   ');
  console.log('==============================================');
  console.log(`Database: ${DB_PATH}\n`);

  let email = getArg('email');
  let displayName = getArg('name');
  let password = getArg('password');
  const reset = process.argv.includes('--reset');

  if (!email) {
    email = await promptLine('Admin email: ');
  }
  email = (email || '').toLowerCase().trim();
  if (!email || !email.includes('@')) {
    console.error('Error: A valid email address is required.');
    process.exit(1);
  }

  if (!displayName) {
    displayName = await promptLine('Admin full name [VESTRA Administrator]: ');
    if (!displayName) displayName = 'VESTRA Administrator';
  }

  if (!password) {
    password = await promptLine('Admin password (min 8 chars): ');
  }
  if (!password || password.length < 8) {
    console.error('Error: Password must be at least 8 characters long.');
    process.exit(1);
  }

  const db = readDb();
  const existing = db.users.find((u) => u.email.toLowerCase() === email);
  const now = new Date().toISOString();

  if (existing && !reset) {
    if (existing.role === 'admin') {
      console.log(`Admin account already exists for ${email}. Pass --reset to update password/name.`);
      process.exit(0);
    }
    console.log(`Promoting existing account (${email}) to role: admin ...`);
  }

  const passwordHash = hashPassword(password);

  updateDb((data) => {
    const idx = data.users.findIndex((u) => u.email.toLowerCase() === email);
    if (idx !== -1) {
      data.users[idx] = {
        ...data.users[idx],
        role: 'admin',
        displayName,
        accountStatus: 'active',
        suspensionReason: undefined,
        passwordHash,
        updatedAt: now,
      };
      data.auditLogs.unshift({
        id: makeId('audit'),
        adminId: data.users[idx].uid,
        adminEmail: email,
        action: existing?.role === 'admin' ? 'ADMIN_PASSWORD_RESET_CLI' : 'ADMIN_PROMOTED_CLI',
        targetType: 'user',
        targetId: data.users[idx].uid,
        notes: 'Provisioned via terminal-only CLI endpoint.',
        createdAt: now,
      });
    } else {
      const uid = makeId('admin');
      data.users.push({
        uid,
        role: 'admin',
        displayName,
        email,
        phone: '',
        accountStatus: 'active',
        addresses: [],
        passwordHash,
        createdAt: now,
        updatedAt: now,
      });
      data.auditLogs.unshift({
        id: makeId('audit'),
        adminId: uid,
        adminEmail: email,
        action: 'ADMIN_CREATED_CLI',
        targetType: 'user',
        targetId: uid,
        notes: 'Created via terminal-only CLI endpoint.',
        createdAt: now,
      });
    }
  });

  console.log(`\nSUCCESS: Admin account ready for ${email} (${displayName}).`);
  console.log('Note: Public API registration cannot create admin accounts.\n');
}

main().catch((err) => {
  console.error('Failed to create admin account:', err);
  process.exit(1);
});
