import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

export function getImagesDir(): string {
  const dir = path.join(process.cwd(), 'data', 'images');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getPublicImageUrl(filename: string): string {
  const port = process.env.PORT ?? '3001';
  const base = process.env.API_BASE_URL ?? `http://localhost:${port}`;
  return `${base}/api/images/${filename}`;
}

export async function saveImageFromUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`No se pudo descargar la imagen generada (${response.status})`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  return saveImageFromBuffer(buffer);
}

export function saveImageFromBuffer(buffer: Buffer, ext = 'png'): string {
  const filename = `${randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(getImagesDir(), filename), buffer);
  return getPublicImageUrl(filename);
}

export function saveMockImage(topic: string, brandName: string): string {
  const filename = `mock-${randomUUID()}.svg`;
  const safeTopic = topic.slice(0, 60).replace(/[<>&'"]/g, '');
  const safeBrand = brandName.replace(/[<>&'"]/g, '');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0066CC"/>
      <stop offset="100%" style="stop-color:#00A3E0"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <text x="512" y="420" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="42" font-weight="bold">${safeBrand}</text>
  <text x="512" y="500" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="28" opacity="0.9">${safeTopic}</text>
  <text x="512" y="600" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="20" opacity="0.7">Imagen de ejemplo (modo Mock)</text>
</svg>`;

  fs.writeFileSync(path.join(getImagesDir(), filename), svg, 'utf-8');
  return getPublicImageUrl(filename);
}
