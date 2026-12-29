import Phaser from 'phaser';
import { createAnimations } from '../art/characters';
import { loadArt } from '../art/images';
import { generateTiles } from '../art/props';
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
    GameState.load();
    this.scene.start('Title');
  }
}
