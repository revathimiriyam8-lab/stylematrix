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

  ctx.fillStyle = '#302923';
  ctx.font = '600 18px Manrope, sans-serif';
  ctx.fillText(outfit.title, 28, baseH + 36);

  ctx.fillStyle = '#6C6055';
  ctx.font = '400 12px Manrope, sans-serif';
  ctx.fillText(`${outfit.season}  ·  ${outfit.occasion}  ·  ${outfit.items.length} pieces`, 28, baseH + 58);

  const colors = outfit.paletteColors?.length ? outfit.paletteColors : ['#F3EFE7', '#302923', '#B87983'];
  colors.slice(0, 5).forEach((hex, idx) => {
    ctx.fillStyle = hex;
    ctx.fillRect(baseW - 28 - (colors.slice(0, 5).length - idx) * 26, baseH + 30, 20, 20);
    ctx.strokeStyle = '#C9BFAE';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(baseW - 28 - (colors.slice(0, 5).length - idx) * 26, baseH + 30, 20, 20);
  });

  return canvas;
}

export async function renderMoodboardToCanvas(board: MoodboardRecord, scale = 2): Promise<HTMLCanvasElement> {
  const baseW = 720;
  const baseH = 500;
  const footerH = 72;
  const canvas = document.createElement('canvas');
  canvas.width = baseW * scale;
  canvas.height = (baseH + footerH) * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  ctx.scale(scale, scale);
  ctx.fillStyle = board.canvasBg || '#FAF8F4';
  ctx.fillRect(0, 0, baseW, baseH);

  const sorted = [...board.elements].sort((a, b) => a.zIndex - b.zIndex);
  for (const el of sorted) {
    ctx.save();
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate(((el.rotation || 0) * Math.PI) / 180);

    if (el.kind === 'swatch') {
      ctx.fillStyle = el.colorHex || '#B87983';
      ctx.fillRect(-el.width / 2, -el.height / 2, el.width, el.height - 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-el.width / 2, el.height / 2 - 24, el.width, 24);
      ctx.fillStyle = '#302923';
      ctx.font = '500 11px Manrope, sans-serif';
      ctx.fillText(el.label, -el.width / 2 + 8, el.height / 2 - 8);
    } else if (el.kind === 'note') {
      ctx.fillStyle = '#F3EFE7';
      ctx.fillRect(-el.width / 2, -el.height / 2, el.width, el.height);
      ctx.strokeStyle = '#D6CEBE';
      ctx.strokeRect(-el.width / 2, -el.height / 2, el.width, el.height);
      ctx.fillStyle = '#302923';
      ctx.font = '600 12px Manrope, sans-serif';
      ctx.fillText(el.label, -el.width / 2 + 12, -el.height / 2 + 24);
      ctx.font = '400 11px Manrope, sans-serif';
      ctx.fillStyle = '#5A4F46';
      const words = (el.value || '').split(' ');
      let line = '';
      let y = -el.height / 2 + 44;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > el.width - 24) {
          ctx.fillText(line, -el.width / 2 + 12, y);
          line = word;
          y += 16;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, -el.width / 2 + 12, y);
    } else {
      const src = el.imageUrl || garmentToDataUrl(el.svgKey || 'blazer', el.colorHex || '#302923');
      try {
        const img = await loadImage(src);
        ctx.drawImage(img, -el.width / 2, -el.height / 2, el.width, el.height);
      } catch {
        // Ignore broken image
      }
    }
    ctx.restore();
  }

  ctx.fillStyle = '#F3EFE7';
  ctx.fillRect(0, baseH, baseW, footerH);
  ctx.fillStyle = '#302923';
  ctx.font = '600 17px Manrope, sans-serif';
  ctx.fillText(board.title, 24, baseH + 30);
  ctx.fillStyle = '#6C6055';
  ctx.font = '400 12px Manrope, sans-serif';
  ctx.fillText(`${board.season}  ·  ${board.theme || 'Style Board'}`, 24, baseH + 50);

  return canvas;
}

