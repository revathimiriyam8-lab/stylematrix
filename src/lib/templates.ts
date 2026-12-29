import { uid } from './api';
import type { CanvasLayerItem, Occasion, Season } from '../types';

export interface FashionTemplate {
  id: string;
  name: string;
  style: 'Streetwear' | 'Casual' | 'Formal' | 'Minimal' | 'Vintage' | 'Experimental';
  season: Season;
  occasion: Occasion;
  description: string;
  canvasBg: string;
  palette: string[];
  layers: Array<Omit<CanvasLayerItem, 'id'>>;
}

export const FASHION_TEMPLATES: FashionTemplate[] = [
  {
    id: 'minimal',
    name: 'Editorial Minimal',
    style: 'Minimal',
    season: 'Autumn',
    occasion: 'Work',
    description: 'Relaxed tailoring anchored by warm ivory, muted olive, and espresso leather.',
    canvasBg: '#FAF8F4',
    palette: ['#F3EFE7', '#302923', '#7D7E67', '#B87983'],
    layers: [
      { name: 'Tailored Blazer', category: 'Outerwear', svgKey: 'blazer', colorHex: '#3A3028', x: 70, y: 60, width: 230, height: 270, rotation: -1, zIndex: 2, opacity: 1 },
      { name: 'Linen Shirt', category: 'Tops', svgKey: 'shirt', colorHex: '#F7F4EE', x: 120, y: 92, width: 185, height: 214, rotation: 1, zIndex: 1, opacity: 1 },
      { name: 'Pleated Trousers', category: 'Bottoms', svgKey: 'trousers', colorHex: '#7D7E67', x: 344, y: 74, width: 204, height: 324, rotation: 0, zIndex: 1, opacity: 1 },
      { name: 'Leather Loafers', category: 'Shoes', svgKey: 'loafers', colorHex: '#2E251F', x: 150, y: 360, width: 158, height: 108, rotation: 0, zIndex: 2, opacity: 1 },
      { name: 'Silk Scarf', category: 'Accessories', svgKey: 'scarf', colorHex: '#B87983', x: 192, y: 34, width: 146, height: 88, rotation: -6, zIndex: 3, opacity: 1 },
    ],
  },
  {
    id: 'streetwear',
    name: 'Urban Layering',
    style: 'Streetwear',
    season: 'Spring',
    occasion: 'Casual',
    description: 'Boxy knitwear, wide slate bottoms, and grounded dark boots.',
    canvasBg: '#EAE4D8',
