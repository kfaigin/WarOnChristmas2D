import Phaser from 'phaser';
import { SCENERY_RES } from '../config';
import { makeTex } from './draw';

export type PropKind =
  | 'wreath'
  | 'lights'
  | 'candles'
  | 'bush'
  | 'snowman'
  | 'tree'
  | 'bigtree'
  | 'santa'
  | 'deerlights'
  | 'garland'
  | 'banner'
  | 'shopwin'
  | 'nativity'
  | 'inflatable'
  | 'civictree'
  | 'ornament'
  | 'snowflake'
  | 'salebanner'
  | 'displaytree'
  | 'giftwrap'
  | 'bigsnowman'
  | 'fountain'
  | 'wetsign';

export type PropSize = 'small' | 'medium' | 'large' | 'huge';

export const PROP_SIZE: Record<PropKind, PropSize> = {
  wreath: 'small',
  lights: 'small',
  candles: 'small',
  bush: 'medium',
  snowman: 'medium',
  tree: 'medium',
  bigtree: 'large',
  santa: 'large',
  deerlights: 'large',
  garland: 'small',
  banner: 'small',
  shopwin: 'medium',
  nativity: 'medium',
  inflatable: 'large',
  civictree: 'huge',
  ornament: 'small',
  snowflake: 'small',
  salebanner: 'small',
  displaytree: 'medium',
  giftwrap: 'medium',
  bigsnowman: 'large',
  fountain: 'large',
  wetsign: 'small',
};

type Ctx = CanvasRenderingContext2D;

