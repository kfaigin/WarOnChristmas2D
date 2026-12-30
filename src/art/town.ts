import Phaser from 'phaser';
import { SCENERY_RES } from '../config';
import type { BuildingDef } from '../levels/suburbs';
import { makeTex, seeded } from './draw';

type Ctx = CanvasRenderingContext2D;

const BRICKS: Record<string, [string, string, string]> = {
  shop: ['#8f3b2e', '#6e2a20', '#c9a27a'],
  cafe: ['#4a5d78', '#34435a', '#e9d8a6'],
  diner: ['#2f6f5e', '#1f4d41', '#ffd8a8'],
  hall: ['#5f564e', '#3f3832', '#a89f94'],
};

function stringLights(ctx: Ctx, x1: number, x2: number, y: number, sag: number, rnd: () => number): void {
  const cols = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac'];
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  for (let x = x1; x <= x2; x += 1) ctx.lineTo(x, y + Math.sin(((x - x1) / 14) * Math.PI) ** 2 * sag);
  ctx.stroke();
  for (let x = x1 + 2; x < x2; x += 3.5) {
    const yy = y + Math.sin(((x - x1) / 14) * Math.PI) ** 2 * sag + 0.6;
    const c = cols[Math.floor(rnd() * cols.length)];
    ctx.fillStyle = c + '55';
    ctx.beginPath();
    ctx.arc(x, yy, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, yy, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function litWindow(ctx: Ctx, x: number, y: number, w: number, h: number, rnd: () => number): void {
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x - 0.6, y - 0.6, w + 1.2, h + 1.2);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rnd() < 0.8 ? '#ffe8a3' : '#5c677d');
  g.addColorStop(1, '#f59f00');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(43,33,24,0.8)';
  ctx.fillRect(x + w / 2 - 0.3, y, 0.6, h);
  ctx.fillRect(x, y + h / 2 - 0.3, w, 0.6);
}

function facade(ctx: Ctx, b: BuildingDef, rnd: () => number): void {
  const { w, h } = b;
  const [c1, c2, trim] = BRICKS[b.kind] ?? BRICKS.shop;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(2, 6, w - 4, h - 6);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 8; y < h; y += 3) for (let x = 2 + ((y / 3) % 2) * 3; x < w - 2; x += 6) ctx.fillRect(x, y, 5.4, 0.35);
  // cornice + snow
  ctx.fillStyle = trim;
  ctx.fillRect(0, 2, w, 4);
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, 0, w, 2.2);
  // ground floor: shop window + door
  const sw = w * 0.5;
  ctx.fillStyle = trim;
  ctx.fillRect(w * 0.06, h - 32, sw + 4, 32);
  litWindow(ctx, w * 0.06 + 2, h - 29, sw, 22, () => 0.5);
  ctx.fillStyle = '#5c3d2e';
  ctx.fillRect(w * 0.66, h - 26, 12, 26);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(w * 0.66 + 9.5, h - 13, 1.2, 1.2);
  // wreath on door
  ctx.strokeStyle = '#2b8a3e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(w * 0.66 + 6, h - 19, 2.6, 0, Math.PI * 2);
  ctx.stroke();
  // upper floors
  for (const f of b.floors.slice(1).concat(b.floors.length === 1 ? [b.floors[0]] : [])) {
    const y = h - f - 38;
    for (let x = 12; x + 12 < w; x += 26) litWindow(ctx, x, y + 6, 12, 16, rnd);
  }
  // sign band
  if (b.sign) {
    const sy = h - 52;
    ctx.fillStyle = '#212529';
    ctx.fillRect(w * 0.1, sy, w * 0.8, 10);
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,212,59,0.35)';
    ctx.fillText(b.sign, w / 2 + 0.4, sy + 5.4);
    ctx.fillStyle = b.kind === 'cafe' ? '#ffa8a8' : b.kind === 'diner' ? '#99e9f2' : '#ffe066';
    ctx.fillText(b.sign, w / 2, sy + 5);
  }
  stringLights(ctx, 2, w - 2, 6, 3, rnd);
}

