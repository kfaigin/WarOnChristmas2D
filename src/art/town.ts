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

/** Headroom above a store's roof platform for its gable, dormers or parapet (purely decorative). */
export const ROOF_UP = 40;

type Wall = { kind: 'board' | 'brick' | 'plaster'; base: string; dark: string; trim: string; shutter: string; sign: string };

const WALLS: Record<NonNullable<BuildingDef['style']>, Wall[]> = {
  gable: [
    { kind: 'board', base: '#6e4a33', dark: '#4a3122', trim: '#e9dcc4', shutter: '#b02a2a', sign: '#3b2416' },
    { kind: 'board', base: '#8a2f2a', dark: '#5e1f1b', trim: '#f1e6d0', shutter: '#2f5a3a', sign: '#1f3d2c' },
  ],
  side: [
    { kind: 'board', base: '#d8c7a3', dark: '#a8946e', trim: '#ffffff', shutter: '#2b5a43', sign: '#1d2b4f' },
    { kind: 'board', base: '#3e5c76', dark: '#2a4054', trim: '#f1ece2', shutter: '#9d2b2b', sign: '#5c1a22' },
  ],
  dutch: [{ kind: 'brick', base: '#9a4632', dark: '#6b2c1f', trim: '#e8dcc6', shutter: '#245c3f', sign: '#1f3d2c' }],
  mansard: [{ kind: 'plaster', base: '#e8dcc2', dark: '#b9a888', trim: '#5a3e2b', shutter: '#8f2525', sign: '#5c1a22' }],
};

