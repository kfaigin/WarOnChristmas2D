import Phaser from 'phaser';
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
  makeTex(scene, key, w, h, (g) => {
    const wallY = peak;
    g.p(0, wallY, w, wallTop, style.wall);
    for (let y = wallY + 3; y < h; y += 4) g.p(0, y, w, 1, style.wallDark);
    g.p(0, wallY, 2, wallTop, style.trim);
    g.p(w - 2, wallY, 2, wallTop, style.trim);
    // roof triangle
    g.tri(-4, 0, w + 8, peak + 1, style.roof);
    for (let row = 0; row < peak; row += 5) {
      const span = Math.round(((w + 8) * (row + 1)) / (peak + 1));
      g.p(Math.round((w - span) / 2), row, span, 1, '#00000033');
    }
    const capSpan = Math.round(((w + 8) * 4) / (peak + 1));
    g.p(Math.round((w - capSpan) / 2), 0, capSpan, 2, '#f4f8ff');
    if (style.chimney) {
      const cx = Math.round(w * 0.72);
      const cy = Math.max(0, Math.round(peak * 0.35));
      g.p(cx, cy, 10, peak - cy, '#7f3b2c');
      g.p(cx - 1, cy, 12, 2, '#f4f8ff');
    }
    // windows per floor band
    const bands = [0, ...floors, wallTop];
    for (let b = 0; b < bands.length - 1; b++) {
      const lo = bands[b];
      const hi = bands[b + 1];
      const bandH = hi - lo;
      if (bandH < 18) continue;
      const winH = Math.min(14, bandH - 12);
      const winY = h - hi + Math.round((bandH - winH) / 2) + 2;
      const count = Math.max(2, Math.floor(w / 46));
      for (let i = 0; i < count; i++) {
        const wx = Math.round(((i + 0.5) * w) / count) - 5;
        if (b === 0 && i === 0) continue;
        const lit = rnd() > 0.2;
        g.p(wx - 1, winY - 1, 12, winH + 2, style.trim);
        g.p(wx, winY, 10, winH, lit ? '#ffe8a3' : '#22304a');
        g.p(wx + 4, winY, 1, winH, style.trim);
        g.p(wx, winY + Math.floor(winH / 2), 10, 1, style.trim);
      }
    }
    // door
    const dx = Math.round(w / 2 / Math.max(2, Math.floor(w / 46))) - 6;
    g.p(dx - 1, h - 23, 14, 23, style.trim);
    g.p(dx, h - 22, 12, 22, '#7f1d1d');
    g.dot(dx + 9, h - 11, '#ffd43b');
  });
}

export function generateBackdrop(scene: Phaser.Scene): void {
  makeTex(scene, 'sky', 480, 270, (g) => {
    const stops = ['#05070f', '#0a1026', '#0f1a3a', '#16244d', '#1d2f5c'];
    for (let y = 0; y < 270; y++) {
      g.p(0, y, 480, 1, stops[Math.min(stops.length - 1, Math.floor((y / 270) * stops.length))]);
    }
    const rnd = seeded(42);
    for (let i = 0; i < 90; i++) g.dot(Math.floor(rnd() * 480), Math.floor(rnd() * 180), rnd() > 0.8 ? '#ffffff' : '#9fb3d9');
    g.disc(400, 46, 14, '#f1f3f5');
    g.disc(406, 42, 12, '#0a1026');
  });
  makeTex(scene, 'skyline', 480, 90, (g) => {
    const rnd = seeded(7);
    let x = 0;
    while (x < 480) {
      const w = 30 + Math.floor(rnd() * 40);
      const hh = 30 + Math.floor(rnd() * 40);
      const top = 90 - hh;
      g.p(x, top, w, hh, '#141d38');
      g.tri(x - 3, top - 14, w + 6, 14, '#141d38');
      for (let i = 0; i < 4; i++) {
        if (rnd() > 0.45) g.p(x + 4 + Math.floor(rnd() * (w - 10)), top + 6 + Math.floor(rnd() * (hh - 14)), 3, 3, '#e8c56a');
      }
      for (let i = x; i < x + w; i += 3) g.dot(i, top - 1, ['#ff4d4d', '#51cf66', '#4dabf7', '#ffd43b'][(i / 3) % 4 | 0]);
      x += w + 4 + Math.floor(rnd() * 10);
    }
    g.p(0, 84, 480, 6, '#0d1428');
  });
}
