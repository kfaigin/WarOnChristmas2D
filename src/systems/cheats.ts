import Phaser from 'phaser';
import { LEVEL_IDS } from '../levels';
import type { GameScene } from '../scenes/GameScene';

/**
 * Debug shortcuts (spaces optional):
 * - "L L <n>" jumps straight into level n from any screen.
 * - "B O S S" in a level meets the decor quota, collects everything and drops you at the arena gate.
 */
export function initCheats(game: Phaser.Game): void {
  let typed = '';
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.key === ' ' || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'boss') {
      typed = '';
      const g = game.scene.getScene('Game') as GameScene;
      if (!g.sys.isActive() && !g.sys.isPaused()) return;
      for (const k of ['Pause', 'Announce']) if (game.scene.isActive(k)) game.scene.stop(k);
      if (g.sys.isPaused()) game.scene.resume('Game');
      g.debugReadyBoss();
      return;
    }
    const m = /ll(\d)$/.exec(typed);
    if (!m) return;
    const level = LEVEL_IDS[Number(m[1]) - 1];
    if (!level || game.scene.isActive('Boot')) return;
    typed = '';
    for (const s of game.scene.getScenes(false)) if (s.scene.key !== 'Game') s.scene.stop();
    game.scene.start('Game', { level });
  });
}
