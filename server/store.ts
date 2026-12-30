import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  studioTitle: string;
  bio: string;
  createdAt: string;
  updatedAt: string;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface WardrobeItem {
  id: string;
  userId: string;
  name: string;
  category: 'Tops' | 'Bottoms' | 'Dresses' | 'Outerwear' | 'Shoes' | 'Accessories';
  color: string;
  colorHex: string;
  brand: string;
  season: 'Spring' | 'Summer' | 'Autumn' | 'Winter' | 'All Season';
  occasion: 'Casual' | 'Work' | 'Formal' | 'Evening' | 'Travel' | 'Editorial';
  tags: string[];
  imageUrl?: string;
  svgKey?: string;
  notes?: string;
  createdAt: string;
}

export interface CanvasLayerItem {
  id: string;
  wardrobeId?: string;
  name: string;
  category: WardrobeItem['category'];
  colorHex: string;
  imageUrl?: string;
  svgKey?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity: number;
  flipX?: boolean;
}

export interface OutfitRecord {
  id: string;
  userId: string;
  title: string;
  season: WardrobeItem['season'];
  occasion: WardrobeItem['occasion'];
  templateId?: string;
  canvasBg: string;
  notes: string;
  items: CanvasLayerItem[];
  paletteColors: string[];
  tags: string[];
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MoodboardElement {
  id: string;
  kind: 'garment' | 'image' | 'swatch' | 'note';
  label: string;
  value?: string;
  colorHex?: string;
  imageUrl?: string;
  svgKey?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
}

export interface MoodboardRecord {
  id: string;
  userId: string;
  title: string;
  theme: string;
  season: WardrobeItem['season'];
  description: string;
  canvasBg: string;
  elements: MoodboardElement[];
  createdAt: string;
  updatedAt: string;
}

export interface LookbookPage {
  id: string;
  layout: 'cover' | 'split' | 'grid' | 'single' | 'notes';
  heading: string;
  body: string;
  outfitIds: string[];
  swatchColors: string[];
  backgroundHex: string;
}

export interface LookbookRecord {
  id: string;
  userId: string;
  title: string;
  subtitle: string;
  season: WardrobeItem['season'];
  pages: LookbookPage[];
  createdAt: string;
  updatedAt: string;
}

export interface ColorPaletteRecord {
  id: string;
  userId: string;
  name: string;
  mood: string;
  harmonyType: 'Monochrome' | 'Analogous' | 'Complementary' | 'Triadic' | 'Editorial Neutral' | 'Custom';
  colors: Array<{ hex: string; name: string; role: string }>;
  notes: string;
  createdAt: string;
}

export interface CalendarEntryRecord {
  id: string;
  userId: string;
  date: string;
  outfitId: string;
  occasion: string;
  location: string;
  notes: string;
  status: 'planned' | 'worn';
  createdAt: string;
}

export interface StyleProfileRecord {
  id: string;
  userId: string;
  name: string;
  aesthetic: string;
  description: string;
  keywords: string[];
  seasons: WardrobeItem['season'][];
  preferredColors: string[];
  isActive: boolean;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  season: WardrobeItem['season'];
  status: 'Draft' | 'In Progress' | 'Ready' | 'Archived';
  outfitIds: string[];
  moodboardIds: string[];
  lookbookIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  userId: string;
  autosave: boolean;
  showGrid: boolean;
  defaultSeason: WardrobeItem['season'];
  defaultCanvasBg: string;
  exportFormat: 'png' | 'pdf';
  updatedAt: string;
}

export type CollectionMap = {
  users: StoredUser[];
  sessions: SessionRecord[];
  wardrobe: WardrobeItem[];
  outfits: OutfitRecord[];
  moodboards: MoodboardRecord[];
  lookbooks: LookbookRecord[];
  palettes: ColorPaletteRecord[];
  calendar: CalendarEntryRecord[];
  profiles: StyleProfileRecord[];
  projects: ProjectRecord[];
  settings: UserSettings[];
};

export type CollectionName = keyof CollectionMap;

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const BACKUP_DIR = path.resolve(DATA_DIR, 'backups');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

export function ensureStorageDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function filePathFor(name: CollectionName): string {
  return path.resolve(DATA_DIR, `${name}.json`);
}

export function readCollection<K extends CollectionName>(name: K): CollectionMap[K] {
  ensureStorageDirs();
  const target = filePathFor(name);
  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, '[]', 'utf8');
    return [] as unknown as CollectionMap[K];
  }
  try {
    const raw = fs.readFileSync(target, 'utf8');
    const parsed = JSON.parse(raw);
    return (Array.isArray(parsed) ? parsed : []) as CollectionMap[K];
  } catch {
    return [] as unknown as CollectionMap[K];
  }
}

export function writeCollection<K extends CollectionName>(name: K, data: CollectionMap[K]): void {
  ensureStorageDirs();
  const target = filePathFor(name);
  const tempPath = `${target}.${crypto.randomUUID()}.tmp`;

  if (fs.existsSync(target)) {
    const backupPath = path.resolve(BACKUP_DIR, `${name}.bak.json`);
    try {
      fs.copyFileSync(target, backupPath);
    } catch {
      // Non-fatal backup failure should not corrupt primary write.
    }
  }

  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, target);
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    studioTitle: user.studioTitle,
    bio: user.bio,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
