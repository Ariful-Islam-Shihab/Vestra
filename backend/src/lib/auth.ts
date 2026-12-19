import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { readDb, updateDb } from '../db/store.js';
import type { StoredUser, UserProfile, UserRole } from '../types.js';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _passwordHash, ...profile } = user;
  return profile;
}

export function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TOKEN_TTL_MS).toISOString();
  updateDb((db) => {
    // Purge expired sessions lazily
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now.getTime());
    db.sessions.push({
      token,
      userId,
      createdAt: now.toISOString(),
      expiresAt,
    });
  });
  return token;
}

export function revokeSession(token: string): void {
  updateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.token !== token);
  });
}

export function revokeAllUserSessions(userId: string): void {
  updateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.userId !== userId);
  });
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim() || null;
  }
  return null;
}

export interface AuthedRequest extends Request {
  user?: UserProfile;
  sessionToken?: string;
}

export function getAuthenticatedUser(req: Request): UserProfile | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const db = readDb();
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    revokeSession(token);
    return null;
  }
  const user = db.users.find((u) => u.uid === session.userId);
  if (!user) return null;
  return sanitizeUser(user);
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const user = getAuthenticatedUser(req);
    if (user && user.accountStatus === 'active') {
      req.user = user;
      req.sessionToken = token;
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  if (user.accountStatus === 'suspended') {
    res.status(403).json({
      error: `Your account has been suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '. Contact support for assistance.'}`,
      code: 'ACCOUNT_SUSPENDED',
    });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    requireAuth(req, res, () => {
      if (!req.user || !roles.includes(req.user.role)) {
        res.status(403).json({ error: 'You do not have permission to perform this action.' });
        return;
      }
      next();
    });
  };
}
