import Phaser from 'phaser';
import '@fontsource/fredoka/600.css';
import '@fontsource/lobster/400.css';
import { GAME_H, GAME_W, TUNING } from './config';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { HudScene } from './scenes/HudScene';
import { PauseScene } from './scenes/PauseScene';
import { ContinueScene } from './scenes/ContinueScene';
import { MissionScene } from './scenes/MissionScene';
import { AnnounceScene } from './scenes/AnnounceScene';
import { initTouch } from './systems/touch';
import { initCheats } from './systems/cheats';

async function start(): Promise<void> {
  initTouch();
  try {
    await Promise.all([document.fonts.load('600 16px "Fredoka"'), document.fonts.load('16px "Lobster"')]);
  } catch {
    /* fall back to monospace */
  }
  const debug = new URLSearchParams(location.search).has('debug');
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_W,
    height: GAME_H,
    backgroundColor: '#05070f',
    antialias: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { gamepad: true },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: TUNING.gravity }, debug },
    },
    scene: [BootScene, TitleScene, GameScene, HudScene, PauseScene, ContinueScene, MissionScene, AnnounceScene],
  });
  initCheats(game);
  if (debug) (window as unknown as { game: Phaser.Game }).game = game;
}

void start();
