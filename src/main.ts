import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import { GAME_H, GAME_W, TUNING } from './config';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { HudScene } from './scenes/HudScene';
import { PauseScene } from './scenes/PauseScene';
import { ContinueScene } from './scenes/ContinueScene';

async function start(): Promise<void> {
  try {
    await document.fonts.load('16px "Press Start 2P"');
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
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { gamepad: true },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: TUNING.gravity }, debug },
    },
    scene: [BootScene, TitleScene, GameScene, HudScene, PauseScene, ContinueScene],
  });
  if (debug) (window as unknown as { game: Phaser.Game }).game = game;
}

void start();
