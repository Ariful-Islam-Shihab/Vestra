import { Router } from 'express';
import { readDb, updateDb } from '../db/store.js';
import {
  createSession,
  hashPassword,
  requireAuth,
  revokeSession,
  sanitizeUser,
  verifyPassword,
  type AuthedRequest,
} from '../lib/auth.js';
import { makeId, safeTrim } from '../lib/format.js';

const router = Router();

// Public registration — NEVER allows creating admin accounts!
router.post('/register', (req, res) => {
  const email = safeTrim(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const displayName = safeTrim(req.body?.displayName || req.body?.name, 120);
  const phone = safeTrim(req.body?.phone, 40);
  const requestedRole = safeTrim(req.body?.role, 20);

  if (requestedRole === 'admin') {
    res.status(403).json({
      error: 'Admin accounts cannot be created via the web API. Use the terminal CLI script.',
    });
    return;
  }

  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'A valid email address is required.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }
  if (!displayName) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }

  const db = readDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const uid = makeId('cust');
  const passwordHash = hashPassword(password);

  const created = updateDb((data) => {
    const newUser = {
      uid,
      role: 'customer' as const,
      displayName,
      email,
      phone,
      accountStatus: 'active' as const,
      addresses: [],
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    data.users.push(newUser);
    data.notifications.unshift({
      id: makeId('notif'),
      userId: uid,
      title: 'Welcome to VESTRA',
      body: 'Complete your style preferences in your profile to unlock tailored recommendations.',
      type: 'system',
      link: '/profile',
      read: false,
      createdAt: now,
    });
    return sanitizeUser(newUser);
  });

  const token = createSession(uid);
  res.status(201).json({ token, user: created });
});

router.post('/login', (req, res) => {
  const email = safeTrim(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  // Strictly block suspended accounts from signing in
  if (user.accountStatus === 'suspended') {
    res.status(403).json({
      error: `Account suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '. Please contact VESTRA administration.'}`,
      code: 'ACCOUNT_SUSPENDED',
    });
    return;
  }

  const token = createSession(user.uid);
  res.json({ token, user: sanitizeUser(user) });
});

router.post('/logout', (req: AuthedRequest, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    revokeSession(authHeader.slice(7).trim());
  }
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

router.patch('/profile', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const displayName = safeTrim(req.body?.displayName, 120);
  const phone = safeTrim(req.body?.phone, 40);
  const updated = updateDb((data) => {
    const user = data.users.find((u) => u.uid === uid);
    if (!user) return null;
    if (displayName) user.displayName = displayName;
    if (typeof req.body?.phone === 'string') user.phone = phone;
    user.updatedAt = new Date().toISOString();
    return sanitizeUser(user);
  });
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: updated });
});

router.post('/addresses', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const label = safeTrim(req.body?.label, 40) || 'Home';
  const fullName = safeTrim(req.body?.fullName, 100) || req.user!.displayName;
  const phone = safeTrim(req.body?.phone, 40);
  const address = safeTrim(req.body?.address, 260);
  const city = safeTrim(req.body?.city, 80);
  const postalCode = safeTrim(req.body?.postalCode, 20);
  const isDefault = Boolean(req.body?.isDefault);

  if (!address || !city || !phone) {
    res.status(400).json({ error: 'Phone, address, and city are required.' });
    return;
  }

  const saved = updateDb((data) => {
    const user = data.users.find((u) => u.uid === uid);
    if (!user) return null;
    user.addresses = user.addresses ?? [];
    if (isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    const newAddr = {
      id: makeId('addr'),
      label,
      fullName,
      phone,
      address,
      city,
      postalCode,
      isDefault: isDefault || user.addresses.length === 0,
    };
    user.addresses.push(newAddr);
    user.updatedAt = new Date().toISOString();
    return user.addresses;
  });
  res.status(201).json({ addresses: saved });
});

export default router;
