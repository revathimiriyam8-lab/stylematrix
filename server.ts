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
  setSessionCookie(res, token);
  res.json({ user: sanitizeUser(user), token });
});

authRouter.post('/logout', requireSafeOriginOrHeader, (req: Request, res: Response) => {
  const token = getRequestToken(req);
  if (token) {
    const tokenHash = hashSessionToken(token);
    const sessions = readCollection('sessions').filter((s) => s.tokenHash !== tokenHash);
    writeCollection('sessions', sessions);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req: Request, res: Response) => {
  const settingsList = readCollection('settings');
  const userSettings =
    settingsList.find((s) => s.userId === req.user!.id) || getDefaultSettings(req.user!.id);
  res.json({ user: sanitizeUser(req.user!), settings: userSettings });
});

authRouter.patch('/profile', requireAuth, requireSafeOriginOrHeader, (req: Request, res: Response) => {
  const users = readCollection('users');
  const idx = users.findIndex((u) => u.id === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : users[idx].name;
  const studioTitle =
    typeof req.body?.studioTitle === 'string'
      ? req.body.studioTitle.trim()
      : users[idx].studioTitle;
  const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim() : users[idx].bio;

  if (name.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }

  users[idx] = {
    ...users[idx],
    name: name.slice(0, 80),
    studioTitle: studioTitle.slice(0, 80),
    bio: bio.slice(0, 320),
    updatedAt: new Date().toISOString(),
  };
  writeCollection('users', users);
  res.json({ user: sanitizeUser(users[idx]) });
});

app.use('/api/auth', authRouter);

// ---------------- UPLOADS BLUEPRINT (/api/uploads) ----------------
app.post('/api/uploads', requireAuth, requireSafeOriginOrHeader, (req: Request, res: Response) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:(image\/(png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Upload failed. Choose a PNG, JPEG, WebP, or GIF image.' });
    return;
  }
  const mimeType = match[1];
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const buffer = Buffer.from(match[3], 'base64');

  if (buffer.length > 10 * 1024 * 1024) {
    res.status(413).json({ error: 'Upload failed. The image must be under 10 MB.' });
    return;
  }

  // Basic magic byte validation
  const isPng = buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isGif = buffer.length >= 3 && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mimeType === 'image/png' && !isPng) ||
    (mimeType === 'image/jpeg' && !isJpg) ||
    (mimeType === 'image/gif' && !isGif) ||
    (mimeType === 'image/webp' && !isWebp)
  ) {
    res.status(400).json({ error: 'Upload failed. File content does not match the image format.' });
    return;
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  const target = path.resolve(UPLOADS_DIR, filename);
  if (!target.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }
  fs.writeFileSync(target, buffer);
  res.status(201).json({ url: `/uploads/${filename}`, filename });
});

// ---------------- STARTER KIT & SETTINGS ----------------
app.post('/api/starter/load', requireAuth, requireSafeOriginOrHeader, (req: Request, res: Response) => {
  const existingWardrobe = readCollection('wardrobe').filter((w) => w.userId === req.user!.id);
  if (existingWardrobe.length > 0 && !req.body?.force) {
    res.status(409).json({ error: 'Your wardrobe already contains pieces. Remove them or confirm to add starter pieces.' });
    return;
  }
  const starter = buildStarterKitForUser(req.user!.id);
  writeCollection('wardrobe', [...readCollection('wardrobe'), ...starter.wardrobe]);
  writeCollection('outfits', [...readCollection('outfits'), ...starter.outfits]);
  writeCollection('palettes', [...readCollection('palettes'), ...starter.palettes]);
  writeCollection('moodboards', [...readCollection('moodboards'), ...starter.moodboards]);
  writeCollection('lookbooks', [...readCollection('lookbooks'), ...starter.lookbooks]);
  writeCollection('calendar', [...readCollection('calendar'), ...starter.calendar]);
  writeCollection('profiles', [...readCollection('profiles'), ...starter.profiles]);
  writeCollection('projects', [...readCollection('projects'), ...starter.projects]);
  res.status(201).json({ ok: true, counts: { wardrobe: starter.wardrobe.length, outfits: starter.outfits.length } });
});

app.get('/api/settings', requireAuth, (req: Request, res: Response) => {
  const settings = readCollection('settings');
  const current = settings.find((s) => s.userId === req.user!.id) || getDefaultSettings(req.user!.id);
  res.json(current);
});

app.patch('/api/settings', requireAuth, requireSafeOriginOrHeader, (req: Request, res: Response) => {
  const settings = readCollection('settings');
  const idx = settings.findIndex((s) => s.userId === req.user!.id);
  const current = idx === -1 ? getDefaultSettings(req.user!.id) : settings[idx];
  const updated: UserSettings = {
    ...current,
    autosave: typeof req.body?.autosave === 'boolean' ? req.body.autosave : current.autosave,
    showGrid: typeof req.body?.showGrid === 'boolean' ? req.body.showGrid : current.showGrid,
    defaultSeason: typeof req.body?.defaultSeason === 'string' ? (req.body.defaultSeason as UserSettings['defaultSeason']) : current.defaultSeason,
    defaultCanvasBg: typeof req.body?.defaultCanvasBg === 'string' ? req.body.defaultCanvasBg : current.defaultCanvasBg,
    exportFormat: req.body?.exportFormat === 'pdf' ? 'pdf' : 'png',
    updatedAt: new Date().toISOString(),
  };
  if (idx === -1) settings.push(updated);
  else settings[idx] = updated;
  writeCollection('settings', settings);
  res.json(updated);
});

// ---------------- STUDIO AGGREGATE (/api/studio) ----------------
app.get('/api/studio', requireAuth, (req: Request, res: Response) => {
  const uid = req.user!.id;
  res.json({
    wardrobe: readCollection('wardrobe').filter((i) => i.userId === uid),
    outfits: readCollection('outfits').filter((i) => i.userId === uid),
    moodboards: readCollection('moodboards').filter((i) => i.userId === uid),
    lookbooks: readCollection('lookbooks').filter((i) => i.userId === uid),
    palettes: readCollection('palettes').filter((i) => i.userId === uid),
    calendar: readCollection('calendar').filter((i) => i.userId === uid),
    profiles: readCollection('profiles').filter((i) => i.userId === uid),
    projects: readCollection('projects').filter((i) => i.userId === uid),
    settings: readCollection('settings').find((s) => s.userId === uid) || getDefaultSettings(uid),
  });
});

// ---------------- WARDROBE BLUEPRINT ----------------
const wardrobeRouter = express.Router();
wardrobeRouter.use(requireAuth);

wardrobeRouter.get('/', (req, res) => {
  res.json(readCollection('wardrobe').filter((i) => i.userId === req.user!.id));
});

wardrobeRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Please enter a garment name.' });
    return;
  }
  const item: WardrobeItem = {
    id: createId('itm'),
    userId: req.user!.id,
    name: name.slice(0, 80),
    category: req.body?.category || 'Tops',
    color: typeof req.body?.color === 'string' ? req.body.color.trim().slice(0, 40) : 'Neutral',
    colorHex: typeof req.body?.colorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.colorHex) ? req.body.colorHex : '#302923',
    brand: typeof req.body?.brand === 'string' ? req.body.brand.trim().slice(0, 60) : 'Personal Archive',
    season: req.body?.season || 'All Season',
    occasion: req.body?.occasion || 'Casual',
    tags: Array.isArray(req.body?.tags) ? req.body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 10) : [],
    imageUrl: sanitizeSvgOrUrl(req.body?.imageUrl),
    svgKey: typeof req.body?.svgKey === 'string' ? req.body.svgKey : undefined,
    notes: typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 300) : '',
    createdAt: new Date().toISOString(),
  };
  const all = readCollection('wardrobe');
  all.unshift(item);
  writeCollection('wardrobe', all);
  res.status(201).json(item);
});

