import Phaser from 'phaser';
import { LEVEL_IDS } from '../levels';

/** Debug shortcut: typing "L L <n>" (spaces optional) jumps straight into level n from any screen. */
export function initCheats(game: Phaser.Game): void {
  let typed = '';
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.key === ' ' || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-3);
    const m = /^ll(\d)$/.exec(typed);
    if (!m) return;
    const level = LEVEL_IDS[Number(m[1]) - 1];
    if (!level || game.scene.isActive('Boot')) return;
    typed = '';
    for (const s of game.scene.getScenes(false)) if (s.scene.key !== 'Game') s.scene.stop();
    game.scene.start('Game', { level });
  });
}