function wallFill(ctx: Ctx, wl: Wall, x: number, y: number, w: number, h: number, rnd: () => number): void {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, wl.base);
  g.addColorStop(1, wl.dark);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (wl.kind === 'board') {
    for (let yy = y + 2.6; yy < y + h; yy += 2.6) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, yy, w, 0.45);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(x, yy + 0.45, w, 0.5);
    }
  } else if (wl.kind === 'brick') {
    for (let yy = y, r = 0; yy < y + h; yy += 2.4, r++) {
      ctx.fillStyle = 'rgba(232,220,198,0.28)';
      ctx.fillRect(x, yy, w, 0.35);
      for (let xx = x + (r % 2) * 2.6; xx < x + w; xx += 5.2) {
        ctx.fillRect(xx, yy, 0.35, 2.4);
        if (rnd() < 0.18) {
          ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,200,170,0.08)';
          ctx.fillRect(xx + 0.4, yy + 0.4, 4.8, 2);
          ctx.fillStyle = 'rgba(232,220,198,0.28)';
        }
      }
    }
  } else {
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(120,100,70,0.06)';
      ctx.beginPath();
      ctx.arc(x + rnd() * w, y + rnd() * h, 1 + rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Multi-pane window with a warm glow, optional arch, shutters, a snowy sill and a window box. */
function villageWindow(ctx: Ctx, wl: Wall, x: number, y: number, w: number, h: number, rnd: () => number, o: { arch?: boolean; shutters?: boolean; box?: boolean; wreath?: boolean }): void {
  const path = () => {
    ctx.beginPath();
    if (o.arch) {
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + w / 2);
      ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
      ctx.lineTo(x + w, y + h);
    } else ctx.rect(x, y, w, h);
    ctx.closePath();
  };
  if (o.shutters) {
    for (const sx of [x - w * 0.48 - 1, x + w + 1]) {
      ctx.fillStyle = wl.shutter;
      ctx.fillRect(sx, y, w * 0.48, h);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (let yy = y + 1.2; yy < y + h - 0.5; yy += 1.4) ctx.fillRect(sx + 0.5, yy, w * 0.48 - 1, 0.35);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 0.35;
      ctx.strokeRect(sx, y, w * 0.48, h);
    }
  }
  ctx.fillStyle = wl.trim;
  ctx.fillRect(x - 1, y - (o.arch ? 0 : 1), w + 2, h + 1.5);
  if (o.arch) {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + w / 2, w / 2 + 1, Math.PI, 0);
    ctx.fill();
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rnd() < 0.85 ? '#ffe9a8' : '#7c8aa5');
  g.addColorStop(1, '#f08c00');
  ctx.fillStyle = g;
  path();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.25)';
  ctx.fillRect(x + w * 0.15, y + h * 0.15, w * 0.18, h * 0.6);
  ctx.strokeStyle = wl.trim;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + (o.arch ? 0 : 0));
  ctx.lineTo(x + w / 2, y + h);
  for (let k = 1; k < 3; k++) {
    ctx.moveTo(x, y + (h * k) / 3);
    ctx.lineTo(x + w, y + (h * k) / 3);
  }
  ctx.stroke();
  // sill with snow
  ctx.fillStyle = wl.trim;
  ctx.fillRect(x - 1.8, y + h, w + 3.6, 1.2);
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(x - 1.8, y + h - 0.5, w + 3.6, 0.7);
  if (o.box) {
    ctx.fillStyle = '#5a3825';
    ctx.fillRect(x - 0.5, y + h + 1.2, w + 1, 2.6);
    for (let i = 0; i < w + 1; i += 1.1) {
      ctx.fillStyle = i % 2.2 < 1.1 ? '#2b8a3e' : '#1b5e2b';
      ctx.beginPath();
      ctx.arc(x + i, y + h + 0.9, 1.2, 0, Math.PI * 2);
      ctx.fill();
      if (rnd() < 0.3) {
        ctx.fillStyle = '#e03131';
        ctx.beginPath();
        ctx.arc(x + i, y + h + 0.3 + rnd(), 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (o.wreath) miniWreath(ctx, x + w / 2, y + h * 0.42, Math.min(w, h) * 0.28);
}

function miniWreath(ctx: Ctx, cx: number, cy: number, r: number): void {
  ctx.strokeStyle = '#1b5e20';
  ctx.lineWidth = r * 0.7;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e03131';
  for (let a = 0; a < 6; a++) {
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a * 1.05) * r, cy + Math.sin(a * 1.05) * r, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c92a2a';
  ctx.beginPath();
  ctx.moveTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.6, cy + r * 0.6);
  ctx.lineTo(cx - r * 0.6, cy + r * 1.4);
  ctx.closePath();
  ctx.moveTo(cx, cy + r);
  ctx.lineTo(cx + r * 0.6, cy + r * 0.6);
  ctx.lineTo(cx + r * 0.6, cy + r * 1.4);
  ctx.closePath();
  ctx.fill();
}

/** Bulbs along a straight line (eaves and rakes). */
function lightLine(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, rnd: () => number): void {
  const len = Math.hypot(x2 - x1, y2 - y1);
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  for (let d = 1.5; d < len; d += 3) {
    const x = x1 + ((x2 - x1) * d) / len;
    const y = y1 + ((y2 - y1) * d) / len + 0.7;
    const warm = rnd() < 0.7;
    const c = warm ? '#ffd8a8' : LIGHT_COLS[Math.floor(rnd() * LIGHT_COLS.length)];
    ctx.fillStyle = c + '55';
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = warm ? '#fff3bf' : c;
    ctx.beginPath();
    ctx.arc(x, y, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function snowLine(ctx: Ctx, pts: [number, number][], thick: number): void {
  ctx.strokeStyle = '#f8f9fa';
  ctx.lineWidth = thick;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** Decorative roof above the roof platform (y <= 0). */
function villageRoof(ctx: Ctx, b: BuildingDef, wl: Wall, rnd: () => number): void {
  const { w } = b;
  const style = b.style ?? 'gable';
  if (style === 'gable') {
    const P = 30 + rnd() * 6;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(w / 2, -P + 2);
    ctx.lineTo(w - 4, 0);
    ctx.closePath();
    ctx.clip();
    wallFill(ctx, { ...wl, kind: 'board' }, 0, -P, w, P, rnd);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = 6; x < w - 4; x += 3.2) ctx.fillRect(x, -P, 0.4, P);
    ctx.restore();
    // rake boards, snow and lights
    ctx.strokeStyle = wl.trim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-1, 2);
    ctx.lineTo(w / 2, -P);
    ctx.lineTo(w + 1, 2);
    ctx.stroke();
    snowLine(ctx, [[-1, 0.6], [w / 2, -P - 1.4], [w + 1, 0.6]], 1.8);
    lightLine(ctx, 0, 2.4, w / 2, -P + 1.4, rnd);
    lightLine(ctx, w / 2, -P + 1.4, w, 2.4, rnd);
    villageWindow(ctx, wl, w / 2 - 5, -P * 0.62, 10, 11, rnd, { arch: true, wreath: true });
  } else if (style === 'side') {
    const R = 18;
    ctx.fillStyle = '#3b3a45';
    ctx.beginPath();
    ctx.moveTo(-1, 1);
    ctx.lineTo(9, -R);
    ctx.lineTo(w - 9, -R);
    ctx.lineTo(w + 1, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = -R + 2.5; y < 0; y += 2.5) ctx.fillRect(0, y, w, 0.4);
    // chimney
    const cx = rnd() < 0.5 ? w * 0.2 : w * 0.75;
    ctx.fillStyle = '#8a3b2a';
    ctx.fillRect(cx, -R - 14, 8, 14);
    ctx.fillStyle = 'rgba(232,220,198,0.3)';
    for (let y = -R - 12; y < -R; y += 2.4) ctx.fillRect(cx, y, 8, 0.35);
    snowLine(ctx, [[cx - 0.6, -R - 14.5], [cx + 8.6, -R - 14.5]], 1.6);
    // snow blanket
    ctx.fillStyle = '#eef3fb';
    ctx.beginPath();
    ctx.moveTo(8.4, -R);
    ctx.lineTo(w - 8.4, -R);
    for (let x = w - 6; x >= 6; x -= 2) ctx.lineTo(x, -R + 6 + Math.sin(x * 0.4) * 1.4 + (x < 12 || x > w - 12 ? 4 : 0));
    ctx.closePath();
    ctx.fill();
    // dormers
    const n = w > 175 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const dx = (w * (i + 0.5)) / n;
      ctx.fillStyle = wl.base;
      ctx.fillRect(dx - 7, -R - 2, 14, R - 1);
      ctx.fillStyle = '#3b3a45';
      ctx.beginPath();
      ctx.moveTo(dx - 9, -R - 1);
      ctx.lineTo(dx, -R - 10);
      ctx.lineTo(dx + 9, -R - 1);
      ctx.closePath();
      ctx.fill();
      snowLine(ctx, [[dx - 9, -R - 1.5], [dx, -R - 10.6], [dx + 9, -R - 1.5]], 1.5);
      villageWindow(ctx, wl, dx - 3.5, -R + 1, 7, 9, rnd, {});
    }
    lightLine(ctx, 0, 2, w, 2, rnd);
  } else if (style === 'dutch') {
    const steps: [number, number][] = [[0, 0], [0, -6], [w * 0.16, -6], [w * 0.16, -14], [w * 0.3, -14], [w * 0.3, -24]];
    const outline: [number, number][] = [...steps, [w * 0.42, -24], [w / 2, -34], [w * 0.58, -24], ...steps.slice().reverse().map(([x, y]) => [w - x, y] as [number, number])];
    ctx.save();
    ctx.beginPath();
    outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    wallFill(ctx, wl, 0, -36, w, 37, rnd);
    ctx.restore();
    ctx.strokeStyle = wl.trim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    for (let i = 0; i < outline.length - 1; i++) {
      const [x1, y1] = outline[i];
      const [x2, y2] = outline[i + 1];
      if (y1 === y2) {
        snowLine(ctx, [[x1, y1 - 0.8], [x2, y2 - 0.8]], 1.6);
        lightLine(ctx, x1, y1 + 1.2, x2, y2 + 1.2, rnd);
      }
    }
    snowLine(ctx, [[w * 0.42, -24.8], [w / 2, -34.8], [w * 0.58, -24.8]], 1.6);
    ctx.fillStyle = wl.trim;
    ctx.beginPath();
    ctx.arc(w / 2, -17, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe8a3';
    ctx.beginPath();
    ctx.arc(w / 2, -17, 4.8, 0, Math.PI * 2);
    ctx.fill();
    miniWreath(ctx, w / 2, -17, 3.3);
  } else {
    // mansard: curved slate slope, arched dormers, iron cresting
    const R = 20;
    ctx.fillStyle = '#2f3a4a';
    ctx.beginPath();
    ctx.moveTo(-2, 1);
    ctx.quadraticCurveTo(2, -R * 0.7, 10, -R);
    ctx.lineTo(w - 10, -R);
    ctx.quadraticCurveTo(w - 2, -R * 0.7, w + 2, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = -R + 1.5, r = 0; y < 0; y += 2, r++) {
      for (let x = (r % 2) * 1.5; x < w; x += 3) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI);
        ctx.fill();
      }
    }
    snowLine(ctx, [[10, -R - 0.6], [w - 10, -R - 0.6]], 2);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(10, -R - 4);
    ctx.lineTo(w - 10, -R - 4);
    for (let x = 12; x < w - 10; x += 4) {
      ctx.moveTo(x, -R - 1);
      ctx.lineTo(x, -R - 5.4);
    }
    ctx.stroke();
    const n = Math.round(w / 55);
    for (let i = 0; i < n; i++) {
      const dx = (w * (i + 0.5)) / n;
      ctx.fillStyle = wl.trim;
      ctx.fillRect(dx - 6, -R + 3, 12, R - 4);
      villageWindow(ctx, wl, dx - 4, -R + 4, 8, 12, rnd, { arch: true });
      snowLine(ctx, [[dx - 6.5, -R + 2.6], [dx + 6.5, -R + 2.6]], 1.4);
    }
    lightLine(ctx, 0, 2, w, 2, rnd);
  }
}

/** Ornate carved sign board with the store's name in a flowing script. */
function scriptSign(ctx: Ctx, wl: Wall, text: string, cx: number, cy: number, maxW: number): void {
  let size = 9;
  ctx.font = `${size}px Lobster, "Brush Script MT", cursive`;
  while (ctx.measureText(text).width > maxW - 10 && size > 5) {
    size -= 0.25;
    ctx.font = `${size}px Lobster, "Brush Script MT", cursive`;
  }
  const tw = ctx.measureText(text).width + 12;
  const bh = size * 1.45;
  const x0 = cx - tw / 2;
  const y0 = cy - bh / 2;
  const board = () => {
    ctx.beginPath();
    ctx.moveTo(x0 + 3, y0);
    ctx.lineTo(x0 + tw - 3, y0);
    ctx.quadraticCurveTo(x0 + tw, y0, x0 + tw + 1.5, cy);
    ctx.quadraticCurveTo(x0 + tw, y0 + bh, x0 + tw - 3, y0 + bh);
    ctx.lineTo(x0 + 3, y0 + bh);
    ctx.quadraticCurveTo(x0, y0 + bh, x0 - 1.5, cy);
    ctx.quadraticCurveTo(x0, y0, x0 + 3, y0);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.save();
  ctx.translate(0.6, 0.8);
  board();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = wl.sign;
  board();
  ctx.fill();
  ctx.strokeStyle = '#d4a944';
  ctx.lineWidth = 0.7;
  board();
  ctx.stroke();
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(x0 + 2, y0 - 0.6, tw - 4, 0.9);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,214,102,0.35)';
  ctx.fillText(text, cx + 0.3, cy + 0.5);
  ctx.fillStyle = '#ffd666';
  ctx.fillText(text, cx, cy);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillText(text, cx - 0.2, cy - 0.25);
  ctx.fillStyle = '#ffd666';
  ctx.fillText(text, cx, cy);
}

function lantern(ctx: Ctx, x: number, y: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
  g.addColorStop(0, 'rgba(255,214,140,0.55)');
  g.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 7, y - 7, 14, 14);
  ctx.fillStyle = '#1b1b1b';
  ctx.fillRect(x - 1.6, y - 3.2, 3.2, 0.8);
  ctx.fillRect(x - 1.3, y + 2, 2.6, 0.8);
  ctx.fillStyle = '#ffe8a3';
  ctx.fillRect(x - 1.1, y - 2.4, 2.2, 4.4);
}

/** Display goods in the shop window, themed by sign. */
function windowGoods(ctx: Ctx, x: number, y: number, w: number, h: number, rnd: () => number): void {
  const base = y + h;
  // little tree
  const tx = x + w * 0.82;
  ctx.fillStyle = '#1b5e20';
  ctx.beginPath();
  ctx.moveTo(tx, base - h * 0.85);
  ctx.lineTo(tx - 4, base - 1);
  ctx.lineTo(tx + 4, base - 1);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = LIGHT_COLS[i % LIGHT_COLS.length];
    ctx.fillRect(tx - 2.5 + rnd() * 5 * (0.4 + i / 10), base - 3 - i * 2.4, 0.7, 0.7);
  }
  // stacked presents
  let px = x + 2;
  while (px < x + w * 0.68) {
    const pw = 3 + rnd() * 4;
    const ph = 2.5 + rnd() * 4;
    ctx.fillStyle = ['#c92a2a', '#2b8a3e', '#1971c2', '#f08c00', '#ae3ec9'][Math.floor(rnd() * 5)];
    ctx.fillRect(px, base - ph - 1, pw, ph);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(px + pw / 2 - 0.3, base - ph - 1, 0.6, ph);
    ctx.fillRect(px, base - ph / 2 - 1.3, pw, 0.6);
    px += pw + 1 + rnd() * 2;
  }
}

