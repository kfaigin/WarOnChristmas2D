import Phaser from 'phaser';
import { makeTex, Painter } from './draw';

export type PropKind =
  | 'wreath'
  | 'lights'
  | 'candles'
  | 'bush'
  | 'snowman'
  | 'tree'
  | 'bigtree'
  | 'santa'
  | 'deerlights';

export const PROP_SIZE: Record<PropKind, 'small' | 'medium' | 'large'> = {
  wreath: 'small',
  lights: 'small',
  candles: 'small',
  bush: 'medium',
  snowman: 'medium',
  tree: 'medium',
  bigtree: 'large',
  santa: 'large',
  deerlights: 'large',
};

const BULBS = ['#ff4d4d', '#51cf66', '#4dabf7', '#ffd43b', '#f783ac'];
const DEAD = '#495057';

function ring(g: Painter, cx: number, cy: number, r: number, inner: number, c: string) {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d <= r * r + r * 0.6 && d > inner * inner) g.dot(cx + x, cy + y, c);
    }
}

function tree(g: Painter, w: number, h: number, broken: boolean, seed: number) {
  const trunkH = Math.round(h * 0.12);
  const top = 3;
  const bodyH = h - trunkH - top;
  g.p(w / 2 - 2, h - trunkH, 4, trunkH, '#6b4423');
  const tiers = 3;
  for (let t = 0; t < tiers; t++) {
    const th = Math.round(bodyH / tiers) + 3;
    const ty = top + Math.round((bodyH / tiers) * t) - (t ? 2 : 0);
    const tw = Math.round(w * (0.5 + 0.25 * t));
    g.tri(Math.round((w - tw) / 2), ty, tw, th, broken ? '#2b5d34' : '#2f9e44');
    g.tri(Math.round((w - tw) / 2) + 1, ty + 1, Math.max(2, tw - 6), th - 2, broken ? '#244d2b' : '#37b24d');
  }
  let k = seed;
  for (let i = 0; i < Math.round(w * h * 0.025); i++) {
    k = (k * 9301 + 49297) % 233280;
    const yy = top + 4 + (k % (bodyH - 6));
    const span = Math.round(w * ((yy - top) / bodyH) * 0.8);
    const xx = Math.round(w / 2 - span / 2 + ((k >> 3) % Math.max(1, span)));
    g.dot(xx, yy, broken ? DEAD : BULBS[i % BULBS.length]);
  }
  if (!broken) {
    g.p(w / 2 - 1, 0, 2, 3, '#ffd43b');
    g.dot(w / 2 - 2, 1, '#ffd43b');
    g.dot(w / 2 + 1, 1, '#ffd43b');
  }
}

