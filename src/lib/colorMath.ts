function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 48, g: 41, b: 35 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clamp(Math.round(r), 0, 255), clamp(Math.round(g), 0, 255), clamp(Math.round(b), 0, 255)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function adjustHex(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  if (amount >= 0) {
    return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
  }
  const f = 1 + amount;
  return rgbToHex(r * f, g * f, b * f);
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function getContrastText(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? '#302923' : '#FAF8F4';
}

export type HarmonyMode = 'Monochrome' | 'Analogous' | 'Complementary' | 'Triadic' | 'Editorial Neutral';

export function generateHarmonyPalette(
  baseHex: string,
  mode: HarmonyMode,
): Array<{ hex: string; name: string; role: string }> {
  const { h, s, l } = hexToHsl(baseHex);

  switch (mode) {
    case 'Monochrome':
      return [
        { hex: hslToHex(h, clamp(s * 0.45, 8, 30), 92), name: 'Soft Wash', role: 'Highlight' },
        { hex: hslToHex(h, clamp(s * 0.7, 10, 45), clamp(l + 18, 52, 82)), name: 'Mid Tint', role: 'Support' },
        { hex: baseHex.toUpperCase(), name: 'Core Shade', role: 'Base' },
        { hex: hslToHex(h, clamp(s * 0.9, 12, 50), clamp(l - 22, 16, 40)), name: 'Deep Anchor', role: 'Anchor' },
      ];
    case 'Analogous':
      return [
        { hex: '#F3EFE7', name: 'Warm Ivory', role: 'Canvas' },
        { hex: hslToHex(h - 28, clamp(s, 14, 52), clamp(l + 8, 34, 70)), name: 'Left Shift', role: 'Support' },
        { hex: baseHex.toUpperCase(), name: 'Core Tone', role: 'Base' },
