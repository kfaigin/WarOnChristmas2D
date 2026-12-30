import Phaser from 'phaser';
import { createAnimations } from '../art/characters';
import { loadArt } from '../art/images';
import { generateTiles } from '../art/props';
import { makeGlowTextures } from '../art/glow';
import { GameState } from '../systems/GameState';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const { width, height } = this.scale;
    const bar = this.add.graphics();
    this.load.on('progress', (v: number) => {
      bar.clear().fillStyle(0x2b8a3e).fillRect(width * 0.3, height / 2 - 6, width * 0.4 * v, 12);
      bar.lineStyle(2, 0xffffff).strokeRect(width * 0.3, height / 2 - 6, width * 0.4, 12);
    });
    loadArt(this);
  }

  create(): void {
    createAnimations(this);
    generateTiles(this);
    const elfFrames = [0, 1, 2].flatMap((v) => ['walk0', 'walk1', 'walk2', 'walk3', 'windup', 'swipe'].map((f) => `elf${v}_${f}`));
    makeGlowTextures(this, elfFrames, '#fff176', 8, 5);
    makeGlowTextures(this, ['walk0', 'walk1', 'walk2', 'walk3', 'windup', 'swipe'].map((f) => `dancer_${f}`), '#e3f2ff', 8, 5);
    GameState.load();
    this.scene.start('Title');
  }
}