/** Hallmark-village storefront: varied siding, roofline, shuttered windows, a balcony, a script sign and a lit door. */
function village(ctx: Ctx, b: BuildingDef, rnd: () => number): void {
  const { w, h } = b;
  const wl = WALLS[b.style ?? 'gable'][b.seed % WALLS[b.style ?? 'gable'].length];
  villageRoof(ctx, b, wl, rnd);
  wallFill(ctx, wl, 3, 0, w - 6, h, rnd);
  // corner boards / pilasters
  ctx.fillStyle = wl.trim;
  ctx.fillRect(3, 0, 2.2, h);
  ctx.fillRect(w - 5.2, 0, 2.2, h);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(3, 8, w - 6, 1.2);
  // upper windows, kept clear of the sign
  const ledgeY = b.ledge !== undefined ? h - b.ledge : -99;
  const top = 12;
  const bottom = h - 62;
  const rows = Math.max(1, Math.floor((bottom - top) / 32));
  const n = Math.max(2, Math.floor((w - 20) / 34));
  const arch = wl.kind === 'brick' || b.style === 'mansard';
  for (let r = 0; r < rows; r++) {
    const wy = top + ((bottom - top) * (r + 0.5)) / rows - 9;
    for (let i = 0; i < n; i++) {
      const wx = 10 + ((w - 20) * (i + 0.5)) / n - 5.5;
      villageWindow(ctx, wl, wx, wy, 11, 18, rnd, { arch, shutters: wl.kind !== 'brick', box: wy + 22 < ledgeY - 9 || wy > ledgeY, wreath: rnd() < 0.3 });
    }
  }
  // balcony railing behind the ledge platform
  if (b.ledge !== undefined) {
    const x1 = w * 0.45;
    const x2 = w - 4;
    ctx.fillStyle = '#f1ece2';
    ctx.fillRect(x1, ledgeY - 9, x2 - x1, 1.2);
    for (let x = x1; x <= x2; x += 2.6) ctx.fillRect(x, ledgeY - 9, 0.8, 9);
    snowLine(ctx, [[x1, ledgeY - 9.4], [x2, ledgeY - 9.4]], 1.2);
  }
  // ground floor: display window, door, sconces
  const sx = w * 0.06;
  const sw = w * 0.5;
  ctx.fillStyle = wl.trim;
  ctx.fillRect(sx, h - 32, sw + 4, 32);
  ctx.fillStyle = '#3b2a20';
  ctx.fillRect(sx, h - 4, sw + 4, 4);
  const g = ctx.createLinearGradient(0, h - 29, 0, h - 6);
  g.addColorStop(0, '#fff1c1');
  g.addColorStop(1, '#f59f00');
  ctx.fillStyle = g;
  ctx.fillRect(sx + 2, h - 29, sw, 23);
  windowGoods(ctx, sx + 2, h - 29, sw, 23, rnd);
  ctx.fillStyle = wl.trim;
  for (let k = 1; k < 4; k++) ctx.fillRect(sx + 2 + (sw * k) / 4 - 0.4, h - 29, 0.8, 23);
  ctx.fillRect(sx + 2, h - 22, sw, 0.6);
  const dx = w * 0.66;
  ctx.fillStyle = wl.trim;
  ctx.fillRect(dx - 1.5, h - 30, 15, 30);
  ctx.fillStyle = '#ffe8a3';
  ctx.fillRect(dx, h - 29, 12, 3);
  ctx.fillStyle = ['#7a1f1f', '#1f4d3a', '#2b2f4a'][b.seed % 3];
  ctx.fillRect(dx, h - 25.5, 12, 25.5);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(dx + 1.5, h - 23, 3.8, 9);
  ctx.fillRect(dx + 6.7, h - 23, 3.8, 9);
  ctx.fillRect(dx + 1.5, h - 11, 3.8, 9);
  ctx.fillRect(dx + 6.7, h - 11, 3.8, 9);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(dx + 10, h - 13, 1.1, 1.1);
  miniWreath(ctx, dx + 6, h - 19, 2.8);
  lantern(ctx, dx - 4, h - 20);
  lantern(ctx, dx + 16, h - 20);
  if (b.sign) scriptSign(ctx, wl, b.sign, w * 0.4, h - 55, w * 0.78);
  // eave lights under the roof platform
  lightLine(ctx, 4, 9.5, w - 4, 9.5, rnd);
}

/** Bakes a Town Square building facade texture into `b.key`. */
export function generateBuilding(scene: Phaser.Scene, b: BuildingDef): void {
  const rnd = seeded(b.seed);
  if (b.style) {
    makeTex(scene, b.key, b.w, b.h + ROOF_UP, ({ ctx }) => {
      ctx.translate(0, ROOF_UP);
      village(ctx, b, rnd);
    }, SCENERY_RES);
    return;
  }
  makeTex(scene, b.key, b.w, b.h, ({ ctx }) => {
    if (b.kind === 'bandstand') bandstand(ctx, b, rnd);
    else if (b.kind === 'playground') playground(ctx, b);
    else if (b.kind === 'hall') hall(ctx, b, rnd);
    else if (b.kind === 'rink') rink(ctx, b, rnd);
    else facade(ctx, b, rnd);
  }, SCENERY_RES);
}