function drawProp(g: Painter, kind: PropKind, broken: boolean): void {
  const { p, dot } = g;
  switch (kind) {
    case 'wreath':
      if (!broken) {
        ring(g, 6, 5, 5, 2, '#2b8a3e');
        dot(3, 3, '#e03131');
        dot(8, 2, '#e03131');
        dot(9, 6, '#e03131');
        p(4, 8, 4, 3, '#e03131');
        p(5, 9, 2, 1, '#a51111');
      } else {
        p(1, 9, 3, 3, '#2b8a3e');
        p(6, 10, 4, 2, '#2b8a3e');
        p(4, 10, 2, 2, '#a51111');
        dot(10, 9, '#2b8a3e');
      }
      break;
    case 'lights': {
      for (let x = 0; x < 32; x++) {
        const sag = broken ? Math.round((x / 31) * 5) : Math.round(3 * Math.sin((Math.PI * x) / 31));
        dot(x, 1 + sag, '#1b4332');
        if (x % 4 === 2) p(x, 2 + sag, 2, 2, broken ? DEAD : BULBS[(x / 4) % BULBS.length | 0]);
      }
      p(0, 0, 1, 8, '#343a40');
      if (!broken) p(31, 0, 1, 8, '#343a40');
      break;
    }
    case 'candles':
      p(1, 11, 10, 3, '#c9a227');
      if (!broken) {
        p(2, 5, 2, 6, '#e03131');
        p(5, 3, 2, 8, '#f1f3f5');
        p(8, 5, 2, 6, '#e03131');
        p(2, 3, 2, 2, '#ffd43b');
        p(5, 1, 2, 2, '#ffd43b');
        p(8, 3, 2, 2, '#ffd43b');
        dot(5, 1, '#fff3bf');
      } else {
        p(0, 9, 6, 2, '#e03131');
        p(6, 9, 6, 2, '#f1f3f5');
        p(4, 7, 2, 2, '#e03131');
      }
      break;
    case 'bush':
      if (!broken) {
        g.disc(6, 8, 5, '#2b8a3e');
        g.disc(15, 8, 5, '#2b8a3e');
        g.disc(11, 6, 6, '#37b24d');
        p(1, 9, 20, 5, '#2b8a3e');
        for (let i = 0; i < 12; i++) dot(2 + ((i * 7) % 18), 3 + ((i * 5) % 9), BULBS[i % BULBS.length]);
      } else {
        p(1, 10, 20, 4, '#2b5d34');
        g.disc(8, 11, 3, '#244d2b');
        g.disc(15, 11, 3, '#244d2b');
        for (let i = 0; i < 5; i++) dot(3 + i * 4, 11, DEAD);
      }
      break;
    case 'snowman':
      if (!broken) {
        g.disc(8, 20, 5, '#f8f9fa');
        g.disc(8, 12, 4, '#f8f9fa');
        g.disc(8, 6, 3, '#f8f9fa');
        p(4, 0, 8, 1, '#212529');
        p(5, -3 + 2, 6, 3, '#212529');
        p(5, 9, 7, 2, '#e03131');
        p(10, 10, 2, 4, '#e03131');
        dot(7, 5, '#111');
        dot(9, 5, '#111');
        p(10, 6, 3, 1, '#f76707');
        dot(8, 13, '#111');
        dot(8, 16, '#111');
        p(15, 24, 1, 2, '#343a40');
      } else {
        p(1, 22, 14, 4, '#e9ecef');
        p(3, 21, 9, 1, '#dee2e6');
        p(10, 19, 6, 3, '#212529');
        p(2, 24, 5, 1, '#e03131');
        p(6, 23, 3, 1, '#f76707');
      }
      break;
    case 'tree':
      if (!broken) tree(g, 16, 26, false, 7);
      else {
        p(0, 22, 16, 4, '#2b5d34');
        p(2, 20, 10, 2, '#244d2b');
        dot(4, 23, DEAD);
        dot(9, 23, DEAD);
        p(13, 23, 3, 3, '#6b4423');
        p(1, 25, 2, 1, '#ffd43b');
      }
      break;
    case 'bigtree':
      if (!broken) tree(g, 30, 52, false, 3);
      else {
        p(13, 44, 4, 8, '#6b4423');
        p(1, 46, 28, 6, '#2b5d34');
        p(4, 42, 20, 4, '#244d2b');
        for (let i = 0; i < 7; i++) dot(3 + i * 4, 48, DEAD);
        p(24, 50, 3, 2, '#ffd43b');
      }
      break;
    case 'santa':
      if (!broken) {
        g.disc(14, 30, 11, '#e03131');
        p(3, 29, 22, 3, '#212529');
        p(12, 29, 4, 3, '#ffd43b');
        g.disc(14, 13, 7, '#f1c27d');
        p(7, 14, 14, 8, '#f8f9fa');
        g.disc(14, 19, 6, '#f8f9fa');
        p(7, 4, 14, 5, '#e03131');
        p(6, 8, 16, 2, '#f8f9fa');
        p(19, 1, 4, 4, '#e03131');
        g.disc(23, 2, 2, '#f8f9fa');
        dot(11, 11, '#111');
        dot(16, 11, '#111');
        p(13, 13, 2, 2, '#e8590c');
        p(0, 26, 4, 8, '#e03131');
        p(24, 26, 4, 8, '#e03131');
        p(6, 41, 6, 3, '#212529');
        p(16, 41, 6, 3, '#212529');
      } else {
        p(0, 38, 28, 6, '#e03131');
        p(3, 36, 18, 2, '#c92a2a');
        p(18, 35, 8, 3, '#f8f9fa');
        p(5, 39, 8, 2, '#212529');
        p(20, 40, 3, 2, '#f1c27d');
      }
      break;
    case 'deerlights': {
      const c = broken ? DEAD : '#f8f9fa';
      const glow = broken ? '#343a40' : '#ffe066';
      if (!broken) {
        p(6, 10, 18, 1, c);
        p(6, 17, 18, 1, c);
        p(6, 10, 1, 8, c);
        p(23, 6, 1, 12, c);
        p(23, 6, 6, 1, c);
        p(28, 6, 1, 5, c);
        p(24, 11, 5, 1, c);
        p(25, 0, 1, 6, c);
        p(23, 1, 5, 1, c);
        for (const x of [8, 11, 19, 22]) p(x, 18, 1, 12, c);
        for (let i = 0; i < 16; i++) dot(6 + ((i * 5) % 23), 10 + ((i * 3) % 8), glow);
        dot(29, 8, '#ff4d4d');
      } else {
        p(2, 26, 26, 1, c);
        p(4, 22, 20, 1, c);
        p(4, 22, 1, 5, c);
        p(20, 18, 8, 1, c);
        p(10, 27, 12, 3, '#343a40');
        for (let i = 0; i < 6; i++) dot(4 + i * 4, 25, glow);
      }
      break;
    }
  }
}

