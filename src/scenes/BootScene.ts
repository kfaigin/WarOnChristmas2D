import Phaser from 'phaser';
import { generateCharacters, createAnimations } from '../art/characters';
import { generateProps, generatePickupsAndTiles } from '../art/props';
import { generateBackdrop } from '../art/scenery';
import { GameState } from '../systems/GameState';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    generateCharacters(this);
    createAnimations(this);
    generateProps(this);
    generatePickupsAndTiles(this);
    generateBackdrop(this);
    GameState.load();
    this.scene.start('Title');
  }
}
