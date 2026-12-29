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
        <path d="M182 118 L174 248" stroke="${shade}" stroke-width="2" opacity="0.55"/>
      </svg>`;
    case 'trench':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" fill="none">
        <path d="M86 24 L50 38 L18 142 L14 226 L48 228 L58 134 L48 314 L192 314 L182 134 L192 228 L226 226 L222 142 L190 38 L154 24 C140 42 100 42 86 24Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M86 24 L60 54 L94 74 L120 120 L146 74 L180 54 L154 24 C138 38 102 38 86 24Z" fill="${hi}" stroke="${st}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M120 120 L120 314" stroke="${st}" stroke-width="1.5"/>
        <path d="M56 168 Q120 182 184 168 L184 186 Q120 198 56 186Z" fill="${shade}" stroke="${st}" stroke-width="1.6"/>
        <rect x="108" y="168" width="24" height="22" rx="3" fill="${deep}" stroke="${st}" stroke-width="1.5"/>
        <path d="M110 186 L98 258 L112 260 L122 188" fill="${shade}" stroke="${st}" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="104" cy="112" r="3.4" fill="${deep}"/>
        <circle cx="136" cy="112" r="3.4" fill="${deep}"/>
        <circle cx="104" cy="144" r="3.4" fill="${deep}"/>
        <circle cx="136" cy="144" r="3.4" fill="${deep}"/>
        <circle cx="104" cy="218" r="3.4" fill="${deep}"/>
        <circle cx="136" cy="218" r="3.4" fill="${deep}"/>
        <path d="M18 206 H48 M192 206 H222" stroke="${st}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'overcoat':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" fill="none">
        <path d="M84 22 L48 38 L22 146 L20 232 L50 234 L60 138 L52 318 L188 318 L180 138 L190 234 L220 232 L218 146 L192 38 L156 22 C142 40 98 40 84 22Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M84 22 L120 132 L156 22" fill="${deep}" stroke="${st}" stroke-width="1.5"/>
        <path d="M84 22 L64 78 L98 110 L120 162 L92 58Z" fill="${hi}" stroke="${st}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M156 22 L176 78 L142 110 L120 162 L148 58Z" fill="${hi}" stroke="${st}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M120 162 L120 318" stroke="${st}" stroke-width="1.6"/>
        <circle cx="112" cy="186" r="4" fill="${deep}"/>
        <circle cx="112" cy="228" r="4" fill="${deep}"/>
        <path d="M68 214 L96 220 M172 214 L144 220" stroke="${st}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'shirt':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 250" fill="none">
        <path d="M78 26 L44 40 L16 112 L22 186 L50 188 L58 106 L58 220 Q110 238 162 220 L162 106 L170 188 L198 186 L204 112 L176 40 L142 26 C130 40 90 40 78 26Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M78 26 L110 54 L142 26 C130 16 90 16 78 26Z" fill="${shade}" stroke="${st}" stroke-width="1.6"/>
        <path d="M78 26 L92 64 L110 50 L128 64 L142 26" fill="${hi}" stroke="${st}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M110 50 L110 228" stroke="${st}" stroke-width="1.4"/>
        <circle cx="110" cy="84" r="2.2" fill="${deep}"/>
        <circle cx="110" cy="116" r="2.2" fill="${deep}"/>
        <circle cx="110" cy="148" r="2.2" fill="${deep}"/>
        <circle cx="110" cy="180" r="2.2" fill="${deep}"/>
        <rect x="124" y="88" width="28" height="32" rx="3" stroke="${st}" stroke-width="1.3" fill="${hi}" opacity="0.7"/>
        <path d="M22 172 H50 M170 172 H198" stroke="${st}" stroke-width="1.6"/>
      </svg>`;
    case 'knit':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 230" fill="none">
        <path d="M78 26 Q110 52 142 26 L176 40 L204 128 L194 196 L166 196 L160 112 L162 204 H58 L60 112 L54 196 L26 196 L16 128 L44 40 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M74 26 Q110 62 146 26 Q142 18 110 20 Q78 18 74 26Z" fill="${shade}" stroke="${st}" stroke-width="1.6"/>
        <rect x="58" y="190" width="104" height="16" rx="2" fill="${shade}" stroke="${st}" stroke-width="1.5"/>
        <rect x="25" y="182" width="29" height="14" rx="2" fill="${shade}" stroke="${st}" stroke-width="1.4"/>
        <rect x="166" y="182" width="29" height="14" rx="2" fill="${shade}" stroke="${st}" stroke-width="1.4"/>
        <path d="M74 190 V206 M88 190 V206 M102 190 V206 M116 190 V206 M130 190 V206 M144 190 V206" stroke="${st}" stroke-width="1.1" opacity="0.5"/>
        <path d="M76 58 Q110 82 144 58" stroke="${hi}" stroke-width="2.4" opacity="0.55" stroke-linecap="round"/>
      </svg>`;
    case 'tank':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 220" fill="none">
        <path d="M54 22 H66 L68 62 Q90 80 112 62 L114 22 H126 L132 74 L144 202 Q90 210 36 202 L48 74 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M68 62 Q90 80 112 62" stroke="${hi}" stroke-width="3" opacity="0.7"/>
        <path d="M66 108 Q64 156 58 200" stroke="${shade}" stroke-width="2" opacity="0.45"/>
        <path d="M114 108 Q116 156 122 200" stroke="${hi}" stroke-width="2" opacity="0.45"/>
      </svg>`;
    case 'trousers':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 330" fill="none">
        <path d="M52 24 H158 L178 308 H118 L105 112 L92 308 H32 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="52" y="24" width="106" height="22" fill="${shade}" stroke="${st}" stroke-width="1.6"/>
        <path d="M105 46 V112" stroke="${st}" stroke-width="1.6"/>
        <path d="M74 46 L68 128 M84 46 L78 104 M136 46 L142 128 M126 46 L132 104" stroke="${st}" stroke-width="1.3" opacity="0.7"/>
        <path d="M64 132 L58 302 M146 132 L152 302" stroke="${hi}" stroke-width="2" opacity="0.45"/>
        <circle cx="105" cy="35" r="3" fill="${deep}"/>
      </svg>`;
    case 'skirt':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 290" fill="none">
        <path d="M62 28 H138 L166 266 Q100 278 34 266 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="62" y="28" width="76" height="18" fill="${shade}" stroke="${st}" stroke-width="1.5"/>
        <path d="M84 46 L68 264 M116 46 L132 264" stroke="${hi}" stroke-width="2.2" opacity="0.5"/>
        <path d="M100 46 L100 270" stroke="${shade}" stroke-width="1.6" opacity="0.45"/>
      </svg>`;
    case 'shorts':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 170" fill="none">
        <path d="M40 24 H150 L166 144 H104 L95 92 L86 144 H24 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="40" y="24" width="110" height="20" fill="${shade}" stroke="${st}" stroke-width="1.6"/>
        <path d="M95 44 V92" stroke="${st}" stroke-width="1.6"/>
        <path d="M64 44 L58 102 M126 44 L132 102" stroke="${st}" stroke-width="1.4" opacity="0.65"/>
        <circle cx="95" cy="34" r="3" fill="${deep}"/>
      </svg>`;
    case 'dress':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 360" fill="none">
        <path d="M72 22 V66 M148 22 V66" stroke="${st}" stroke-width="3" stroke-linecap="round"/>
        <path d="M64 66 Q110 86 156 66 L146 138 Q174 236 178 338 Q110 350 42 338 Q46 236 74 138 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M64 66 Q110 86 156 66" stroke="${hi}" stroke-width="3" opacity="0.65"/>
        <path d="M88 122 Q74 220 72 334" stroke="${hi}" stroke-width="2.5" opacity="0.45"/>
        <path d="M132 122 Q146 220 148 334" stroke="${shade}" stroke-width="2.5" opacity="0.45"/>
      </svg>`;
    case 'loafers':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120" fill="none">
        <g transform="translate(8,8)">
          <path d="M22 30 C22 10 66 10 66 30 L72 78 C72 98 20 100 18 78 Z" fill="${base}" stroke="${st}" stroke-width="2"/>
          <path d="M22 48 Q45 38 68 48 L66 60 Q45 50 24 60 Z" fill="${shade}" stroke="${st}" stroke-width="1.4"/>
          <path d="M32 30 Q45 20 58 30" stroke="${hi}" stroke-width="2" opacity="0.6"/>
        </g>
        <g transform="translate(92,16)">
          <path d="M22 30 C22 10 66 10 66 30 L72 78 C72 98 20 100 18 78 Z" fill="${base}" stroke="${st}" stroke-width="2"/>
          <path d="M22 48 Q45 38 68 48 L66 60 Q45 50 24 60 Z" fill="${shade}" stroke="${st}" stroke-width="1.4"/>
          <path d="M32 30 Q45 20 58 30" stroke="${hi}" stroke-width="2" opacity="0.6"/>
        </g>
      </svg>`;
    case 'boots':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 160" fill="none">
        <path d="M38 24 H84 V94 C84 114 148 112 152 130 V140 H36 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M36 140 H72 V148 H36 Z M110 140 H152 V146 H110 Z" fill="${deep}" stroke="${st}" stroke-width="1.5"/>
        <rect x="48" y="34" width="24" height="44" rx="10" fill="${shade}" stroke="${st}" stroke-width="1.3"/>
        <path d="M90 112 Q122 114 146 126" stroke="${hi}" stroke-width="2" opacity="0.5"/>
      </svg>`;
    case 'tote':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 190" fill="none">
        <path d="M62 72 C62 18 118 18 118 72" stroke="${deep}" stroke-width="7" stroke-linecap="round"/>
        <path d="M28 68 H152 L140 168 H40 Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M40 68 L48 168 M140 68 L132 168" stroke="${shade}" stroke-width="2" opacity="0.65"/>
        <path d="M74 68 V88 H106 V68" stroke="${hi}" stroke-width="1.5" opacity="0.6"/>
      </svg>`;
    case 'scarf':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 110" fill="none">
        <path d="M14 58 C46 12 96 18 116 42 C136 66 164 46 178 28 C176 62 146 92 104 82 C70 74 42 94 14 58Z" fill="${base}" stroke="${st}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M28 56 C56 30 88 34 108 52 C126 68 152 60 166 44" stroke="${hi}" stroke-width="3" opacity="0.65" stroke-linecap="round"/>
        <path d="M36 68 C66 56 88 64 110 74" stroke="${shade}" stroke-width="2" opacity="0.6" stroke-linecap="round"/>
      </svg>`;
    case 'sunglasses':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 70" fill="none">
        <rect x="14" y="16" width="62" height="40" rx="14" fill="${deep}" stroke="${base}" stroke-width="6"/>
        <rect x="104" y="16" width="62" height="40" rx="14" fill="${deep}" stroke="${base}" stroke-width="6"/>
        <path d="M76 28 Q90 18 104 28" stroke="${base}" stroke-width="6" stroke-linecap="round"/>
        <path d="M26 26 L44 26 L26 44 Z" fill="#FFFFFF" opacity="0.22"/>
        <path d="M116 26 L134 26 L116 44 Z" fill="#FFFFFF" opacity="0.22"/>
      </svg>`;
    case 'belt':
    default:
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 60" fill="none">
        <rect x="12" y="18" width="186" height="22" rx="4" fill="${base}" stroke="${st}" stroke-width="2"/>
        <rect x="34" y="12" width="32" height="34" rx="5" fill="none" stroke="${hi}" stroke-width="5"/>
        <line x1="34" y1="29" x2="54" y2="29" stroke="${hi}" stroke-width="3"/>
        <circle cx="144" cy="29" r="2.2" fill="${hi}"/>
        <circle cx="160" cy="29" r="2.2" fill="${hi}"/>
        <circle cx="176" cy="29" r="2.2" fill="${hi}"/>
      </svg>`;
  }
}

export function garmentToDataUrl(svgKey: string, colorHex: string): string {
  const markup = buildGarmentSvgMarkup(svgKey, colorHex);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

export const GarmentArtwork: React.FC<{
  svgKey?: string;
  imageUrl?: string;
  colorHex: string;
  alt: string;
  className?: string;
}> = ({ svgKey, imageUrl, colorHex, alt, className = '' }) => {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`w-full h-full object-contain select-none ${className}`}
      />
    );
  }
  const src = garmentToDataUrl(svgKey || 'blazer', colorHex || '#302923');
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`w-full h-full object-contain select-none ${className}`}
    />
  );
};
