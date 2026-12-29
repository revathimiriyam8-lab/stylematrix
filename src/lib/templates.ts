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
    palette: ['#3E3A36', '#92927A', '#C2A88B', '#F7F4EE'],
    layers: [
      { name: 'Wool Overcoat', category: 'Outerwear', svgKey: 'overcoat', colorHex: '#3E3A36', x: 58, y: 42, width: 224, height: 332, rotation: -2, zIndex: 1, opacity: 1 },
      { name: 'Cashmere Knit', category: 'Tops', svgKey: 'knit', colorHex: '#92927A', x: 300, y: 54, width: 204, height: 210, rotation: 2, zIndex: 2, opacity: 1 },
      { name: 'Pleated Trousers', category: 'Bottoms', svgKey: 'trousers', colorHex: '#C2A88B', x: 312, y: 210, width: 184, height: 256, rotation: 0, zIndex: 1, opacity: 1 },
      { name: 'Ankle Boots', category: 'Shoes', svgKey: 'boots', colorHex: '#2E251F', x: 112, y: 332, width: 154, height: 140, rotation: -2, zIndex: 3, opacity: 1 },
      { name: 'Acetate Frames', category: 'Accessories', svgKey: 'sunglasses', colorHex: '#302923', x: 420, y: 36, width: 130, height: 56, rotation: 5, zIndex: 3, opacity: 1 },
    ],
  },
  {
    id: 'casual',
    name: 'Weekend Linen',
    style: 'Casual',
    season: 'Summer',
    occasion: 'Travel',
    description: 'Breathable chalk shirt, tailored cognac shorts, and an open day tote.',
    canvasBg: '#F3EFE7',
    palette: ['#F7F4EE', '#9C7C62', '#805A42', '#302923'],
    layers: [
      { name: 'Linen Shirt', category: 'Tops', svgKey: 'shirt', colorHex: '#F7F4EE', x: 76, y: 56, width: 216, height: 248, rotation: -1, zIndex: 1, opacity: 1 },
      { name: 'Tailored Shorts', category: 'Bottoms', svgKey: 'shorts', colorHex: '#9C7C62', x: 330, y: 84, width: 184, height: 164, rotation: 2, zIndex: 1, opacity: 1 },
      { name: 'Leather Tote', category: 'Accessories', svgKey: 'tote', colorHex: '#805A42', x: 344, y: 258, width: 156, height: 168, rotation: -3, zIndex: 2, opacity: 1 },
      { name: 'Leather Loafers', category: 'Shoes', svgKey: 'loafers', colorHex: '#2E251F', x: 112, y: 334, width: 158, height: 108, rotation: 0, zIndex: 2, opacity: 1 },
      { name: 'Acetate Frames', category: 'Accessories', svgKey: 'sunglasses', colorHex: '#3A3028', x: 194, y: 292, width: 132, height: 56, rotation: -4, zIndex: 3, opacity: 1 },
    ],
  },
  {
    id: 'formal',
    name: 'Evening Column',
    style: 'Formal',
    season: 'All Season',
    occasion: 'Evening',
    description: 'Restrained evening proportion pairing rosewood silk with deep espresso outerwear.',
    canvasBg: '#F1E6E7',
    palette: ['#8F545E', '#302923', '#E8E0D1', '#B87983'],
    layers: [
      { name: 'Silk Slip Dress', category: 'Dresses', svgKey: 'dress', colorHex: '#8F545E', x: 120, y: 46, width: 218, height: 354, rotation: 0, zIndex: 2, opacity: 1 },
      { name: 'Tailored Blazer', category: 'Outerwear', svgKey: 'blazer', colorHex: '#302923', x: 326, y: 66, width: 214, height: 252, rotation: 3, zIndex: 1, opacity: 1 },
      { name: 'Ankle Boots', category: 'Shoes', svgKey: 'boots', colorHex: '#2E251F', x: 358, y: 312, width: 156, height: 142, rotation: 0, zIndex: 2, opacity: 1 },
      { name: 'Silk Scarf', category: 'Accessories', svgKey: 'scarf', colorHex: '#B87983', x: 52, y: 92, width: 142, height: 86, rotation: -12, zIndex: 3, opacity: 1 },
    ],
  },
  {
    id: 'vintage',
    name: 'Archive Trench',
    style: 'Vintage',
    season: 'Autumn',
    occasion: 'Editorial',
    description: 'Classic gabardine trench, satin midi skirt, and tortoiseshell eyewear.',
    canvasBg: '#F3EFE7',
    palette: ['#E8E0D1', '#805A42', '#EAE3D4', '#B87983'],
    layers: [
      { name: 'Belted Trench', category: 'Outerwear', svgKey: 'trench', colorHex: '#E8E0D1', x: 64, y: 36, width: 230, height: 344, rotation: -1, zIndex: 1, opacity: 1 },
      { name: 'Column Midi Skirt', category: 'Bottoms', svgKey: 'skirt', colorHex: '#9C7C62', x: 332, y: 122, width: 190, height: 274, rotation: 2, zIndex: 1, opacity: 1 },
      { name: 'Silk Camisole', category: 'Tops', svgKey: 'tank', colorHex: '#B87983', x: 346, y: 24, width: 152, height: 168, rotation: -1, zIndex: 2, opacity: 1 },
      { name: 'Buckle Belt', category: 'Accessories', svgKey: 'belt', colorHex: '#302923', x: 186, y: 392, width: 174, height: 50, rotation: 0, zIndex: 3, opacity: 1 },
    ],
  },
  {
    id: 'experimental',
    name: 'Tonal Asymmetry',
    style: 'Experimental',
    season: 'Winter',
    occasion: 'Editorial',
    description: 'Sculptural oversized layering mixing warm slate, dusty rose, and dark bark.',
    canvasBg: '#E7E8E1',
    palette: ['#6C7378', '#B87983', '#302923', '#F3EFE7'],
    layers: [
      { name: 'Wool Overcoat', category: 'Outerwear', svgKey: 'overcoat', colorHex: '#6C7378', x: 90, y: 38, width: 240, height: 356, rotation: -4, zIndex: 1, opacity: 1 },
      { name: 'Silk Slip Dress', category: 'Dresses', svgKey: 'dress', colorHex: '#B87983', x: 248, y: 80, width: 196, height: 318, rotation: 5, zIndex: 2, opacity: 0.94 },
      { name: 'Ankle Boots', category: 'Shoes', svgKey: 'boots', colorHex: '#2E251F', x: 390, y: 294, width: 164, height: 148, rotation: -6, zIndex: 3, opacity: 1 },
      { name: 'Leather Tote', category: 'Accessories', svgKey: 'tote', colorHex: '#302923', x: 46, y: 288, width: 146, height: 158, rotation: 6, zIndex: 3, opacity: 1 },
    ],
  },
];

export function instantiateTemplate(template: FashionTemplate): CanvasLayerItem[] {
  return template.layers.map((layer) => ({
    ...layer,
    id: uid('lyr'),
  }));
}
