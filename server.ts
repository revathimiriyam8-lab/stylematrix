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