wardrobeRouter.patch('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('wardrobe');
  const idx = all.findIndex((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Wardrobe item not found.' });
    return;
  }
  const current = all[idx];
  all[idx] = {
    ...current,
    name: typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim().slice(0, 80) : current.name,
    category: req.body?.category || current.category,
    color: typeof req.body?.color === 'string' ? req.body.color.trim().slice(0, 40) : current.color,
    colorHex: typeof req.body?.colorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.colorHex) ? req.body.colorHex : current.colorHex,
    brand: typeof req.body?.brand === 'string' ? req.body.brand.trim().slice(0, 60) : current.brand,
    season: req.body?.season || current.season,
    occasion: req.body?.occasion || current.occasion,
    tags: Array.isArray(req.body?.tags) ? req.body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 10) : current.tags,
    imageUrl: req.body?.imageUrl !== undefined ? sanitizeSvgOrUrl(req.body.imageUrl) : current.imageUrl,
    notes: typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 300) : current.notes,
  };
  writeCollection('wardrobe', all);
  res.json(all[idx]);
});

wardrobeRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('wardrobe');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Wardrobe item not found.' });
    return;
  }
  writeCollection('wardrobe', next);
  res.json({ ok: true });
});

app.use('/api/wardrobe', wardrobeRouter);

