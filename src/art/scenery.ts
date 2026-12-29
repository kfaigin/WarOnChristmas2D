import Phaser from 'phaser';
import { SCENERY_RES } from '../config';
import { makeTex, seeded } from './draw';

export interface HouseStyle {
  wall: string;
  wallDark: string;
  trim: string;
  roof: string;
  chimney: boolean;
}

export const HOUSE_STYLES: HouseStyle[][] = [
  [
    { wall: '#7d8597', wallDark: '#6c7383', trim: '#ced4da', roof: '#4a3f3f', chimney: false },
    { wall: '#a68a64', wallDark: '#937753', trim: '#e9ecef', roof: '#4a3f3f', chimney: false },
  ],
  [
    { wall: '#b5838d', wallDark: '#a1707a', trim: '#f8f9fa', roof: '#5a2a2a', chimney: true },
    { wall: '#6d8a96', wallDark: '#5c7884', trim: '#f8f9fa', roof: '#3d3d5c', chimney: true },
  ],
  [
    { wall: '#e9c46a', wallDark: '#d4ae55', trim: '#ffffff', roof: '#6b2f2f', chimney: true },
    { wall: '#a8dadc', wallDark: '#92c5c7', trim: '#ffffff', roof: '#1d3557', chimney: true },
  ],
  [
    { wall: '#f1faee', wallDark: '#dfe7dc', trim: '#ffd43b', roof: '#2b2d42', chimney: true },
    { wall: '#e5989b', wallDark: '#d0858a', trim: '#ffffff', roof: '#2b2d42', chimney: true },
  ],
];

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

const BULBS = ['#ff4d4d', '#51cf66', '#4dabf7', '#ffd43b', '#f783ac'];

function bulbs(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, sag: number, rnd: () => number): void {
  ctx.strokeStyle = '#1b3d22';
  ctx.lineWidth = 0.25;
  const n = Math.max(2, Math.floor((x1 - x0) / 14));
  const seg = (x1 - x0) / n;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  for (let i = 0; i < n; i++) ctx.quadraticCurveTo(x0 + seg * (i + 0.5), y + sag * 2, x0 + seg * (i + 1), y);
  ctx.stroke();
  for (let x = x0 + 2; x < x1 - 1; x += 3.2) {
    const t = ((x - x0) % seg) / seg;
    const by = y + sag * 4 * t * (1 - t) + 0.7;
    const c = BULBS[Math.floor(rnd() * BULBS.length)];
    const g = ctx.createRadialGradient(x, by, 0, x, by, 2.4);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = g;
    ctx.fillRect(x - 2.4, by - 2.4, 4.8, 4.8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, by, 0.55, 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(x - 0.25, by - 0.5, 0.25, 0.35);
  }
}

function windowPane(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lit: boolean, trim: string, shutter: string): void {
  ctx.fillStyle = shutter;
  ctx.fillRect(x - 3.4, y, 2.6, h);
  ctx.fillRect(x + w + 0.8, y, 2.6, h);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let yy = y + 1; yy < y + h; yy += 1.2) {
    ctx.fillRect(x - 3.1, yy, 2, 0.25);
    ctx.fillRect(x + w + 1.1, yy, 2, 0.25);
  }
  if (lit) {
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 1.3);
    g.addColorStop(0, 'rgba(255,214,120,0.35)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - w, y - h / 2, w * 3, h * 2);
  }
  ctx.fillStyle = trim;
  ctx.fillRect(x - 0.9, y - 0.9, w + 1.8, h + 1.8);
  const glass = ctx.createLinearGradient(0, y, 0, y + h);
  if (lit) {
    glass.addColorStop(0, '#ffe8a3');
    glass.addColorStop(1, '#f5b04a');
  } else {
    glass.addColorStop(0, '#2c3e66');
    glass.addColorStop(1, '#16213a');
  }
  ctx.fillStyle = glass;
  ctx.fillRect(x, y, w, h);
  if (lit) {
    ctx.fillStyle = 'rgba(178,34,52,0.75)';
    ctx.fillRect(x, y, w * 0.22, h);
    ctx.fillRect(x + w * 0.78, y, w * 0.22, h);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.15, y + h);
    ctx.lineTo(x + w * 0.55, y);
    ctx.lineTo(x + w * 0.75, y);
    ctx.lineTo(x + w * 0.35, y + h);
    ctx.fill();
  }
  ctx.fillStyle = trim;
  ctx.fillRect(x + w / 2 - 0.35, y, 0.7, h);
  ctx.fillRect(x, y + h / 2 - 0.35, w, 0.7);
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 1.2, w / 2 + 1.6, 0.9, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(x - 1.6, y + h + 0.9, w + 3.2, 0.9);
}

/**
 * Facade drawn bottom-left anchored. `wallTop` is height of the main roof platform,
 * `peak` the height of the roof triangle above it.
 */
