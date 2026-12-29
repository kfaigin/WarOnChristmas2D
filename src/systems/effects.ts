import Phaser from 'phaser';
import { FONT, FONT_SCALE, ZOOM } from '../config';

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

const GLITTER = [0xffd43b, 0xfff3bf, 0xe9ecef, 0xf783ac, 0x66d9e8, 0xb197fc, 0x8ce99a];

/** Elf defeat: a big explosion of glitter, a fast sparkle ring and glitter that drifts down afterwards. */
export function glitter(scene: Phaser.Scene, x: number, y: number, size = 1): void {
  const s = Math.sqrt(size);
  const make = (count: number, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, life: number) => {
    const e = scene.add.particles(x, y, 'spark', { tint: GLITTER, blendMode: 'ADD', emitting: false, ...cfg });
    e.setDepth(51);
    e.explode(Math.round(count * s));
    scene.time.delayedCall(life + 100, () => e.destroy());
  };
  make(70, { speed: { min: 60 * s, max: 260 * s }, angle: { min: 0, max: 360 }, lifespan: { min: 900, max: 1500 }, gravityY: 160, scale: { start: 1.4, end: 0 } }, 1500);
  make(28, { speed: 230 * s, angle: { min: 0, max: 360 }, lifespan: 380, scale: { start: 1.2, end: 0.2 }, alpha: { start: 1, end: 0 } }, 380);
  make(40, { speed: { min: 10, max: 70 * s }, angle: { min: 200, max: 340 }, lifespan: { min: 1800, max: 2600 }, gravityY: 25, scale: { start: 1.3, end: 0.4 }, alpha: { start: 1, end: 0 } }, 2600);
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
