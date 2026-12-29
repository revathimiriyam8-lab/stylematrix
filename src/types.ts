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
  season: Season;
  occasion: Occasion;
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
  season: Season;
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
  season: Season;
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
