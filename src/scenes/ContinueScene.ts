import Phaser from 'phaser';
import { backdrop, createMenu, label, uiCam } from './menu';

interface Stats {
  percent?: number;
  seconds?: number;
  collected?: number;
  total?: number;
  replay?: boolean;
}

/** Between-level continue screen: the only link between neighborhoods. */
export class ContinueScene extends Phaser.Scene {
  constructor() {
    super('Continue');
  }

  create(stats: Stats): void {
    uiCam(this);
    backdrop(this);
    this.cameras.main.fadeIn(400);
    label(this, 480, 70, 'THE SUBURBS', 24, '#ffffff');
    label(this, 480, 110, 'CLEARED', 32, '#69db7c');
    if (stats && stats.percent !== undefined) {
      const m = Math.floor((stats.seconds ?? 0) / 60);
      const s = String((stats.seconds ?? 0) % 60).padStart(2, '0');
      label(
        this,
        480,
        175,
        `DECORATIONS DESTROYED: ${stats.percent}%\nCOLLECTIBLES: ${stats.collected}/${stats.total}\nTIME: ${m}:${s}`,
        10,
        '#e9ecef',
      );
    }
    label(this, 480, 250, 'NEXT: TOWN SQUARE', 16, '#ffd43b');
    label(this, 480, 280, 'Under construction. Coming in a future build.', 8, '#adb5bd');
    createMenu(this, 480, 350, [
      { label: 'REPLAY THE SUBURBS', action: () => this.scene.start('Mission') },
      { label: 'TITLE SCREEN', action: () => this.scene.start('Title') },
    ]);
  }
}
