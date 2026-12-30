import Phaser from 'phaser';
import { FONT, FONT_SCALE, ZOOM } from '../config';
import { IS_TOUCH } from './touch';

const TINSEL = [0xffd43b, 0xe9ecef, 0xfab005, 0xced4da];
const LIGHTS = [0xff4d4d, 0x51cf66, 0x4dabf7, 0xffd43b, 0xf783ac];

/** Cartoon defeat burst: tinsel, lights and a puff. No gore. */
export function burst(scene: Phaser.Scene, x: number, y: number, size = 1): void {
  const make = (key: string, tint: number[], count: number, speed: number, life: number, scale: number) => {
    const e = scene.add.particles(x, y, key, {
      speed: { min: speed * 0.4 * size, max: speed * size },
      angle: { min: 0, max: 360 },
      lifespan: { min: life * 0.6, max: life },
      gravityY: key === 'puff' ? -20 : 320,
      scale: { start: scale, end: 0 },
      tint,
      emitting: false,
    });
    e.setDepth(50);
    e.explode(Math.round(count * Math.sqrt(size)));
    scene.time.delayedCall(life + 100, () => e.destroy());
  };
  make('puff', [0xffffff, 0xe9ecef], 10, 50, 700, 1.4 * Math.min(2, size));
  make('spark', TINSEL, 18, 190, 900, 1);
  make('spark', LIGHTS, 14, 160, 800, 1.2);
}

const rand = Phaser.Math.FloatBetween;

/** A fresh 3–7 color confetti palette: a random hue spread (sometimes a full rainbow) plus white. */
function confettiPalette(): number[] {
  const n = Phaser.Math.Between(3, 7);
  const base = Math.random();
  const spread = Math.random() < 0.3 ? 1 : rand(0.08, 0.45);
  const cols = Array.from({ length: n }, (_, i) =>
    Phaser.Display.Color.HSVToRGB((base + (spread * i) / n + 1) % 1, rand(0.35, 1), rand(0.85, 1)).color as number,
  );
  return [...cols, 0xffffff];
}

/** Upper bound for an elf explosion: about the size of the smallest house. */
const HOUSE_SIZE = 150;

/**
 * Elf defeat: an explosion of glitter, a fast sparkle ring and glitter that drifts down afterwards.
 * Each explosion rolls its own diameter (twice the elf's height up to a house), piece size and color palette.
 */
export function glitter(scene: Phaser.Scene, x: number, y: number, elfHeight: number, diameter?: number): void {
  const r = (diameter ?? rand(2 * elfHeight, HOUSE_SIZE)) / 2;
  const n = Phaser.Math.Clamp(r / 50, 0.3, 1.5) * (IS_TOUCH ? 0.5 : 1);
  const p = rand(0.6, 2.2) * Phaser.Math.Clamp(Math.sqrt(r / 50), 0.6, 1);
  const tint = confettiPalette();
  const make = (count: number, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, life: number) => {
    const e = scene.add.particles(x, y, 'spark', { tint, emitting: false, ...cfg });
    e.setDepth(51);
    e.explode(Math.max(6, Math.round(count * n)));
    scene.time.delayedCall(life + 100, () => e.destroy());
  };
  make(70, { speed: { min: 0.3 * r, max: 1.2 * r }, angle: { min: 0, max: 360 }, lifespan: { min: 700, max: 1000 }, gravityY: 0.5 * r, scale: { start: 1.4 * p, end: 0 } }, 1000);
  make(28, { speed: r / 0.38, angle: { min: 0, max: 360 }, lifespan: 380, blendMode: 'ADD', scale: { start: 1.2 * p, end: 0.2 * p }, alpha: { start: 1, end: 0 } }, 380);
  make(40, { speed: { min: 0.05 * r, max: 0.3 * r }, angle: { min: 200, max: 340 }, lifespan: { min: 1800, max: 2600 }, gravityY: 0.15 * r, scale: { start: 1.3 * p, end: 0.4 * p }, alpha: { start: 1, end: 0 } }, 2600);
}

export function chips(scene: Phaser.Scene, x: number, y: number, colors: number[] = LIGHTS): void {
  const e = scene.add.particles(x, y, 'spark', {
    speed: { min: 40, max: 120 },
    angle: { min: 200, max: 340 },
    lifespan: 500,
    gravityY: 400,
    scale: { start: 1, end: 0.3 },
    tint: colors,
    emitting: false,
  });
  e.setDepth(40);
  e.explode(10);
  scene.time.delayedCall(600, () => e.destroy());
}

export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#ffffff'): void {
  const t = scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: `${8 * FONT_SCALE}px`, color, stroke: '#000000', strokeThickness: 2 })
    .setOrigin(0.5, 1)
    .setResolution(ZOOM)
    .setDepth(60);
  scene.tweens.add({ targets: t, y: y - 22, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
}
