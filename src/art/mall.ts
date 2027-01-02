import Phaser from 'phaser';
import { ART, SCENERY_RES } from '../config';
import { makeTex, seeded } from './draw';
import type { LevelDef, StoreDef } from '../levels/suburbs';

type Ctx = CanvasRenderingContext2D;

function vgrad(ctx: Ctx, y0: number, y1: number, stops: string[]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

const KIND_COLORS: Record<StoreDef['kind'], [string, string, string]> = {
  clothing: ['#f8f0e3', '#c2255c', '#ffffff'],
  toys: ['#fff3bf', '#1971c2', '#ffd43b'],
  music: ['#212529', '#e64980', '#fcc419'],
  jewelry: ['#f8f9fa', '#5f3dc4', '#e5dbff'],
  swim: ['#e3fafc', '#0c8599', '#ffe066'],
  house: ['#f4efe6', '#2b8a3e', '#ffffff'],
  books: ['#e9dcc9', '#5c3d2e', '#f1e3c8'],
  food: ['#fff4e6', '#d9480f', '#ffffff'],
  backroom: ['#868e96', '#495057', '#dee2e6'],
  closed: ['#ced4da', '#495057', '#ffd43b'],
  santa: ['#fff', '#c92a2a', '#fff'],
  court: ['#fff', '#000', '#fff'],
};

function fitText(ctx: Ctx, text: string, x: number, y: number, maxW: number, size: number, font: string): void {
  let s = size;
  ctx.font = `${s}px ${font}`;
  while (ctx.measureText(text).width > maxW && s > 3) {
    s -= 0.25;
    ctx.font = `${s}px ${font}`;
  }
  ctx.fillText(text, x, y);
}

/** Window goods by store type, drawn inside the box (x, y, w, h). */
function goods(ctx: Ctx, kind: StoreDef['kind'], x: number, y: number, w: number, h: number, rnd: () => number): void {
  const palette = ['#e03131', '#1c7ed6', '#f59f00', '#37b24d', '#ae3ec9', '#f783ac', '#20c997'];
  const col = () => palette[Math.floor(rnd() * palette.length)];
  const floor = y + h;
  if (kind === 'clothing' || kind === 'swim') {
    ctx.fillStyle = '#868e96';
    ctx.fillRect(x + 2, y + 6, w - 4, 0.6);
    for (let i = 0; i < Math.floor((w - 6) / 6); i++) {
      const cx = x + 5 + i * 6;
      ctx.fillStyle = col();
      if (kind === 'swim') {
        ctx.fillRect(cx - 2, y + 8, 4, 2);
        ctx.fillRect(cx - 1.5, y + 11, 3, 2.5);
      } else {
        ctx.fillRect(cx - 2.2, y + 7, 4.4, 9);
        ctx.fillRect(cx - 3.2, y + 7, 1, 4);
        ctx.fillRect(cx + 2.2, y + 7, 1, 4);
      }
    }
    // mannequin
    const mx = x + w - 6;
    ctx.fillStyle = '#f1e3d3';
    ctx.beginPath();
    ctx.arc(mx, floor - 21, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col();
    ctx.fillRect(mx - 2.5, floor - 19, 5, 9);
    ctx.fillStyle = '#495057';
    ctx.fillRect(mx - 0.4, floor - 10, 0.8, 10);
  } else if (kind === 'toys') {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = col();
      const bx = x + 3 + rnd() * (w - 10);
      const s = 3 + rnd() * 3;
      ctx.fillRect(bx, floor - s - 1, s, s);
    }
    ctx.fillStyle = '#a0522d';
    ctx.beginPath();
    ctx.arc(x + w / 2, floor - 6, 3.5, 0, Math.PI * 2);
    ctx.arc(x + w / 2, floor - 11, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'music') {
    for (let i = 0; i < Math.floor(w / 9); i++) {
      const cx = x + 5 + i * 9;
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(cx, y + 10, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col();
      ctx.beginPath();
      ctx.arc(cx, y + 10, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#343a40';
    ctx.fillRect(x + 3, floor - 8, w - 6, 8);
  } else if (kind === 'jewelry') {
    ctx.fillStyle = '#343a40';
    ctx.fillRect(x + 2, floor - 7, w - 4, 7);
    ctx.fillStyle = 'rgba(200,230,255,0.5)';
    ctx.fillRect(x + 2, floor - 11, w - 4, 4);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = ['#ffffff', '#ffe066', '#a5d8ff'][i % 3];
      const sx = x + 3 + rnd() * (w - 6);
      const sy = y + 3 + rnd() * (h - 16);
      ctx.fillRect(sx - 0.2, sy - 1.2, 0.4, 2.4);
      ctx.fillRect(sx - 1.2, sy - 0.2, 2.4, 0.4);
    }
  } else if (kind === 'house') {
    for (let i = 0; i < Math.floor(w / 8); i++) {
      const cx = x + 4 + i * 8;
      ctx.fillStyle = col();
      ctx.beginPath();
      ctx.ellipse(cx, floor - 3, 2.6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(cx - 1.5, y + 4, 3, 2);
      ctx.fillStyle = '#868e96';
      ctx.fillRect(cx - 0.2, y + 6, 0.4, 5);
    }
  } else if (kind === 'books') {
    for (const sy of [y + 4, y + 11, floor - 7]) {
      ctx.fillStyle = '#5c3d2e';
      ctx.fillRect(x + 1, sy + 6, w - 2, 0.8);
      for (let bx = x + 2; bx < x + w - 2; bx += 1.6 + rnd()) {
        ctx.fillStyle = col();
        const bh = 4 + rnd() * 2;
        ctx.fillRect(bx, sy + 6 - bh, 1.3, bh);
      }
    }
  } else if (kind === 'food') {
    ctx.fillStyle = '#ffe8cc';
    ctx.fillRect(x, floor - 10, w, 10);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = col();
      ctx.beginPath();
      ctx.arc(x + 5 + i * ((w - 10) / 3), floor - 12, 2, Math.PI, 0);
      ctx.fill();
    }
  }
}

function storefront(ctx: Ctx, s: StoreDef): void {
  const rnd = seeded(s.seed);
  const { w, h } = s;
  const [wallC, signC, textC] = KIND_COLORS[s.kind];
  // pilasters either side
  ctx.fillStyle = vgrad(ctx, 0, h, ['#e9e4da', '#d6cfc2']);
  ctx.fillRect(0, 0, w, h);
  // sign band
  const signH = 13;
  ctx.fillStyle = signC;
  ctx.fillRect(3, 6, w - 6, signH);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(3, 6, w - 6, 1.5);
  ctx.fillStyle = textC;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitText(ctx, s.name, w / 2, 6 + signH / 2 + 0.5, w - 12, 8, '"Fredoka", "Arial Rounded MT Bold", sans-serif');
  // shop interior
  const top = 22;
  ctx.fillStyle = wallC;
  ctx.fillRect(4, top, w - 8, h - top);
  if (s.kind === 'closed') {
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(4, top, w - 8, h - top);
    for (let x = -h; x < w; x += 10) {
      ctx.fillStyle = 'rgba(255,212,59,0.9)';
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 5, h);
      ctx.lineTo(x + 5 + (h - top), top);
      ctx.lineTo(x + (h - top), top);
      ctx.fill();
    }
    ctx.fillStyle = '#212529';
    ctx.fillRect(w / 2 - 30, top + 12, 60, 14);
    ctx.fillStyle = '#ffd43b';
    fitText(ctx, 'CLOSED FOR RENOVATION', w / 2, top + 19.5, 56, 5, 'sans-serif');
    return;
  }
  const dx = s.door;
  goods(ctx, s.kind, 6, top + 2, Math.max(4, dx - 14), h - top - 2, rnd);
  goods(ctx, s.kind, dx + 10, top + 2, Math.max(4, w - dx - 16), h - top - 2, rnd);
  // door opening
  ctx.fillStyle = vgrad(ctx, top, h, ['#343a40', '#1f2326']);
  ctx.fillRect(dx - 8, top + 4, 16, h - top - 4);
  ctx.fillStyle = 'rgba(255,240,200,0.12)';
  ctx.fillRect(dx - 8, top + 4, 16, 3);
  // glass glare
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let x = 10; x < w - 8; x += 22) {
    if (Math.abs(x - dx) < 12) continue;
    ctx.beginPath();
    ctx.moveTo(x, top + 2);
    ctx.lineTo(x + 4, top + 2);
    ctx.lineTo(x - 4, h);
    ctx.lineTo(x - 8, h);
    ctx.fill();
  }
  // window frame
  ctx.strokeStyle = '#adb5bd';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(4.4, top + 0.4, w - 8.8, h - top - 0.4);
  // lights garland along the sign
  for (let x = 6; x < w - 4; x += 4) {
    ctx.fillStyle = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7'][Math.floor(x / 4) % 4];
    ctx.beginPath();
    ctx.arc(x, 20.5, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function foodCourt(ctx: Ctx, s: StoreDef): void {
  const { w, h } = s;
  ctx.fillStyle = vgrad(ctx, 0, h, ['#f1ebe0', '#e2d9c8']);
  ctx.fillRect(0, 0, w, h);
  // tall arched windows (cut out so the sky shows through)
  for (let x = 40; x < w - 40; x += 90) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.moveTo(x, h - 80);
    ctx.lineTo(x, 50);
    ctx.arc(x + 25, 50, 25, Math.PI, 0);
    ctx.lineTo(x + 50, h - 80);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ced4da';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + 25, 25);
    ctx.lineTo(x + 25, h - 80);
    ctx.moveTo(x, 90);
    ctx.lineTo(x + 50, 90);
    ctx.moveTo(x, 130);
    ctx.lineTo(x + 50, 130);
    ctx.stroke();
  }
  ctx.fillStyle = '#c92a2a';
  ctx.fillRect(w / 2 - 60, 8, 120, 14);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitText(ctx, 'FOOD COURT', w / 2, 15.5, 110, 10, '"Fredoka", sans-serif');
}

/** Santa's arena: the North Pole at night, with the aurora, the striped pole and Santa's workshop. */
function santaDisplay(ctx: Ctx, s: StoreDef): void {
  const { w, h } = s;
  const rnd = seeded(s.seed);
  ctx.fillStyle = vgrad(ctx, 0, h, ['#0b1633', '#15305a', '#1f4a73', '#2d6a8a']);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`;
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * (h - 90), 0.4 + rnd() * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // aurora
  ctx.lineCap = 'round';
  for (const [y, c, lw] of [[34, 'rgba(99,230,190,0.22)', 16], [48, 'rgba(56,217,169,0.18)', 10], [26, 'rgba(177,151,252,0.14)', 8]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-10, y + 10);
    for (let x = 0; x <= w + 40; x += 40) ctx.quadraticCurveTo(x + 20, y - 14 + (x % 80 ? 8 : 0), x + 40, y + 6);
    ctx.stroke();
  }
  // far snowy mountains
  ctx.fillStyle = '#9fb7cf';
  ctx.beginPath();
  ctx.moveTo(0, h - 60);
  for (const [x, y] of [[40, h - 104], [90, h - 76], [150, h - 120], [220, h - 82], [300, h - 128], [370, h - 88], [430, h - 112], [w, h - 80]]) ctx.lineTo(x, y);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  ctx.fillStyle = '#e7f0f8';
  for (const [x, y] of [[40, h - 104], [150, h - 120], [300, h - 128], [430, h - 112]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12, y + 12);
    ctx.lineTo(x - 12, y + 12);
    ctx.fill();
  }
  // pines
  const pine = (x: number, base: number, ht: number) => {
    ctx.fillStyle = '#5c3d2e';
    ctx.fillRect(x - 1.5, base - 6, 3, 6);
    for (let k = 0; k < 3; k++) {
      const y0 = base - 5 - k * ht * 0.28;
      const hw = ht * (0.36 - k * 0.08);
      ctx.fillStyle = '#1f6b3a';
      ctx.beginPath();
      ctx.moveTo(x, y0 - ht * 0.42);
      ctx.lineTo(x + hw, y0);
      ctx.lineTo(x - hw, y0);
      ctx.fill();
      ctx.fillStyle = '#f1f3f5';
      ctx.fillRect(x - hw * 0.7, y0 - 1.5, hw * 1.4, 1.5);
    }
  };
  for (const [x, ht] of [[20, 44], [110, 36], [135, 50], [400, 40], [470, 54], [488, 34]]) pine(x, h - 12, ht);
  // Santa's workshop
  const wx = 170;
  const ww = 210;
  const base = h - 12;
  const top = base - 86;
  ctx.fillStyle = '#8b3a2b';
  ctx.fillRect(wx, top, ww, 86);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 0.6;
  for (let y = top + 6; y < base; y += 6) {
    ctx.beginPath();
    ctx.moveTo(wx, y);
    ctx.lineTo(wx + ww, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#5c2a1e';
  for (const x of [wx, wx + ww / 2 - 3, wx + ww - 6]) ctx.fillRect(x, top, 6, 86);
  // chimney and smoke
  ctx.fillStyle = '#6b2c20';
  ctx.fillRect(wx + ww - 50, top - 52, 16, 30);
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(wx + ww - 52, top - 56, 20, 5);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = `rgba(222,226,230,${0.5 - i * 0.1})`;
    ctx.beginPath();
    ctx.arc(wx + ww - 40 + i * 7, top - 64 - i * 9, 4 + i * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // roof with a snow cap
  ctx.fillStyle = '#a61e4d';
  ctx.beginPath();
  ctx.moveTo(wx - 14, top + 2);
  ctx.lineTo(wx + ww / 2, top - 46);
  ctx.lineTo(wx + ww + 14, top + 2);
  ctx.fill();
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.moveTo(wx - 16, top + 2);
  ctx.lineTo(wx + ww / 2, top - 50);
  ctx.lineTo(wx + ww + 16, top + 2);
  ctx.lineTo(wx + ww + 10, top + 6);
  for (let x = wx + ww + 4; x > wx - 12; x -= 12) ctx.quadraticCurveTo(x - 6, top + 11, x - 12, top + 5);
  ctx.lineTo(wx + ww / 2, top - 40);
  ctx.closePath();
  ctx.fill();
  // icicles and lights along the eaves
  ctx.fillStyle = 'rgba(208,235,255,0.9)';
  for (let x = wx - 8; x < wx + ww + 8; x += 7) {
    ctx.beginPath();
    ctx.moveTo(x, top + 6);
    ctx.lineTo(x + 2.4, top + 6);
    ctx.lineTo(x + 1.2, top + 10 + (x % 3) * 2);
    ctx.fill();
  }
  const bulbs = ['#ff6b6b', '#ffd43b', '#69db7c', '#74c0fc'];
  for (let i = 0, x = wx - 6; x < wx + ww + 6; x += 9, i++) {
    ctx.fillStyle = bulbs[i % 4];
    ctx.beginPath();
    ctx.arc(x, top + 7 + Math.sin(i) * 1.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // glowing windows
  for (const x of [wx + 16, wx + 52, wx + ww - 80, wx + ww - 44]) {
    ctx.fillStyle = 'rgba(255,212,59,0.25)';
    ctx.fillRect(x - 3, top + 24, 34, 36);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(x, top + 27, 28, 30);
    ctx.fillStyle = '#f59f00';
    ctx.fillRect(x, top + 47, 28, 10);
    ctx.fillStyle = '#5c2a1e';
    ctx.fillRect(x + 13, top + 27, 2, 30);
    ctx.fillRect(x, top + 41, 28, 2);
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(x - 2, top + 57, 32, 3);
  }
  // big door with a wreath
  const dx = wx + ww / 2;
  ctx.fillStyle = '#2b8a3e';
  ctx.fillRect(dx - 17, base - 46, 34, 46);
  ctx.beginPath();
  ctx.arc(dx, base - 46, 17, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#1e6b30';
  ctx.fillRect(dx - 1, base - 60, 2, 60);
  ctx.strokeStyle = '#2f9e44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(dx, base - 44, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e03131';
  ctx.fillRect(dx - 3, base - 38, 6, 3);
  ctx.fillStyle = '#fcc419';
  ctx.fillRect(dx + 8, base - 22, 2, 4);
  ctx.fillRect(dx - 10, base - 22, 2, 4);
  // sign
  ctx.fillStyle = '#5c2a1e';
  ctx.fillRect(dx - 56, top + 4, 112, 16);
  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(dx - 54, top + 6, 108, 12);
  ctx.fillStyle = '#c92a2a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitText(ctx, "SANTA'S WORKSHOP", dx, top + 12.5, 100, 9, '"Fredoka", sans-serif');
  // the North Pole
  const px = 70;
  ctx.lineWidth = 7;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(px, base);
  ctx.lineTo(px, base - 118);
  ctx.stroke();
  ctx.strokeStyle = '#e03131';
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = 0;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fcc419';
  ctx.beginPath();
  ctx.arc(px, base - 122, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c3d2e';
  ctx.fillRect(px + 4, base - 92, 48, 14);
  ctx.fillStyle = '#fff';
  fitText(ctx, 'NORTH POLE', px + 28, base - 84.5, 44, 7, '"Fredoka", sans-serif');
  // snow ground with drifts
  ctx.fillStyle = '#f1f3f5';
  ctx.beginPath();
  ctx.moveTo(0, h - 12);
  for (let x = 0; x <= w; x += 24) ctx.quadraticCurveTo(x + 12, h - 19, x + 24, h - 12);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
}

/** Tiles, storefronts, the mall backdrop, and the code-drawn mall props and checkpoint maps. */
export function generateMallArt(scene: Phaser.Scene, L: LevelDef): void {
  makeTex(scene, 'tile_mallfloor', 16, 16, ({ ctx }) => {
    ctx.fillStyle = '#d8d2c4';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#bfb6a3';
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillRect(8, 8, 8, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, 0, 16, 1);
  }, SCENERY_RES);
  makeTex(scene, 'tile_candy', 16, 6, ({ ctx }) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 16, 6);
    ctx.fillStyle = '#e03131';
    for (const x0 of [-6, 2, 10]) {
      ctx.beginPath();
      ctx.moveTo(x0, 6);
      ctx.lineTo(x0 + 4, 6);
      ctx.lineTo(x0 + 10, 0);
      ctx.lineTo(x0 + 6, 0);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(0, 1, 16, 0.8);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, 5.2, 16, 0.8);
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, 16, 1);
  }, SCENERY_RES);
  makeTex(scene, 'tile_mallbase', 16, 16, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 16, ['#6c625a', '#4a433d']);
    ctx.fillRect(0, 0, 16, 16);
  }, SCENERY_RES);
  makeTex(scene, 'tile_mallslab', 16, 8, ({ ctx }) => {
    ctx.fillStyle = '#e9e4da';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillStyle = vgrad(ctx, 2, 8, ['#c9bfae', '#a89d8a']);
    ctx.fillRect(0, 2, 16, 6);
    ctx.fillStyle = '#d4a017';
    ctx.fillRect(0, 3.2, 16, 0.6);
    ctx.fillStyle = '#fff3bf';
    for (const x of [4, 12]) {
      ctx.beginPath();
      ctx.arc(x, 6, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, SCENERY_RES);
  makeTex(scene, 'tile_mallwall', 8, 16, ({ ctx }) => {
    ctx.fillStyle = 'rgba(165,216,255,0.55)';
    ctx.fillRect(0, 0, 8, 16);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(7, 0, 1, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(2, 0, 1, 16);
  }, SCENERY_RES);
  makeTex(scene, 'tile_mallceil', 16, 20, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 20, ['#8d8579', '#c9bfae', '#e9e4da']);
    ctx.fillRect(0, 0, 16, 20);
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(5, 17, 6, 2);
  }, SCENERY_RES);
  makeTex(scene, 'mall_back', 32, 72, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 72, ['#e0d8c8', '#efe9dd']);
    ctx.fillRect(0, 0, 32, 72);
    ctx.fillStyle = '#d4cab7';
    ctx.fillRect(0, 0, 3, 72);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, 60, 32, 12);
  }, SCENERY_RES);
  for (const s of L.stores ?? []) {
    makeTex(scene, s.key, s.w, s.h, ({ ctx }) => {
      if (s.kind === 'court') foodCourt(ctx, s);
      else if (s.kind === 'santa') santaDisplay(ctx, s);
      else storefront(ctx, s);
    }, SCENERY_RES);
  }
  // props and checkpoints are painted-image sized: ART px per unit
  /** A two-tier wishing fountain dressed for Christmas: garland, lights, a bow and a little tree on top. */
  const fountain = (broken: boolean) => ({ ctx }: { ctx: Ctx }) => {
    const W = 52;
    const H = 44;
    // lower basin
    ctx.fillStyle = '#868e96';
    ctx.fillRect(2, H - 12, W - 4, 12);
    ctx.fillStyle = '#adb5bd';
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 12, W / 2 - 1, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = broken ? '#5c5f66' : '#4dabf7';
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 12, W / 2 - 3.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!broken) {
      ctx.fillStyle = '#e8590c';
      for (const x of [10, 16, 33, 40]) ctx.fillRect(x, H - 12.5, 1.6, 1);
    }
    // garland swags with lights on the basin
    const swag = (x0: number, x1: number, y: number, droop: number) => {
      ctx.strokeStyle = '#2b8a3e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo((x0 + x1) / 2, y + droop, x1, y);
      ctx.stroke();
      const bulbs = ['#ff6b6b', '#ffd43b', '#74c0fc', '#8ce99a'];
      for (let i = 1; i < 4; i++) {
        const t = i / 4;
        const bx = x0 + (x1 - x0) * t;
        const by = y + droop * 2 * t * (1 - t);
        ctx.fillStyle = bulbs[(i + Math.round(x0)) % 4];
        ctx.beginPath();
        ctx.arc(bx, by + 1.2, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    if (!broken) {
      swag(3, 18, H - 8.5, 4);
      swag(18, 34, H - 8.5, 4);
      swag(34, W - 3, H - 8.5, 4);
      // big red bow at the front
      ctx.fillStyle = '#e03131';
      ctx.beginPath();
      ctx.ellipse(W / 2 - 3.5, H - 7, 3.5, 2.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(W / 2 + 3.5, H - 7, 3.5, 2.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(W / 2 - 3, H - 6, 2, 5);
      ctx.fillRect(W / 2 + 1, H - 6, 2, 5);
      ctx.fillStyle = '#c92a2a';
      ctx.beginPath();
      ctx.arc(W / 2, H - 7, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#343a40';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(10, H - 12);
      ctx.lineTo(14, H - 5);
      ctx.lineTo(12, H);
      ctx.moveTo(38, H - 11);
      ctx.lineTo(35, H - 4);
      ctx.moveTo(26, H - 9);
      ctx.lineTo(27, H);
      ctx.stroke();
      ctx.fillStyle = '#2b8a3e';
      ctx.fillRect(5, H - 2.5, 9, 2);
      ctx.fillRect(34, H - 2, 11, 2);
    }
    if (broken) {
      // stump of the pedestal, rubble and a toppled tree
      ctx.fillStyle = '#ced4da';
      ctx.fillRect(W / 2 - 2.5, H - 18, 5, 6);
      ctx.fillRect(14, H - 15, 4, 3);
      ctx.fillRect(33, H - 14, 3, 2);
      ctx.fillStyle = '#2b8a3e';
      ctx.beginPath();
      ctx.moveTo(W - 4, H - 13);
      ctx.lineTo(W - 18, H - 17);
      ctx.lineTo(W - 18, H - 11);
      ctx.fill();
      return;
    }
    // pedestal and upper bowl
    ctx.fillStyle = '#ced4da';
    ctx.fillRect(W / 2 - 2.5, H - 26, 5, 14);
    ctx.fillStyle = '#adb5bd';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 12, H - 27);
    ctx.lineTo(W / 2 + 12, H - 27);
    ctx.lineTo(W / 2 + 7, H - 22);
    ctx.lineTo(W / 2 - 7, H - 22);
    ctx.fill();
    ctx.fillStyle = '#4dabf7';
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 27, 11.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // water arcs from the upper bowl into the basin
    ctx.strokeStyle = 'rgba(165,216,255,0.95)';
    ctx.lineWidth = 1;
    for (const d of [-1, 1]) {
      for (const k of [0, 1]) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + d * 11, H - 27);
        ctx.quadraticCurveTo(W / 2 + d * (16 + k * 3), H - 29, W / 2 + d * (17 + k * 4), H - 13);
        ctx.stroke();
      }
    }
    // little Christmas tree on top, with a star and baubles
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.moveTo(W / 2, H - 42);
    ctx.lineTo(W / 2 + 7, H - 28);
    ctx.lineTo(W / 2 - 7, H - 28);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 1.2 : 2.6;
      const a2 = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(W / 2 + Math.cos(a2) * r, H - 42 + Math.sin(a2) * r);
    }
    ctx.fill();
    for (const [x, y, c] of [[-3, 33, '#ff6b6b'], [2.5, 36, '#74c0fc'], [-1, 38, '#ffd43b'], [4, 31, '#f783ac']] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(W / 2 + x, H - 68 + y, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  makeTex(scene, 'prop_fountain', 52, 44, fountain(false), ART);
  makeTex(scene, 'prop_fountain_broken', 52, 44, fountain(true), ART);
  const wetsign = (broken: boolean) => ({ ctx }: { ctx: Ctx }) => {
    ctx.save();
    if (broken) {
      ctx.translate(4, 12);
      ctx.rotate(1.35);
      ctx.translate(-4, -12);
    }
    ctx.fillStyle = '#fab005';
    ctx.beginPath();
    ctx.moveTo(1, 12);
    ctx.lineTo(3.5, 1);
    ctx.lineTo(4.5, 1);
    ctx.lineTo(7, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#212529';
    ctx.fillRect(3, 5, 2, 0.6);
    ctx.fillRect(2.6, 7, 2.8, 0.6);
    ctx.beginPath();
    ctx.arc(4, 3.6, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  makeTex(scene, 'prop_wetsign', 8, 12, wetsign(false), ART);
  makeTex(scene, 'prop_wetsign_broken', 8, 12, wetsign(true), ART);
  const map = (on: boolean) => ({ ctx }: { ctx: Ctx }) => {
    ctx.fillStyle = '#495057';
    ctx.fillRect(6, 10, 2, 10);
    ctx.fillStyle = on ? '#2b8a3e' : '#1c3d5a';
    ctx.fillRect(1, 1, 12, 10);
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(2, 2, 10, 8);
    ctx.fillStyle = '#74c0fc';
    ctx.fillRect(3, 3, 3, 2);
    ctx.fillRect(7, 3, 4, 2);
    ctx.fillStyle = '#ffa8a8';
    ctx.fillRect(3, 6, 8, 3);
    ctx.fillStyle = on ? '#2f9e44' : '#e03131';
    ctx.beginPath();
    ctx.arc(7, 7.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  };
  makeTex(scene, 'checkpoint_map_off', 14, 20, map(false), ART);
  makeTex(scene, 'checkpoint_map_on', 14, 20, map(true), ART);
  // elevator cab and doors
  makeTex(scene, 'elev_cab', 26, 34, ({ ctx }) => {
    ctx.fillStyle = '#343a40';
    ctx.fillRect(0, 0, 26, 34);
    ctx.fillStyle = 'rgba(165,216,255,0.25)';
    ctx.fillRect(2, 4, 22, 28);
    ctx.fillStyle = '#fcc419';
    ctx.fillRect(0, 0, 26, 3);
    ctx.fillRect(0, 32, 26, 2);
  }, SCENERY_RES);
  makeTex(scene, 'elev_door', 11, 28, ({ ctx }) => {
    ctx.fillStyle = vgrad(ctx, 0, 28, ['#ced4da', '#adb5bd']);
    ctx.fillRect(0, 0, 11, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(2, 0, 1, 28);
  }, SCENERY_RES);
  makeTex(scene, 'tile_shaft', 30, 16, ({ ctx }) => {
    ctx.fillStyle = 'rgba(165,216,255,0.18)';
    ctx.fillRect(0, 0, 30, 16);
    ctx.fillStyle = '#868e96';
    ctx.fillRect(0, 0, 1.5, 16);
    ctx.fillRect(28.5, 0, 1.5, 16);
  }, SCENERY_RES);
}
