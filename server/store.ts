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