function hall(ctx: Ctx, b: BuildingDef, rnd: () => number): void {
  const { w, h } = b;
  facade(ctx, { ...b, sign: undefined }, rnd);
  // pediment + clock
  ctx.fillStyle = '#efe6d8';
  ctx.beginPath();
  ctx.moveTo(w * 0.3, 6);
  ctx.lineTo(w / 2, -0);
  ctx.lineTo(w * 0.7, 6);
  ctx.fill();
  ctx.fillStyle = '#fff9db';
  ctx.beginPath();
  ctx.arc(w / 2, 26, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(w / 2, 26);
  ctx.lineTo(w / 2, 19);
  ctx.moveTo(w / 2, 26);
  ctx.lineTo(w / 2 + 5, 26);
  ctx.stroke();
  for (let x = 20; x < w - 10; x += 40) {
    ctx.fillStyle = '#b5aca2';
    ctx.fillRect(x, h - 120, 7, 120);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(x + 5, h - 120, 2, 120);
  }
  if (b.sign) {
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#495057';
    ctx.fillText(b.sign, w / 2, 48);
  }
}

function bandstand(ctx: Ctx, b: BuildingDef, rnd: () => number): void {
  const { w, h } = b;
  // stage skirt
  ctx.fillStyle = '#8f3b2e';
  ctx.fillRect(0, h - 24, w, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  for (let x = 4; x < w; x += 10) ctx.fillRect(x, h - 22, 4, 20);
  // posts
  for (let x = 8; x < w; x += (w - 16) / 4) {
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(x - 2, h - 96, 4, 72);
    ctx.fillStyle = '#c92a2a';
    for (let y = h - 92; y < h - 26; y += 8) ctx.fillRect(x - 2, y, 4, 2.5);
  }
  // railing
  ctx.fillStyle = '#f1f3f5';
  ctx.fillRect(0, h - 40, w, 2);
  for (let x = 4; x < w; x += 6) ctx.fillRect(x, h - 40, 1, 16);
  // dome roof
  ctx.fillStyle = '#2b8a3e';
  ctx.beginPath();
  ctx.moveTo(4, h - 96);
  ctx.quadraticCurveTo(w / 2, h - 96 - 36, w - 4, h - 96);
  ctx.fill();
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.moveTo(4, h - 96);
  ctx.quadraticCurveTo(w / 2, h - 96 - 38, w - 4, h - 96);
  ctx.quadraticCurveTo(w / 2, h - 96 - 30, 4, h - 96);
  ctx.fill();
  stringLights(ctx, 6, w - 6, h - 94, 4, rnd);
}

function playground(ctx: Ctx, b: BuildingDef): void {
  const { w, h } = b;
  ctx.lineCap = 'round';
  // climbing frame
  ctx.strokeStyle = '#fab005';
  ctx.lineWidth = 2;
  for (const x of [12, 50, 92, 150]) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x, h - (x > 80 ? 96 : x > 30 ? 62 : 30));
    ctx.stroke();
  }
  ctx.strokeStyle = '#e03131';
  ctx.lineWidth = 1;
  for (let y = h - 12; y > h - 90; y -= 10) {
    ctx.beginPath();
    ctx.moveTo(92, y);
    ctx.lineTo(150, y);
    ctx.stroke();
  }
  // slide
  ctx.strokeStyle = '#be4bdb';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, h - 96);
  ctx.quadraticCurveTo(190, h - 70, w - 4, h - 4);
  ctx.stroke();
  // swing set
  ctx.strokeStyle = '#495057';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(160, h);
  ctx.lineTo(185, h - 60);
  ctx.lineTo(210, h);
  ctx.stroke();
}

/** Bakes a Town Square building facade texture into `b.key`. */
export function generateBuilding(scene: Phaser.Scene, b: BuildingDef): void {
  const rnd = seeded(b.seed);
  makeTex(scene, b.key, b.w, b.h, ({ ctx }) => {
    if (b.kind === 'bandstand') bandstand(ctx, b, rnd);
    else if (b.kind === 'playground') playground(ctx, b);
    else if (b.kind === 'hall') hall(ctx, b, rnd);
    else facade(ctx, b, rnd);
  }, SCENERY_RES);
}