export function generateHouse(
  scene: Phaser.Scene,
  key: string,
  w: number,
  wallTop: number,
  peak: number,
  floors: number[],
  style: HouseStyle,
  seed: number,
): void {
  const h = wallTop + peak;
  const rnd = seeded(seed);
  makeTex(scene, key, w, h, ({ ctx }) => {
    const wallY = peak;
    // siding
    const wall = ctx.createLinearGradient(0, wallY, w, h);
    wall.addColorStop(0, shade(style.wall, 0.08));
    wall.addColorStop(1, shade(style.wall, -0.12));
    ctx.fillStyle = wall;
    ctx.fillRect(0, wallY, w, wallTop);
    for (let y = wallY + 2.2; y < h; y += 2.2) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, y, w, 0.3);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(0, y + 0.3, w, 0.3);
    }
    const eaveShadow = ctx.createLinearGradient(0, wallY, 0, wallY + 10);
    eaveShadow.addColorStop(0, 'rgba(0,0,30,0.45)');
    eaveShadow.addColorStop(1, 'rgba(0,0,30,0)');
    ctx.fillStyle = eaveShadow;
    ctx.fillRect(0, wallY, w, 10);
    // floor bands and corner boards
    ctx.fillStyle = style.trim;
    ctx.fillRect(0, wallY, 2, wallTop);
    ctx.fillRect(w - 2, wallY, 2, wallTop);
    for (const f of floors) ctx.fillRect(0, h - f - 0.6, w, 1.2);
    ctx.fillStyle = shade(style.wall, -0.45);
    ctx.fillRect(0, h - 3, w, 3);
    // roof
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-4, wallY + 1);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w + 4, wallY + 1);
    ctx.closePath();
    const roof = ctx.createLinearGradient(0, 0, 0, wallY);
    roof.addColorStop(0, shade(style.roof, 0.15));
    roof.addColorStop(1, shade(style.roof, -0.25));
    ctx.fillStyle = roof;
    ctx.fill();
    ctx.clip();
    for (let row = 0, y = 2; y < wallY + 1; y += 2.4, row++) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(-4, y, w + 8, 0.35);
      for (let x = -4 + (row % 2) * 1.6; x < w + 4; x += 3.2) ctx.fillRect(x, y - 2.4, 0.25, 2.4);
    }
    // snow blanket along the top of the roof
    ctx.fillStyle = 'rgba(244,248,255,0.92)';
    ctx.beginPath();
    const drift = Math.min(4, peak * 0.15);
    ctx.moveTo(-4, wallY - 1);
    ctx.lineTo(w / 2, -1);
    ctx.lineTo(w + 4, wallY - 1);
    for (let s = 1; s >= -0.0001; s -= 0.05) ctx.lineTo(w / 2 + s * (w / 2 + 4), s * (wallY + 1) + drift * (0.7 + 0.3 * Math.sin(s * 17 + seed)));
    for (let s = 0; s <= 1.0001; s += 0.05) ctx.lineTo(w / 2 - s * (w / 2 + 4), s * (wallY + 1) + drift * (0.7 + 0.3 * Math.sin(s * 13 + seed * 2)));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // chimney
    if (style.chimney) {
      const cx = Math.round(w * 0.72);
      const cy = Math.max(0, Math.round(peak * 0.35));
      ctx.fillStyle = '#7f3b2c';
      ctx.fillRect(cx, cy, 10, peak - cy);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let y = cy + 1.5, r = 0; y < peak; y += 1.5, r++) {
        ctx.fillRect(cx, y, 10, 0.25);
        for (let x = cx + (r % 2) * 1.5; x < cx + 10; x += 3) ctx.fillRect(x, y - 1.5, 0.25, 1.5);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(cx + 7, cy, 3, peak - cy);
      ctx.fillStyle = '#f4f8ff';
      ctx.beginPath();
      ctx.ellipse(cx + 5, cy, 6.2, 1.4, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - 1, cy, 12, 1);
    }
    // windows per floor band
    const bands = [0, ...floors, wallTop];
    const count = Math.max(2, Math.floor(w / 46));
    for (let b = 0; b < bands.length - 1; b++) {
      const lo = bands[b];
      const hi = bands[b + 1];
      const bandH = hi - lo;
      if (bandH < 18) continue;
      const winH = Math.min(14, bandH - 12);
      const winY = h - hi + Math.round((bandH - winH) / 2) + 2;
      for (let i = 0; i < count; i++) {
        if (b === 0 && i === 0) continue;
        windowPane(ctx, Math.round(((i + 0.5) * w) / count) - 5, winY, 10, winH, rnd() > 0.2, style.trim, shade(style.roof, 0.1));
      }
    }
    // door with porch light and wreath
    const dx = Math.round(w / 2 / count) - 6;
    const lamp = ctx.createRadialGradient(dx + 15, h - 20, 0, dx + 15, h - 20, 14);
    lamp.addColorStop(0, 'rgba(255,220,140,0.55)');
    lamp.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(dx - 12, h - 36, 42, 36);
    ctx.fillStyle = style.trim;
    ctx.fillRect(dx - 1.2, h - 24, 14.4, 24);
    const door = ctx.createLinearGradient(dx, 0, dx + 12, 0);
    door.addColorStop(0, '#8f2323');
    door.addColorStop(1, '#5e1414');
    ctx.fillStyle = door;
    ctx.fillRect(dx, h - 22.5, 12, 22.5);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 0.35;
    for (const [px, py, pw, ph] of [[1.5, 12, 3.8, 7], [6.7, 12, 3.8, 7]]) ctx.strokeRect(dx + px, h - 22.5 + py, pw, ph);
    ctx.strokeStyle = '#2f9e44';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(dx + 6, h - 17, 2.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e03131';
    ctx.fillRect(dx + 5.2, h - 15, 1.6, 1.2);
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(dx + 10, h - 10, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe8a3';
    ctx.fillRect(dx + 14.2, h - 21, 1.6, 2.2);
    // string lights along the eaves
    bulbs(ctx, 1, w - 1, wallY + 1.2, 1.4, rnd);
  }, SCENERY_RES);
}
