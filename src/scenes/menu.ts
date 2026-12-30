import Phaser from 'phaser';
import { FONT, FONT_SCALE, SCENERY_RES, UI_ZOOM } from '../config';
import { sfx } from '../systems/sfx';
import { requestLandscape } from '../systems/touch';

export interface MenuItem {
  label: string;
  action: () => void;
}

/** Vertical menu driven by keyboard, mouse and gamepad. */
export function createMenu(scene: Phaser.Scene, x: number, y: number, items: MenuItem[], spacing = 30): void {
  let index = 0;
  const texts = items.map((it, i) =>
    scene.add
      .text(x, y + i * spacing, it.label, { fontFamily: FONT, resolution: UI_ZOOM, fontSize: `${16 * FONT_SCALE}px`, color: '#ffffff', stroke: '#000000', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(100)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        index = i;
        refresh();
      })
      .on('pointerdown', () => choose()),
  );
  const refresh = () =>
    texts.forEach((t, i) => {
      t.setColor(i === index ? '#ffd43b' : '#ffffff');
      t.setText(i === index ? `> ${items[i].label} <` : items[i].label);
    });
  let done = false;
  const choose = () => {
    if (done) return;
    done = true;
    sfx.unlock();
    sfx.pickup();
    requestLandscape();
    items[index].action();
  };
  const move = (d: number) => {
    index = (index + d + items.length) % items.length;
    sfx.jump();
    refresh();
  };
  const kb = scene.input.keyboard!;
  kb.on('keydown', (e: KeyboardEvent) => {
    if (['ArrowUp', 'KeyW'].includes(e.code)) move(-1);
    else if (['ArrowDown', 'KeyS'].includes(e.code)) move(1);
    else if (['Enter', 'Space', 'KeyJ'].includes(e.code)) choose();
  });
  scene.input.gamepad?.on('down', (_pad: Phaser.Input.Gamepad.Gamepad, button: Phaser.Input.Gamepad.Button) => {
    if (button.index === 12) move(-1);
    else if (button.index === 13) move(1);
    else if (button.index === 0 || button.index === 9) choose();
  });
  refresh();
}

export function label(scene: Phaser.Scene, x: number, y: number, text: string, size = 8, color = '#ffffff'): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, { fontFamily: FONT, resolution: UI_ZOOM, fontSize: `${size * FONT_SCALE}px`, color, stroke: '#000000', strokeThickness: Math.max(2, size / 4), align: 'center', lineSpacing: size / 2 })
    .setOrigin(0.5)
    .setDepth(100);
}

export function backdrop(scene: Phaser.Scene): void {
  scene.add.image(480, 270, 'sky').setDisplaySize(960, 540);
  scene.add
    .tileSprite(480, 540, 960, 180, 'skyline')
    .setOrigin(0.5, 1)
    .setTileScale(180 / scene.textures.get('skyline').getSourceImage().height);
  scene.add.tileSprite(480, 540, 960, 32, 'tile_ground').setOrigin(0.5, 1).setTileScale(2 / SCENERY_RES);
  snow(scene);
}

export function snow(scene: Phaser.Scene): void {
  scene.add.particles(0, -10, 'snowflake', {
    x: { min: 0, max: 960 },
    lifespan: 12000,
    speedY: { min: 25, max: 60 },
    speedX: { min: -15, max: 15 },
    scale: { min: 0.5, max: 1.1 },
    alpha: { min: 0.35, max: 0.85 },
    frequency: 70,
    advance: 8000,
  });
}

/** Lay a menu/HUD scene out on a 960x540 grid regardless of the canvas size. */
export function uiCam(scene: Phaser.Scene): void {
  scene.cameras.main.setZoom(UI_ZOOM).centerOn(480, 270);
}
