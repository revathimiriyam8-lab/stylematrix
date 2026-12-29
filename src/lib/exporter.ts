import { jsPDF } from 'jspdf';
import { garmentToDataUrl } from './garments';
import type { LookbookRecord, MoodboardRecord, OutfitRecord } from '../types';

export async function removeSolidBackgroundLocally(
  dataUrl: string,
  tolerance = 36,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 900;
      let width = img.naturalWidth;
      let height = img.naturalHeight;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      const sample = (x: number, y: number) => {
        const i = (y * width + x) * 4;
        return [data[i], data[i + 1], data[i + 2]];
      };
      const corners = [
        sample(0, 0),
        sample(width - 1, 0),
        sample(0, height - 1),
        sample(width - 1, height - 1),
      ];
      const bgR = Math.round(corners.reduce((a, c) => a + c[0], 0) / 4);
      const bgG = Math.round(corners.reduce((a, c) => a + c[1], 0) / 4);
      const bgB = Math.round(corners.reduce((a, c) => a + c[2], 0) / 4);

      const visited = new Uint8Array(width * height);
      const stack: number[] = [0, width - 1, (height - 1) * width, height * width - 1];

      const isClose = (idx: number) => {
        const p = idx * 4;
        const dr = data[p] - bgR;
        const dg = data[p + 1] - bgG;
        const db = data[p + 2] - bgB;
        return Math.sqrt(dr * dr + dg * dg + db * db) <= tolerance;
      };

      while (stack.length > 0) {
        const idx = stack.pop()!;
        if (visited[idx]) continue;
        visited[idx] = 1;
        if (!isClose(idx)) continue;

        data[idx * 4 + 3] = 0;
        const x = idx % width;
        const y = Math.floor(idx / width);
        if (x > 0) stack.push(idx - 1);
        if (x < width - 1) stack.push(idx + 1);
        if (y > 0) stack.push(idx - width);
        if (y < height - 1) stack.push(idx + width);
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Could not read the image for background removal.'));
    img.src = dataUrl;
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load.'));
    img.src = src;
  });
}

export async function renderOutfitToCanvas(outfit: OutfitRecord, scale = 2): Promise<HTMLCanvasElement> {
  const baseW = 640;
  const baseH = 520;
  const footerH = 84;
  const canvas = document.createElement('canvas');
  canvas.width = baseW * scale;
  canvas.height = (baseH + footerH) * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  ctx.scale(scale, scale);
  ctx.fillStyle = outfit.canvasBg || '#FAF8F4';
  ctx.fillRect(0, 0, baseW, baseH);

  ctx.strokeStyle = '#D6CEBE';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, baseW - 24, baseH - 24);

  const sorted = [...outfit.items].sort((a, b) => a.zIndex - b.zIndex);
  for (const layer of sorted) {
    const src = layer.imageUrl || garmentToDataUrl(layer.svgKey || 'blazer', layer.colorHex);
    try {
      const img = await loadImage(src);
      ctx.save();
      ctx.globalAlpha = layer.opacity ?? 1;
      const cx = layer.x + layer.width / 2;
      const cy = layer.y + layer.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
      if (layer.flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, -layer.width / 2, -layer.height / 2, layer.width, layer.height);
      ctx.restore();
    } catch {
      // Skip layer if image cannot render
    }
  }

  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(0, baseH, baseW, footerH);
  ctx.fillStyle = '#D6CEBE';
  ctx.fillRect(0, baseH, baseW, 1);

