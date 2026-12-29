import Phaser from 'phaser';
import { createMenu, label, uiCam } from './menu';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    uiCam(this);
    this.add.rectangle(480, 270, 960, 540, 0x000000, 0.6);
    label(this, 480, 150, 'PAUSED', 32, '#ffd43b');
    const resume = () => {
      this.scene.resume('Game');
      this.scene.stop();
    };
    createMenu(this, 480, 250, [
      { label: 'RESUME', action: resume },
      {
        label: 'RESTART NEIGHBORHOOD',
        action: () => {
          this.scene.stop('Hud');
          this.scene.stop();
          this.scene.get('Game').scene.restart();
        },
      },
      {
        label: 'QUIT TO TITLE',
        action: () => {
          this.scene.stop('Hud');
          this.scene.stop('Game');
          this.scene.start('Title');
        },
      },
    ]);
    label(this, 480, 400, 'Collectibles and powers are saved. Broken decorations reset on restart.', 8, '#adb5bd');
    const kb = this.input.keyboard!;
    kb.once('keydown-ESC', resume);
    kb.once('keydown-P', resume);
  }
}