function vgrad(ctx: Ctx, y0: number, y1: number, stops: string[]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

/** Snow cap with a wavy lower edge that tiles every 16 units. */
function snowCap(ctx: Ctx, w: number, depth: number): void {
  ctx.fillStyle = vgrad(ctx, 0, depth + 1, ['#ffffff', '#e7f0ff', '#bccfee']);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  for (let x = w; x >= 0; x -= 0.5) ctx.lineTo(x, depth + Math.sin((x / 16) * Math.PI * 4) * 0.6 + Math.sin((x / 16) * Math.PI * 2) * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(0, 0, w, 0.5);
}

function pebbles(ctx: Ctx, w: number, h: number, y0: number, seed: number): void {
  let k = seed;
  const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 14; i++) {
    const x = 1 + rnd() * (w - 2);
    const y = y0 + 1 + rnd() * (h - y0 - 2);
    const r = 0.4 + rnd() * 0.8;
    ctx.fillStyle = rnd() > 0.5 ? '#3a2b21' : '#6a5242';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.3, r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function softDot(ctx: Ctx, size: number): void {
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}

/** Terrain tiles, the boss gate and particle textures. Characters, props and pickups are painted images. */
export function generateTiles(scene: Phaser.Scene): void {
  makeTex(scene, 'tile_dirt', 16, 16, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 16, ['#5a4536', '#4a3a2e', '#3e3027']);
    ctx.fillRect(0, 0, 16, 16);
    pebbles(ctx, 16, 16, 0, 11);
  }, SCENERY_RES);
  makeTex(scene, 'tile_ground', 16, 16, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 16, ['#6b5240', '#4f3d30', '#4a3a2e']);
    ctx.fillRect(0, 0, 16, 16);
    pebbles(ctx, 16, 16, 5, 3);
    snowCap(ctx, 16, 4);
  }, SCENERY_RES);
  makeTex(scene, 'tile_porch', 16, 6, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 6, ['#a8714a', '#8a5a3b', '#5c3a24']);
    ctx.fillRect(0, 0, 16, 6);
    ctx.fillStyle = 'rgba(60,35,20,0.6)';
    for (const x of [0, 8]) ctx.fillRect(x, 1, 0.3, 5);
    ctx.strokeStyle = 'rgba(90,55,30,0.5)';
    ctx.lineWidth = 0.15;
    for (let y = 2; y < 6; y += 1.1) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(5, y + 0.3, 11, y - 0.3, 16, y);
      ctx.stroke();
    }
    snowCap(ctx, 16, 1.4);
  }, SCENERY_RES);
  makeTex(scene, 'tile_balcony', 16, 6, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 6, ['#ced4da', '#adb5bd', '#6c757d']);
    ctx.fillRect(0, 0, 16, 6);
    ctx.fillStyle = 'rgba(73,80,87,0.6)';
    for (const x of [2, 6, 10, 14]) ctx.fillRect(x, 2.2, 0.6, 3);
    snowCap(ctx, 16, 1.4);
  }, SCENERY_RES);
  makeTex(scene, 'tile_roof', 16, 8, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 8, ['#7a3535', '#6b2f2f', '#4c1f1f']);
    ctx.fillRect(0, 0, 16, 8);
    for (let row = 0; row < 3; row++) {
      const y = 2.5 + row * 2;
      for (let x = (row % 2) * 2; x < 17; x += 4) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(x, y + 1.6, 2, 0.5, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x - 1.8, y, 3.6, 0.4);
      }
    }
    snowCap(ctx, 16, 2.4);
  }, SCENERY_RES);
  makeTex(scene, 'tile_hedge', 16, 10, ({ ctx }) => {
    const leaves = ['#1f6f32', '#2b8a3e', '#37b24d'];
    let k = 5;
    const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    ctx.fillStyle = '#1b5e2b';
    ctx.fillRect(0, 2.5, 16, 7.5);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = leaves[i % 3];
      ctx.beginPath();
      ctx.arc(rnd() * 16, 3 + rnd() * 6.5, 0.9 + rnd() * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [x, y, c] of [[4, 6, '#ffd43b'], [11, 7.5, '#ff4d4d'], [7.5, 8.5, '#4dabf7'], [14, 5.5, '#51cf66']] as const) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 1.6);
      g.addColorStop(0, c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 1.6, y - 1.6, 3.2, 3.2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    snowCap(ctx, 16, 2.8);
  }, SCENERY_RES);
  makeTex(scene, 'tile_awning', 16, 6, ({ ctx }) => {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#f8f9fa' : '#c92a2a';
      ctx.fillRect(i * 4, 0, 4, 4.4);
      ctx.beginPath();
      ctx.arc(i * 4 + 2, 4.4, 2, 0, Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 3.6, 16, 0.8);
    snowCap(ctx, 16, 1.2);
  }, SCENERY_RES);
  makeTex(scene, 'tile_stone', 16, 8, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 8, ['#b8a48c', '#9c8670', '#6e5c4a']);
    ctx.fillRect(0, 0, 16, 8);
    ctx.fillStyle = 'rgba(60,45,30,0.5)';
    ctx.fillRect(0, 4, 16, 0.4);
    for (const x of [3, 11]) ctx.fillRect(x, 0, 0.4, 4);
    for (const x of [7, 15]) ctx.fillRect(x, 4, 0.4, 4);
    snowCap(ctx, 16, 2);
  }, SCENERY_RES);
  makeTex(scene, 'tile_wood', 16, 6, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 6, ['#f1f3f5', '#dee2e6', '#adb5bd']);
    ctx.fillRect(0, 0, 16, 6);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(0, 3, 16, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (const x of [0, 8]) ctx.fillRect(x, 0, 0.3, 6);
    snowCap(ctx, 16, 1.4);
  }, SCENERY_RES);
  makeTex(scene, 'tile_metal', 16, 5, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 5, ['#74c0fc', '#339af0', '#1864ab']);
    ctx.fillRect(0, 0, 16, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = 1; x < 16; x += 2) ctx.fillRect(x, 1.6, 1, 0.5);
    snowCap(ctx, 16, 1.1);
  }, SCENERY_RES);
  makeTex(scene, 'tile_ice', 32, 10, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 10, ['#d0ebff', '#4dabf7', '#1971c2', '#0b4f8a']);
    ctx.fillRect(0, 0, 32, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(0, 0, 32, 0.7);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(3, 2.2, 9, 0.4);
    ctx.fillRect(18, 3.6, 6, 0.35);
    ctx.fillRect(26, 1.6, 4, 0.35);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y] of [[6, 1.4], [21, 2.6], [29, 5]] as const) {
      ctx.fillRect(x - 0.9, y - 0.12, 1.8, 0.24);
      ctx.fillRect(x - 0.12, y - 0.9, 0.24, 1.8);
    }
  }, SCENERY_RES);
  makeTex(scene, 'tile_iceplat', 16, 6, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 6, ['#e7f5ff', '#74c0fc', '#1c7ed6', '#1864ab']);
    ctx.fillRect(0, 0, 16, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(0, 0, 16, 0.6);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(2, 1.8, 5, 0.35);
    ctx.fillRect(10, 3, 4, 0.3);
    ctx.fillStyle = 'rgba(11,79,138,0.6)';
    ctx.fillRect(0, 5.4, 16, 0.6);
  }, SCENERY_RES);
  makeTex(scene, 'gate', 12, 96, ({ ctx }) => {
    ctx.fillStyle = 'rgba(20,24,28,0.85)';
    ctx.fillRect(0, 0, 12, 96);
    const bar = ctx.createLinearGradient(0, 0, 2, 0);
    bar.addColorStop(0, '#212529');
    bar.addColorStop(0.5, '#868e96');
    bar.addColorStop(1, '#212529');
    ctx.fillStyle = bar;
    for (const x of [0.5, 3.75, 7, 10.25]) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.fillRect(0, 0, 1.4, 96);
      ctx.restore();
    }
    ctx.fillStyle = '#495057';
    for (let y = 4; y < 96; y += 16) ctx.fillRect(0, y, 12, 1.2);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(0, 0, 12, 1.5);
  }, SCENERY_RES);
  makeTex(scene, 'spark', 2, 2, ({ ctx }) => softDot(ctx, 2), 4);
  makeTex(scene, 'snowflake', 2, 2, ({ ctx }) => softDot(ctx, 2), 4);
  makeTex(scene, 'puff', 6, 6, ({ ctx }) => softDot(ctx, 6), 4);
}
