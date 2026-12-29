import Phaser from 'phaser';

export type PxFn = (x: number, y: number, w: number, h: number, c: string) => void;

export interface Painter {
  p: PxFn;
  dot: (x: number, y: number, c: string) => void;
  disc: (cx: number, cy: number, r: number, c: string) => void;
  clear: (x: number, y: number, w: number, h: number) => void;
  tri: (x: number, yTop: number, w: number, h: number, c: string) => void;
  ctx: CanvasRenderingContext2D;
}

export function makeTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (g: Painter) => void,
  res = 1,
): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, Math.ceil(w * res), Math.ceil(h * res))!;
  const ctx = tex.getContext();
  ctx.scale(res, res);
  const snap = res === 1 ? Math.round : (v: number) => v;
  const p: PxFn = (x, y, ww, hh, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(snap(x), snap(y), snap(ww), snap(hh));
  };
  const g: Painter = {
    p,
    ctx,
    dot: (x, y, c) => p(x, y, 1, 1, c),
    disc: (cx, cy, r, c) => {
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          if (x * x + y * y <= r * r + r * 0.6) p(cx + x, cy + y, 1, 1, c);
        }
      }
    },
    clear: (x, y, ww, hh) => ctx.clearRect(x, y, ww, hh),
    tri: (x, yTop, ww, hh, c) => {
      for (let row = 0; row < hh; row++) {
        const span = Math.max(1, Math.round((ww * (row + 1)) / hh));
        p(x + Math.round((ww - span) / 2), yTop + row, span, 1, c);
      }
    },
  };
  draw(g);
  tex.refresh();
}

export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
