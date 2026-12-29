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
