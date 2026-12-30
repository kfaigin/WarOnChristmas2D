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

const LIGHT_COLS = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac'];

/** Skating rink seen side-on: receding ice with light reflections, red-and-white boards, a sign on posts. */
function rink(ctx: Ctx, b: BuildingDef, rnd: () => number): void {
  const { w, h } = b;
  const iceTop = h - 20;
  const boardTop = iceTop - 11;
  // receding ice surface
  const g = ctx.createLinearGradient(0, iceTop, 0, h);
  g.addColorStop(0, '#0b3d6e');
  g.addColorStop(0.45, '#1971c2');
  g.addColorStop(1, '#74c0fc');
  ctx.fillStyle = g;
  ctx.fillRect(0, iceTop, w, h - iceTop);
  // back boards: white panels, red rail and kick plate
  ctx.fillStyle = '#f1f3f5';
  ctx.fillRect(0, boardTop, w, iceTop - boardTop);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 24; x < w; x += 24) ctx.fillRect(x, boardTop + 1.6, 0.5, iceTop - boardTop - 3.2);
  ctx.fillStyle = '#c92a2a';
  ctx.fillRect(0, boardTop, w, 1.8);
  ctx.fillRect(0, iceTop - 2.2, w, 2.2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, boardTop - 0.6, w, 0.6);
  // reflections of the board-top string lights in the ice
  const lights: [number, string][] = [];
  for (let x = 6; x < w - 4; x += 7) lights.push([x, LIGHT_COLS[Math.floor(rnd() * LIGHT_COLS.length)]]);
  for (const [x, c] of lights) {
    const r = ctx.createLinearGradient(0, iceTop, 0, iceTop + 11);
    r.addColorStop(0, c + '66');
    r.addColorStop(1, c + '00');
    ctx.fillStyle = r;
    ctx.beginPath();
    ctx.ellipse(x, iceTop + 4, 1.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // reflection of the boards and gloss streaks
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, iceTop, w, 2.5);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 18; i++) {
    const y = iceTop + 4 + rnd() * (h - iceTop - 6);
    ctx.fillRect(rnd() * w, y, 8 + rnd() * 26, 0.35);
  }
  // string lights along the board rail
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(0, boardTop - 0.4);
  ctx.lineTo(w, boardTop - 0.4);
  ctx.stroke();
  for (const [x, c] of lights) {
    ctx.fillStyle = c + '55';
    ctx.beginPath();
    ctx.arc(x, boardTop, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, boardTop, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // end boards
  for (const x of [0, w - 5]) {
    ctx.fillStyle = '#f1f3f5';
    ctx.fillRect(x, boardTop, 5, h - boardTop);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(x, boardTop, 5, 1.8);
    ctx.fillRect(x, h - 3, 5, 3);
    ctx.fillRect(x + 2.2, boardTop + 2, 0.6, h - boardTop - 5);
  }
  // sign on two posts
  const sw = 120;
  const sx = (w - sw) / 2;
  ctx.fillStyle = '#343a40';
  ctx.fillRect(sx + 14, 18, 2.4, boardTop - 18);
  ctx.fillRect(sx + sw - 16.4, 18, 2.4, boardTop - 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx - 1.4, 2.6, sw + 2.8, 18.8);
  ctx.fillStyle = '#c92a2a';
  ctx.fillRect(sx, 4, sw, 16);
  ctx.fillStyle = '#ffffff';
  for (let x = sx; x < sx + sw; x += 6) ctx.fillRect(x, 4, 3, 1.4);
  for (let x = sx + 3; x < sx + sw; x += 6) ctx.fillRect(x, 18.6, 3, 1.4);
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(b.sign ?? 'SKATING RINK', w / 2 + 0.5, 15.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(b.sign ?? 'SKATING RINK', w / 2, 15);
  // snow on the sign
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.ellipse(w / 2, 2.6, sw / 2 + 1.4, 1.4, 0, Math.PI, 0);
  ctx.fill();
}

const SKATERS: [string, string, string][] = [
  ['#e03131', '#ffd43b', '#f1f3f5'],
  ['#1971c2', '#f783ac', '#fff3bf'],
  ['#2f9e44', '#ffffff', '#e64980'],
  ['#7048e8', '#ff922b', '#ffffff'],
];

/** One skater mid-glide, facing right, blades at the bottom of the texture. */
function drawSkater(ctx: Ctx, coat: string, scarf: string, hat: string, frame: number): void {
  ctx.lineCap = 'round';
  const back = frame === 0 ? [13, 17.5] : [11, 20.5];
  // blades and boots
  ctx.strokeStyle = '#ced4da';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(5, 23.6);
  ctx.lineTo(10, 23.6);
  ctx.moveTo(back[0] - 0.5, back[1] + 2.4);
  ctx.lineTo(back[0] + 4, back[1] + 1.4);
  ctx.stroke();
  // legs
  ctx.strokeStyle = '#343a40';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.lineTo(7.5, 22.4);
  ctx.moveTo(8.6, 14);
  ctx.lineTo(back[0] + 1, back[1] + 1);
  ctx.stroke();
  ctx.strokeStyle = '#f8f9fa';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(6.6, 22.6);
  ctx.lineTo(8.8, 22.6);
  ctx.moveTo(back[0] + 0.4, back[1] + 1.4);
  ctx.lineTo(back[0] + 2.6, back[1] + 0.8);
  ctx.stroke();
  // arms
  ctx.strokeStyle = coat;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(8, 9);
  ctx.lineTo(frame === 0 ? 2.5 : 3.5, frame === 0 ? 11.5 : 12.5);
  ctx.moveTo(9, 9);
  ctx.lineTo(frame === 0 ? 14 : 13.5, frame === 0 ? 10 : 11.5);
  ctx.stroke();
  // coat
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(8.6, 11.2, 2.6, 4, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // scarf
  ctx.strokeStyle = scarf;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(7.6, 7.8);
  ctx.lineTo(10.4, 7.6);
  ctx.moveTo(8, 8);
  ctx.lineTo(frame === 0 ? 4.6 : 5.2, frame === 0 ? 8.6 : 9.6);
  ctx.stroke();
  // head and hat
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(9.6, 5.6, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.arc(9.6, 4.9, 2, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(9.4, 2.6, 0.9, 0, Math.PI * 2);
  ctx.fill();
}

/** A few townsfolk gliding back and forth across the back of the rink. */
export function addSkaters(scene: Phaser.Scene, b: BuildingDef, groundY: number): void {
  SKATERS.forEach(([coat, scarf, hat], i) => {
    for (let f = 0; f < 2; f++) {
      const key = `skater${i}_${f}`;
      if (!scene.textures.exists(key)) makeTex(scene, key, 18, 25, ({ ctx }) => drawSkater(ctx, coat, scarf, hat, f), SCENERY_RES);
    }
  });
  const rnd = seeded(b.seed + 7);
  const lanes = [groundY - 11, groundY - 7, groundY - 3, groundY - 9];
  const x1 = b.x + 16;
  const x2 = b.x + b.w - 16;
  lanes.forEach((y, i) => {
    const s = scene.add.image(x1 + rnd() * (x2 - x1), y, `skater${i}_0`).setOrigin(0.5, 1).setScale(0.8 / SCENERY_RES).setDepth(2.2 + i * 0.01);
    s.setTint(0xd0d8ff);
    let dir = rnd() < 0.5 ? 1 : -1;
    const speed = 22 + rnd() * 16;
    const glide = () => {
      const to = dir > 0 ? x2 : x1;
      s.setFlipX(dir < 0);
      scene.tweens.add({
        targets: s,
        x: to,
        duration: (Math.abs(to - s.x) / speed) * 1000,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          dir = -dir;
          glide();
        },
      });
    };
    glide();
    scene.time.addEvent({ delay: 520 + i * 60, loop: true, callback: () => s.setTexture(`skater${i}_${s.texture.key.endsWith('0') ? 1 : 0}`) });
    scene.tweens.add({ targets: s, angle: { from: -4, to: 4 }, duration: 520 + i * 60, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  });
}

/** Bakes a Town Square building facade texture into `b.key`. */
export function generateBuilding(scene: Phaser.Scene, b: BuildingDef): void {
  const rnd = seeded(b.seed);
  makeTex(scene, b.key, b.w, b.h, ({ ctx }) => {
    if (b.kind === 'bandstand') bandstand(ctx, b, rnd);
    else if (b.kind === 'playground') playground(ctx, b);
    else if (b.kind === 'hall') hall(ctx, b, rnd);
    else if (b.kind === 'rink') rink(ctx, b, rnd);
    else facade(ctx, b, rnd);
  }, SCENERY_RES);
}