// ---------------- OUTFITS BLUEPRINT ----------------
const outfitsRouter = express.Router();
outfitsRouter.use(requireAuth);

outfitsRouter.get('/', (req, res) => {
  res.json(readCollection('outfits').filter((i) => i.userId === req.user!.id));
});

outfitsRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const now = new Date().toISOString();
  const outfit: OutfitRecord = {
    id: createId('out'),
    userId: req.user!.id,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : 'Untitled Look',
    season: req.body?.season || 'Autumn',
    occasion: req.body?.occasion || 'Casual',
    templateId: typeof req.body?.templateId === 'string' ? req.body.templateId : undefined,
    canvasBg: typeof req.body?.canvasBg === 'string' ? req.body.canvasBg : '#FAF8F4',
    notes: typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 500) : '',
    items: Array.isArray(req.body?.items) ? req.body.items : [],
    paletteColors: Array.isArray(req.body?.paletteColors) ? req.body.paletteColors.slice(0, 8) : [],
    tags: Array.isArray(req.body?.tags) ? req.body.tags.slice(0, 12) : [],
    isFavorite: Boolean(req.body?.isFavorite),
    createdAt: now,
    updatedAt: now,
  };
  const all = readCollection('outfits');
  all.unshift(outfit);
  writeCollection('outfits', all);
  res.status(201).json(outfit);
});

outfitsRouter.patch('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('outfits');
  const idx = all.findIndex((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Outfit not found.' });
    return;
  }
  const current = all[idx];
  all[idx] = {
    ...current,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : current.title,
    season: req.body?.season || current.season,
    occasion: req.body?.occasion || current.occasion,
    templateId: req.body?.templateId !== undefined ? req.body.templateId : current.templateId,
    canvasBg: typeof req.body?.canvasBg === 'string' ? req.body.canvasBg : current.canvasBg,
    notes: typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 500) : current.notes,
    items: Array.isArray(req.body?.items) ? req.body.items : current.items,
    paletteColors: Array.isArray(req.body?.paletteColors) ? req.body.paletteColors.slice(0, 8) : current.paletteColors,
    tags: Array.isArray(req.body?.tags) ? req.body.tags.slice(0, 12) : current.tags,
    isFavorite: typeof req.body?.isFavorite === 'boolean' ? req.body.isFavorite : current.isFavorite,
    updatedAt: new Date().toISOString(),
  };
  writeCollection('outfits', all);
  res.json(all[idx]);
});

outfitsRouter.post('/:id/duplicate', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('outfits');
  const source = all.find((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (!source) {
    res.status(404).json({ error: 'Outfit not found.' });
    return;
  }
  const now = new Date().toISOString();
  const copy: OutfitRecord = {
    ...source,
    id: createId('out'),
    title: `${source.title} Copy`,
    items: source.items.map((item) => ({ ...item, id: createId('lyr') })),
    createdAt: now,
    updatedAt: now,
  };
  all.unshift(copy);
  writeCollection('outfits', all);
  res.status(201).json(copy);
});

outfitsRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('outfits');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Outfit not found.' });
    return;
  }
  writeCollection('outfits', next);
  res.json({ ok: true });
});

app.use('/api/outfits', outfitsRouter);

// ---------------- MOODBOARDS BLUEPRINT ----------------
const moodboardsRouter = express.Router();
moodboardsRouter.use(requireAuth);

moodboardsRouter.get('/', (req, res) => {
  res.json(readCollection('moodboards').filter((i) => i.userId === req.user!.id));
});

moodboardsRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const now = new Date().toISOString();
  const board: MoodboardRecord = {
    id: createId('mbd'),
    userId: req.user!.id,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : 'Untitled Style Board',
    theme: typeof req.body?.theme === 'string' ? req.body.theme.trim().slice(0, 120) : '',
    season: req.body?.season || 'Autumn',
    description: typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : '',
    canvasBg: typeof req.body?.canvasBg === 'string' ? req.body.canvasBg : '#FAF8F4',
    elements: Array.isArray(req.body?.elements) ? req.body.elements : [],
    createdAt: now,
    updatedAt: now,
  };
  const all = readCollection('moodboards');
  all.unshift(board);
  writeCollection('moodboards', all);
  res.status(201).json(board);
});

