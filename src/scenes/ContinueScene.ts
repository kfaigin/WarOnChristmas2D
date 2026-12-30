import Phaser from 'phaser';
import { LEVEL_IDS, LEVEL_NAMES } from '../levels';
import { GameState } from '../systems/GameState';
import { backdrop, createMenu, label, MenuItem, uiCam } from './menu';

interface Stats {
  percent?: number;
  seconds?: number;
  collected?: number;
  total?: number;
  replay?: boolean;
  level?: string;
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
    const id = stats?.level ?? 'suburbs';
    label(this, 480, 70, LEVEL_NAMES[id] ?? 'THE SUBURBS', 24, '#ffffff');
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
    const next = LEVEL_IDS[LEVEL_IDS.indexOf(id as (typeof LEVEL_IDS)[number]) + 1];
    const items: MenuItem[] = [];
    if (next && GameState.save.unlockedLevel > LEVEL_IDS.indexOf(next)) {
      label(this, 480, 250, `NEXT: ${LEVEL_NAMES[next]}`, 16, '#ffd43b');
      items.push({ label: `PLAY ${LEVEL_NAMES[next]}`, action: () => this.scene.start('Mission', { level: next }) });
    } else if (!next) {
      label(this, 480, 250, 'NEXT: THE SHOPPING MALL', 16, '#ffd43b');
      label(this, 480, 280, 'Under construction. Coming in a future build.', 8, '#adb5bd');
    }
    for (const lid of LEVEL_IDS) {
      if (GameState.save.cleared.includes(lid) || lid === id) {
        items.push({ label: `REPLAY ${LEVEL_NAMES[lid]}`, action: () => this.scene.start('Mission', { level: lid }) });
      }
    }
    items.push({ label: 'TITLE SCREEN', action: () => this.scene.start('Title') });
    createMenu(this, 480, 330, items);

  }
}