export function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportOutfitPng(outfit: OutfitRecord) {
  const canvas = await renderOutfitToCanvas(outfit, 2);
  const safeName = outfit.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerDownload(canvas.toDataURL('image/png'), `${safeName || 'outfit'}.png`);
}

export async function exportOutfitPdf(outfit: OutfitRecord) {
  const canvas = await renderOutfitToCanvas(outfit, 2);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  pdf.setFillColor(243, 239, 231);
  pdf.rect(0, 0, pageW, 842, 'F');

  pdf.setTextColor(48, 41, 35);
  pdf.setFontSize(22);
  pdf.text(outfit.title, 44, 62);
  pdf.setFontSize(11);
  pdf.setTextColor(108, 96, 85);
  pdf.text(`${outfit.season}  /  ${outfit.occasion}  /  StyleMatrix`, 44, 82);

  const imgW = pageW - 88;
  const imgH = (canvas.height / canvas.width) * imgW;
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 44, 108, imgW, imgH);

  if (outfit.notes) {
    pdf.setTextColor(48, 41, 35);
    pdf.setFontSize(11);
    const lines = pdf.splitTextToSize(outfit.notes, imgW);
    pdf.text(lines, 44, Math.min(130 + imgH, 760));
  }

  const safeName = outfit.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  pdf.save(`${safeName || 'outfit'}.pdf`);
}

export async function exportMoodboardPng(board: MoodboardRecord) {
  const canvas = await renderMoodboardToCanvas(board, 2);
  const safeName = board.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerDownload(canvas.toDataURL('image/png'), `${safeName || 'style-board'}.png`);
}

export async function exportLookbookPdf(lookbook: LookbookRecord, outfits: OutfitRecord[]) {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < lookbook.pages.length; i++) {
    if (i > 0) pdf.addPage();
    const page = lookbook.pages[i];
    pdf.setFillColor(243, 239, 231);
    pdf.rect(0, 0, pageW, pageH, 'F');

    pdf.setTextColor(48, 41, 35);
    pdf.setFontSize(10);
    pdf.text(`${lookbook.title}  /  Page ${i + 1} of ${lookbook.pages.length}`, 48, 42);

    pdf.setFontSize(28);
    pdf.text(page.heading || lookbook.title, 48, 92);

    if (page.body) {
      pdf.setFontSize(12);
      pdf.setTextColor(90, 79, 70);
      const lines = pdf.splitTextToSize(page.body, 320);
      pdf.text(lines, 48, 124);
    }

    page.swatchColors.slice(0, 5).forEach((hex, idx) => {
      const clean = hex.replace('#', '');
      const num = parseInt(clean, 16);
      if (!Number.isNaN(num)) {
        pdf.setFillColor((num >> 16) & 255, (num >> 8) & 255, num & 255);
        pdf.rect(48 + idx * 36, pageH - 72, 26, 26, 'F');
      }
    });

    const linkedOutfits = page.outfitIds
      .map((id) => outfits.find((o) => o.id === id))
      .filter((o): o is OutfitRecord => Boolean(o));

    if (linkedOutfits.length === 1) {
      const canvas = await renderOutfitToCanvas(linkedOutfits[0], 1.5);
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 400, 96, 390, 368);
    } else if (linkedOutfits.length >= 2) {
      const c1 = await renderOutfitToCanvas(linkedOutfits[0], 1.5);
      const c2 = await renderOutfitToCanvas(linkedOutfits[1], 1.5);
      pdf.addImage(c1.toDataURL('image/png'), 'PNG', 392, 118, 200, 189);
      pdf.addImage(c2.toDataURL('image/png'), 'PNG', 604, 118, 200, 189);
    }
  }

  const safeName = lookbook.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  pdf.save(`${safeName || 'lookbook'}.pdf`);
}