moodboardsRouter.patch('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('moodboards');
  const idx = all.findIndex((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Style board not found.' });
    return;
  }
  const current = all[idx];
  all[idx] = {
    ...current,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : current.title,
    theme: typeof req.body?.theme === 'string' ? req.body.theme.trim().slice(0, 120) : current.theme,
    season: req.body?.season || current.season,
    description: typeof req.body?.description === 'string' ? req.body.description.slice(0, 400) : current.description,
    canvasBg: typeof req.body?.canvasBg === 'string' ? req.body.canvasBg : current.canvasBg,
    elements: Array.isArray(req.body?.elements) ? req.body.elements : current.elements,
    updatedAt: new Date().toISOString(),
  };
  writeCollection('moodboards', all);
  res.json(all[idx]);
});

moodboardsRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('moodboards');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Style board not found.' });
    return;
  }
  writeCollection('moodboards', next);
  res.json({ ok: true });
});

app.use('/api/moodboards', moodboardsRouter);

// ---------------- LOOKBOOKS BLUEPRINT ----------------
const lookbooksRouter = express.Router();
lookbooksRouter.use(requireAuth);

lookbooksRouter.get('/', (req, res) => {
  res.json(readCollection('lookbooks').filter((i) => i.userId === req.user!.id));
});

lookbooksRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const now = new Date().toISOString();
  const book: LookbookRecord = {
    id: createId('lbk'),
    userId: req.user!.id,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : 'New Lookbook',
    subtitle: typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 120) : '',
    season: req.body?.season || 'Autumn',
    pages: Array.isArray(req.body?.pages) ? req.body.pages : [],
    createdAt: now,
    updatedAt: now,
  };
  const all = readCollection('lookbooks');
  all.unshift(book);
  writeCollection('lookbooks', all);
  res.status(201).json(book);
});

lookbooksRouter.patch('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('lookbooks');
  const idx = all.findIndex((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Lookbook not found.' });
    return;
  }
  const current = all[idx];
  all[idx] = {
    ...current,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : current.title,
    subtitle: typeof req.body?.subtitle === 'string' ? req.body.subtitle.slice(0, 120) : current.subtitle,
    season: req.body?.season || current.season,
    pages: Array.isArray(req.body?.pages) ? req.body.pages : current.pages,
    updatedAt: new Date().toISOString(),
  };
  writeCollection('lookbooks', all);
  res.json(all[idx]);
});

lookbooksRouter.post('/:id/duplicate', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('lookbooks');
  const source = all.find((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (!source) {
    res.status(404).json({ error: 'Lookbook not found.' });
    return;
  }
  const now = new Date().toISOString();
  const copy: LookbookRecord = {
    ...source,
    id: createId('lbk'),
    title: `${source.title} Copy`,
    pages: source.pages.map((p) => ({ ...p, id: createId('pg') })),
    createdAt: now,
    updatedAt: now,
  };
  all.unshift(copy);
  writeCollection('lookbooks', all);
  res.status(201).json(copy);
});

lookbooksRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('lookbooks');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Lookbook not found.' });
    return;
  }
  writeCollection('lookbooks', next);
  res.json({ ok: true });
});

app.use('/api/lookbooks', lookbooksRouter);

// ---------------- PALETTES BLUEPRINT ----------------
const palettesRouter = express.Router();
palettesRouter.use(requireAuth);

palettesRouter.get('/', (req, res) => {
  res.json(readCollection('palettes').filter((i) => i.userId === req.user!.id));
});

palettesRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const record: ColorPaletteRecord = {
    id: createId('pal'),
    userId: req.user!.id,
    name: typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim().slice(0, 80) : 'Untitled Palette',
    mood: typeof req.body?.mood === 'string' ? req.body.mood.trim().slice(0, 80) : '',
    harmonyType: req.body?.harmonyType || 'Custom',
    colors: Array.isArray(req.body?.colors) ? req.body.colors.slice(0, 8) : [],
    notes: typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 300) : '',
    createdAt: new Date().toISOString(),
  };
  const all = readCollection('palettes');
  all.unshift(record);
  writeCollection('palettes', all);
  res.status(201).json(record);
});

palettesRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('palettes');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Palette not found.' });
    return;
  }
  writeCollection('palettes', next);
  res.json({ ok: true });
});

app.use('/api/palettes', palettesRouter);

// ---------------- CALENDAR BLUEPRINT ----------------
const calendarRouter = express.Router();
calendarRouter.use(requireAuth);

calendarRouter.get('/', (req, res) => {
  res.json(readCollection('calendar').filter((i) => i.userId === req.user!.id));
});

calendarRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const date = typeof req.body?.date === 'string' ? req.body.date : '';
  const outfitId = typeof req.body?.outfitId === 'string' ? req.body.outfitId : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !outfitId) {
    res.status(400).json({ error: 'Please choose a valid date and outfit.' });
    return;
  }
  const entry: CalendarEntryRecord = {
    id: createId('cal'),
    userId: req.user!.id,
    date,
    outfitId,
    occasion: typeof req.body?.occasion === 'string' ? req.body.occasion.trim().slice(0, 80) : 'Daily look',
    location: typeof req.body?.location === 'string' ? req.body.location.trim().slice(0, 80) : '',
    notes: typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 300) : '',
    status: req.body?.status === 'worn' ? 'worn' : 'planned',
    createdAt: new Date().toISOString(),
  };
  const all = readCollection('calendar');
  all.unshift(entry);
  writeCollection('calendar', all);
  res.status(201).json(entry);
});

calendarRouter.patch('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('calendar');
  const idx = all.findIndex((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Calendar entry not found.' });
    return;
  }
  const current = all[idx];
  all[idx] = {
    ...current,
    status: req.body?.status === 'worn' ? 'worn' : req.body?.status === 'planned' ? 'planned' : current.status,
    occasion: typeof req.body?.occasion === 'string' ? req.body.occasion.trim().slice(0, 80) : current.occasion,
    location: typeof req.body?.location === 'string' ? req.body.location.trim().slice(0, 80) : current.location,
    notes: typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 300) : current.notes,
  };
  writeCollection('calendar', all);
  res.json(all[idx]);
});

calendarRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('calendar');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Calendar entry not found.' });
    return;
  }
  writeCollection('calendar', next);
  res.json({ ok: true });
});

app.use('/api/calendar', calendarRouter);

// ---------------- STYLE PROFILES BLUEPRINT ----------------
const profilesRouter = express.Router();
profilesRouter.use(requireAuth);

profilesRouter.get('/', (req, res) => {
  res.json(readCollection('profiles').filter((i) => i.userId === req.user!.id));
});

profilesRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Please name your style profile.' });
    return;
  }
  const all = readCollection('profiles');
  const profile: StyleProfileRecord = {
    id: createId('prf'),
    userId: req.user!.id,
    name: name.slice(0, 80),
    aesthetic: typeof req.body?.aesthetic === 'string' ? req.body.aesthetic.trim().slice(0, 120) : '',
    description: typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : '',
    keywords: Array.isArray(req.body?.keywords) ? req.body.keywords.slice(0, 10) : [],
    seasons: Array.isArray(req.body?.seasons) ? req.body.seasons : ['Autumn'],
    preferredColors: Array.isArray(req.body?.preferredColors) ? req.body.preferredColors.slice(0, 8) : ['#F3EFE7', '#302923'],
    isActive: Boolean(req.body?.isActive),
    createdAt: new Date().toISOString(),
  };
  if (profile.isActive) {
    for (const p of all) {
      if (p.userId === req.user!.id) p.isActive = false;
    }
  }
  all.unshift(profile);
  writeCollection('profiles', all);
  res.status(201).json(profile);
});

profilesRouter.patch('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('profiles');
  const idx = all.findIndex((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Style profile not found.' });
    return;
  }
  if (req.body?.isActive === true) {
    for (const p of all) {
      if (p.userId === req.user!.id) p.isActive = false;
    }
  }
  const current = all[idx];
  all[idx] = {
    ...current,
    name: typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim().slice(0, 80) : current.name,
    aesthetic: typeof req.body?.aesthetic === 'string' ? req.body.aesthetic.trim().slice(0, 120) : current.aesthetic,
    description: typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : current.description,
    keywords: Array.isArray(req.body?.keywords) ? req.body.keywords.slice(0, 10) : current.keywords,
    seasons: Array.isArray(req.body?.seasons) ? req.body.seasons : current.seasons,
    preferredColors: Array.isArray(req.body?.preferredColors) ? req.body.preferredColors.slice(0, 8) : current.preferredColors,
    isActive: typeof req.body?.isActive === 'boolean' ? req.body.isActive : current.isActive,
  };
  writeCollection('profiles', all);
  res.json(all[idx]);
});

profilesRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('profiles');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Style profile not found.' });
    return;
  }
  writeCollection('profiles', next);
  res.json({ ok: true });
});

app.use('/api/profiles', profilesRouter);

// ---------------- PROJECTS BLUEPRINT ----------------
const projectsRouter = express.Router();
projectsRouter.use(requireAuth);

projectsRouter.get('/', (req, res) => {
  res.json(readCollection('projects').filter((i) => i.userId === req.user!.id));
});

projectsRouter.post('/', requireSafeOriginOrHeader, (req, res) => {
  const now = new Date().toISOString();
  const project: ProjectRecord = {
    id: createId('prj'),
    userId: req.user!.id,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : 'Untitled Project',
    description: typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 400) : '',
    season: req.body?.season || 'Autumn',
    status: req.body?.status || 'Draft',
    outfitIds: Array.isArray(req.body?.outfitIds) ? req.body.outfitIds : [],
    moodboardIds: Array.isArray(req.body?.moodboardIds) ? req.body.moodboardIds : [],
    lookbookIds: Array.isArray(req.body?.lookbookIds) ? req.body.lookbookIds : [],
    createdAt: now,
    updatedAt: now,
  };
  const all = readCollection('projects');
  all.unshift(project);
  writeCollection('projects', all);
  res.status(201).json(project);
});

projectsRouter.patch('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('projects');
  const idx = all.findIndex((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const current = all[idx];
  all[idx] = {
    ...current,
    title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : current.title,
    description: typeof req.body?.description === 'string' ? req.body.description.slice(0, 400) : current.description,
    season: req.body?.season || current.season,
    status: req.body?.status || current.status,
    outfitIds: Array.isArray(req.body?.outfitIds) ? req.body.outfitIds : current.outfitIds,
    moodboardIds: Array.isArray(req.body?.moodboardIds) ? req.body.moodboardIds : current.moodboardIds,
    lookbookIds: Array.isArray(req.body?.lookbookIds) ? req.body.lookbookIds : current.lookbookIds,
    updatedAt: new Date().toISOString(),
  };
  writeCollection('projects', all);
  res.json(all[idx]);
});

projectsRouter.post('/:id/duplicate', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('projects');
  const source = all.find((i) => i.id === req.params.id && i.userId === req.user!.id);
  if (!source) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const now = new Date().toISOString();
  const copy: ProjectRecord = {
    ...source,
    id: createId('prj'),
    title: `${source.title} Copy`,
    createdAt: now,
    updatedAt: now,
  };
  all.unshift(copy);
  writeCollection('projects', all);
  res.status(201).json(copy);
});

projectsRouter.delete('/:id', requireSafeOriginOrHeader, (req, res) => {
  const all = readCollection('projects');
  const next = all.filter((i) => !(i.id === req.params.id && i.userId === req.user!.id));
  if (next.length === all.length) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  writeCollection('projects', next);
  res.json({ ok: true });
});

app.use('/api/projects', projectsRouter);

// Export full studio JSON backup for the authenticated user
app.get('/api/export/backup', requireAuth, (req, res) => {
  const uid = req.user!.id;
  res.setHeader('Content-Disposition', 'attachment; filename="stylematrix-backup.json"');
  res.json({
    exportedAt: new Date().toISOString(),
    user: sanitizeUser(req.user!),
    wardrobe: readCollection('wardrobe').filter((i) => i.userId === uid),
    outfits: readCollection('outfits').filter((i) => i.userId === uid),
    moodboards: readCollection('moodboards').filter((i) => i.userId === uid),
    lookbooks: readCollection('lookbooks').filter((i) => i.userId === uid),
    palettes: readCollection('palettes').filter((i) => i.userId === uid),
    calendar: readCollection('calendar').filter((i) => i.userId === uid),
    profiles: readCollection('profiles').filter((i) => i.userId === uid),
    projects: readCollection('projects').filter((i) => i.userId === uid),
  });
});

// Unknown API routes return JSON 404
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StyleMatrix studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StyleMatrix server:', err);
  process.exit(1);
});
