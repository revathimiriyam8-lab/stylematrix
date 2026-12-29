export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter' | 'All Season';
export type Occasion = 'Casual' | 'Work' | 'Formal' | 'Evening' | 'Travel' | 'Editorial';
export type GarmentCategory =
  | 'Tops'
  | 'Bottoms'
  | 'Dresses'
  | 'Outerwear'
  | 'Shoes'
  | 'Accessories';

export interface User {
  id: string;
  name: string;
  email: string;
  studioTitle: string;
  bio: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  userId: string;
  autosave: boolean;
  showGrid: boolean;
  defaultSeason: Season;
  defaultCanvasBg: string;
  exportFormat: 'png' | 'pdf';
  updatedAt: string;
}

export interface WardrobeItem {
  id: string;
  userId: string;
  name: string;
  category: GarmentCategory;
  color: string;
  colorHex: string;
  brand: string;
  season: Season;
  occasion: Occasion;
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
  category: GarmentCategory;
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
