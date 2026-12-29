import React from 'react';
import { adjustHex, hexToRgb } from './colorMath';
import type { GarmentCategory } from '../types';

export interface GarmentTemplateDef {
  svgKey: string;
  label: string;
  category: GarmentCategory;
  defaultColor: string;
  defaultHex: string;
  defaultWidth: number;
  defaultHeight: number;
}

export const GARMENT_LIBRARY: GarmentTemplateDef[] = [
  { svgKey: 'blazer', label: 'Tailored Blazer', category: 'Outerwear', defaultColor: 'Espresso', defaultHex: '#3A3028', defaultWidth: 230, defaultHeight: 270 },
  { svgKey: 'trench', label: 'Belted Trench', category: 'Outerwear', defaultColor: 'Warm Ivory', defaultHex: '#E8E0D1', defaultWidth: 226, defaultHeight: 340 },
  { svgKey: 'overcoat', label: 'Wool Overcoat', category: 'Outerwear', defaultColor: 'Camel Sand', defaultHex: '#B69A7B', defaultWidth: 226, defaultHeight: 340 },
  { svgKey: 'shirt', label: 'Linen Shirt', category: 'Tops', defaultColor: 'Chalk White', defaultHex: '#F7F4EE', defaultWidth: 200, defaultHeight: 230 },
  { svgKey: 'knit', label: 'Cashmere Knit', category: 'Tops', defaultColor: 'Dusty Rose', defaultHex: '#B87983', defaultWidth: 206, defaultHeight: 215 },
  { svgKey: 'tank', label: 'Silk Camisole', category: 'Tops', defaultColor: 'Warm Ivory', defaultHex: '#ECE6DA', defaultWidth: 162, defaultHeight: 196 },
  { svgKey: 'trousers', label: 'Pleated Trousers', category: 'Bottoms', defaultColor: 'Muted Olive', defaultHex: '#7D7E67', defaultWidth: 200, defaultHeight: 315 },
  { svgKey: 'skirt', label: 'Column Midi Skirt', category: 'Bottoms', defaultColor: 'Ivory Cream', defaultHex: '#EAE3D4', defaultWidth: 190, defaultHeight: 275 },
  { svgKey: 'shorts', label: 'Tailored Shorts', category: 'Bottoms', defaultColor: 'Warm Cognac', defaultHex: '#9C7C62', defaultWidth: 176, defaultHeight: 158 },
  { svgKey: 'dress', label: 'Silk Slip Dress', category: 'Dresses', defaultColor: 'Rosewood', defaultHex: '#9E6872', defaultWidth: 210, defaultHeight: 345 },
  { svgKey: 'loafers', label: 'Leather Loafers', category: 'Shoes', defaultColor: 'Dark Espresso', defaultHex: '#2E251F', defaultWidth: 156, defaultHeight: 108 },
  { svgKey: 'boots', label: 'Ankle Boots', category: 'Shoes', defaultColor: 'Charcoal Espresso', defaultHex: '#332C27', defaultWidth: 158, defaultHeight: 146 },
  { svgKey: 'tote', label: 'Leather Tote', category: 'Accessories', defaultColor: 'Warm Cognac', defaultHex: '#805A42', defaultWidth: 154, defaultHeight: 168 },
  { svgKey: 'scarf', label: 'Silk Scarf', category: 'Accessories', defaultColor: 'Dusty Rose', defaultHex: '#B87983', defaultWidth: 158, defaultHeight: 96 },
  { svgKey: 'sunglasses', label: 'Acetate Frames', category: 'Accessories', defaultColor: 'Espresso', defaultHex: '#3A3028', defaultWidth: 138, defaultHeight: 60 },
  { svgKey: 'belt', label: 'Buckle Belt', category: 'Accessories', defaultColor: 'Dark Espresso', defaultHex: '#2E251F', defaultWidth: 180, defaultHeight: 54 },
];

function strokeFor(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const lum = (r * 299 + g * 587 + b * 114) / 1000;
  return lum < 85 ? adjustHex(hex, 0.28) : adjustHex(hex, -0.38);
}

export function buildGarmentSvgMarkup(svgKey: string, colorHex: string): string {
  const base = colorHex || '#3A3028';
  const hi = adjustHex(base, 0.14);
  const shade = adjustHex(base, -0.18);
  const deep = adjustHex(base, -0.3);
  const st = strokeFor(base);

  switch (svgKey) {
    case 'blazer':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280" fill="none">
        <path d="M84 28 L52 40 L20 120 L16 210 L48 214 L60 126 L64 252 L114 256 L120 162 L126 256 L176 252 L180 126 L192 214 L224 210 L220 120 L188 40 L156 28 C144 48 96 48 84 28Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M84 28 L120 126 L156 28 C142 44 98 44 84 28Z" fill="${deep}" stroke="${st}" stroke-width="1.6"/>
        <path d="M84 28 L66 76 L92 92 L78 106 L120 162 L98 70Z" fill="${hi}" stroke="${st}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M156 28 L174 76 L148 92 L162 106 L120 162 L142 70Z" fill="${hi}" stroke="${st}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M120 162 L120 255" stroke="${st}" stroke-width="1.6"/>
        <path d="M72 192 H104 M136 192 H168" stroke="${st}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M142 108 H162" stroke="${st}" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="112" cy="176" r="4" fill="${deep}" stroke="${st}" stroke-width="1.2"/>
        <circle cx="112" cy="204" r="4" fill="${deep}" stroke="${st}" stroke-width="1.2"/>
        <path d="M58 118 L66 248" stroke="${shade}" stroke-width="2" opacity="0.55"/>
