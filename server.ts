import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  CalendarEntryRecord,
  ColorPaletteRecord,
  LookbookRecord,
  MoodboardRecord,
  OutfitRecord,
  ProjectRecord,
  StoredUser,
  StyleProfileRecord,
  UPLOADS_DIR,
  UserSettings,
  WardrobeItem,
  createId,
  ensureStorageDirs,
  hashPassword,
  hashSessionToken,
  readCollection,
  sanitizeUser,
  verifyPassword,
  writeCollection,
} from './server/store.ts';
import { buildStarterKitForUser } from './server/seedData.ts';

declare global {
  namespace Express {
    interface Request {
      user?: StoredUser;
      sessionTokenHash?: string;
    }
  }
}

const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE_NAME = 'stylematrix_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

ensureStorageDirs();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '16mb' }));

function parseCookies(header?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(value);
    }
  }
  return result;
}

function getRequestToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(res: Response, token: string): void {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=None; Secure; Partitioned`,
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure; Partitioned`,
  );
}

function issueSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  const sessions = readCollection('sessions').filter(
    (s) => new Date(s.expiresAt).getTime() > now.getTime(),
  );
  sessions.push({
    tokenHash,
    userId,
    createdAt: now.toISOString(),
    expiresAt,
  });
  writeCollection('sessions', sessions);
  return token;
}

function requireSafeOriginOrHeader(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  // If authenticated via Bearer token, browser CSRF cookies are not relied on.
  if (req.headers.authorization?.startsWith('Bearer ')) {
    next();
    return;
  }
  const customHeader = req.headers['x-requested-with'];
  if (customHeader === 'StyleMatrix') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // Fall through to reject
    }
  }
  res.status(403).json({ error: 'Request verification failed. Please reload the page and try again.' });
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = getRequestToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to access your studio.' });
    return;
  }
  const tokenHash = hashSessionToken(token);
  const now = Date.now();
  const sessions = readCollection('sessions');
  const session = sessions.find(
    (s) => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > now,
  );
  if (!session) {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    return;
  }
  const users = readCollection('users');
  const user = users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }
  req.user = user;
  req.sessionTokenHash = tokenHash;
  next();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getDefaultSettings(userId: string): UserSettings {
  return {
    userId,
    autosave: true,
    showGrid: true,
    defaultSeason: 'Autumn',
    defaultCanvasBg: '#FAF8F4',
    exportFormat: 'png',
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeSvgOrUrl(val?: unknown): string | undefined {
  if (typeof val !== 'string' || !val.trim()) return undefined;
  const trimmed = val.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  return undefined;
}

// Serve uploaded images safely with path boundary checks and nosniff
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const rawName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
    res.status(400).json({ error: 'Invalid file name.' });
    return;
  }
  const resolvedPath = path.resolve(UPLOADS_DIR, rawName);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  if (!fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(resolvedPath);
});

// ---------------- AUTH BLUEPRINT (/api/auth) ----------------
const authRouter = express.Router();

authRouter.post('/register', requireSafeOriginOrHeader, (req: Request, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const loadStarter = Boolean(req.body?.loadStarter);

  if (name.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const users = readCollection('users');
  if (users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with that email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const user: StoredUser = {
    id: createId('usr'),
    name: name.slice(0, 80),
    email,
    passwordHash: hashPassword(password),
    studioTitle: `${name.split(' ')[0]} Studio`,
    bio: 'Personal fashion styling archive and seasonal lookbooks.',
    createdAt: now,
    updatedAt: now,
  };

  users.push(user);
  writeCollection('users', users);

  const settings = readCollection('settings');
  settings.push(getDefaultSettings(user.id));
  writeCollection('settings', settings);

  if (loadStarter) {
    const starter = buildStarterKitForUser(user.id);
    writeCollection('wardrobe', [...readCollection('wardrobe'), ...starter.wardrobe]);
    writeCollection('outfits', [...readCollection('outfits'), ...starter.outfits]);
    writeCollection('palettes', [...readCollection('palettes'), ...starter.palettes]);
    writeCollection('moodboards', [...readCollection('moodboards'), ...starter.moodboards]);
    writeCollection('lookbooks', [...readCollection('lookbooks'), ...starter.lookbooks]);
    writeCollection('calendar', [...readCollection('calendar'), ...starter.calendar]);
    writeCollection('profiles', [...readCollection('profiles'), ...starter.profiles]);
    writeCollection('projects', [...readCollection('projects'), ...starter.projects]);
  }

  const token = issueSession(user.id);
  setSessionCookie(res, token);
  res.status(201).json({ user: sanitizeUser(user), token });
});

authRouter.post('/login', requireSafeOriginOrHeader, (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Please enter both your email and password.' });
    return;
  }

  const users = readCollection('users');
  const user = users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Email or password does not match our records.' });
    return;
  }

  const token = issueSession(user.id);