const PROP_DIMS: Record<PropKind, [number, number]> = {
  wreath: [12, 12],
  lights: [32, 8],
  candles: [12, 14],
  bush: [22, 14],
  snowman: [16, 26],
  tree: [16, 26],
  bigtree: [30, 52],
  santa: [28, 44],
  deerlights: [32, 30],
};

export function generateProps(scene: Phaser.Scene): void {
  for (const kind of Object.keys(PROP_DIMS) as PropKind[]) {
    const [w, h] = PROP_DIMS[kind];
    makeTex(scene, `prop_${kind}`, w, h, (g) => drawProp(g, kind, false));
    makeTex(scene, `prop_${kind}_broken`, w, h, (g) => drawProp(g, kind, true));
  }
}

export function generatePickupsAndTiles(scene: Phaser.Scene): void {
  // Chanukah menorah
  makeTex(scene, 'pickup_menorah', 19, 16, (g) => {
    const gold = '#f2c94c';
    const goldDark = '#b8860b';
    g.p(6, 14, 7, 2, goldDark);
    g.p(8, 8, 3, 6, gold);
    g.p(1, 8, 17, 1, gold);
    for (let i = 0; i < 9; i++) {
      const x = 1 + i * 2;
      const shamash = i === 4;
      const top = shamash ? 2 : 4;
      g.p(x, top, 1, 8 - top + (shamash ? 0 : 0), '#e9ecef');
      g.p(x, top - 2, 1, 2, '#ffa94d');
      g.dot(x, top - 2, '#fff3bf');
    }
  });
  // minor pickups
  makeTex(scene, 'pickup_health', 13, 12, (g) => {
    g.disc(3, 3, 3, '#e03131');
    g.disc(9, 3, 3, '#e03131');
    g.tri(0, 4, 13, 8, '#e03131');
    g.tri(0, 4, 13, 8, '#e03131');
    g.p(0, 3, 13, 2, '#e03131');
    g.p(5, 2, 3, 7, '#ffffff');
    g.p(3, 4, 7, 3, '#ffffff');
  });
  makeTex(scene, 'pickup_meter', 11, 14, (g) => {
    const c = '#66d9e8';
    g.p(5, 0, 5, 2, c);
    g.p(4, 2, 4, 2, c);
    g.p(3, 4, 4, 2, c);
    g.p(2, 6, 8, 2, c);
    g.p(5, 8, 4, 2, c);
    g.p(4, 10, 3, 2, c);
    g.p(3, 12, 2, 2, c);
    g.dot(6, 0, '#e3fafc');
    g.dot(3, 6, '#e3fafc');
  });
  // candle shot projectile
  makeTex(scene, 'shot_candle', 8, 4, (g) => {
    g.p(0, 1, 5, 2, '#f1f3f5');
    g.p(5, 0, 3, 4, '#ffa94d');
    g.p(6, 1, 2, 2, '#fff3bf');
  });
  // checkpoint mailbox
  for (const on of [false, true]) {
    makeTex(scene, `checkpoint_${on ? 'on' : 'off'}`, 14, 20, (g) => {
      g.p(5, 9, 2, 11, '#5c3d2e');
      g.p(1, 3, 10, 7, '#868e96');
      g.p(1, 3, 10, 1, '#f8f9fa');
      g.p(2, 5, 1, 4, '#495057');
      if (on) {
        g.p(11, 0, 1, 7, '#2b8a3e');
        g.p(12, 0, 2, 3, '#51cf66');
      } else {
        g.p(11, 6, 1, 4, '#c92a2a');
        g.p(11, 9, 3, 1, '#c92a2a');
      }
    });
  }
  // tiles
  makeTex(scene, 'tile_ground', 16, 16, (g) => {
    g.p(0, 0, 16, 16, '#4a3b30');
    g.p(0, 0, 16, 3, '#f4f8ff');
    g.p(0, 3, 16, 1, '#c5d3e8');
    for (const [x, y] of [[3, 7], [11, 9], [6, 13], [14, 5], [1, 11]]) g.dot(x, y, '#3a2d24');
    g.dot(9, 6, '#5d4a3c');
  });
  makeTex(scene, 'tile_dirt', 16, 16, (g) => {
    g.p(0, 0, 16, 16, '#4a3b30');
    for (const [x, y] of [[2, 3], [10, 1], [6, 9], [13, 12], [4, 14], [12, 6]]) g.dot(x, y, '#3a2d24');
    g.dot(8, 4, '#5d4a3c');
    g.dot(1, 9, '#5d4a3c');
  });
  makeTex(scene, 'tile_porch', 16, 6, (g) => {
    g.p(0, 0, 16, 6, '#8a5a3b');
    g.p(0, 0, 16, 1, '#f4f8ff');
    g.p(0, 5, 16, 1, '#5c3a24');
    g.p(7, 1, 1, 4, '#6e462c');
    g.p(15, 1, 1, 4, '#6e462c');
  });
  makeTex(scene, 'tile_balcony', 16, 6, (g) => {
    g.p(0, 0, 16, 6, '#adb5bd');
    g.p(0, 0, 16, 1, '#f4f8ff');
    g.p(0, 5, 16, 1, '#6c757d');
    g.p(3, 2, 1, 2, '#868e96');
    g.p(11, 2, 1, 2, '#868e96');
  });
  makeTex(scene, 'tile_roof', 16, 8, (g) => {
    g.p(0, 0, 16, 8, '#6b2f2f');
    g.p(0, 0, 16, 2, '#f4f8ff');
    g.p(0, 2, 16, 1, '#c5d3e8');
    for (let x = 0; x < 16; x += 4) g.p(x, 5, 1, 3, '#4c1f1f');
  });
  makeTex(scene, 'tile_hedge', 16, 10, (g) => {
    g.p(0, 2, 16, 8, '#2b8a3e');
    g.p(0, 0, 16, 3, '#f4f8ff');
    g.dot(4, 6, '#ffd43b');
    g.dot(11, 7, '#ff4d4d');
  });
  makeTex(scene, 'gate', 12, 96, (g) => {
    g.p(0, 0, 12, 96, '#343a40');
    for (let y = 0; y < 96; y += 8) g.p(1, y, 10, 1, '#868e96');
    g.p(0, 0, 2, 96, '#212529');
    g.p(10, 0, 2, 96, '#212529');
  });
  makeTex(scene, 'spark', 2, 2, (g) => g.p(0, 0, 2, 2, '#ffffff'));
  makeTex(scene, 'snowflake', 2, 2, (g) => g.p(0, 0, 2, 2, '#ffffff'));
  makeTex(scene, 'puff', 6, 6, (g) => g.disc(3, 3, 2, '#ffffff'));
}
