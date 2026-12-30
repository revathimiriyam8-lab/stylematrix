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
