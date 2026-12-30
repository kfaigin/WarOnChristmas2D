import Phaser from 'phaser';
import { IS_TOUCH } from '../systems/touch';
import { label, uiCam } from './menu';

/** Freezes the game the first time the player becomes the giant monkey and explains it. */
export class MonkeyIntroScene extends Phaser.Scene {
  constructor() {
    super('MonkeyIntro');
  }

  create(): void {
    uiCam(this);
    this.add.rectangle(480, 270, 960, 540, 0x05070f, 0.6).setDepth(50);
    const title = label(this, 480, 200, "Darwin's theory of evolution activated!", 26, '#ffd43b');
    label(
      this,
      480,
      300,
      "You descended from monkeys. Now you're a big one.\nDestroy things by just running into them. Like monkeys do.",
      13,
      '#ffffff',
    ).setLineSpacing(10);
    this.tweens.add({ targets: title, scale: { from: 0.6, to: 1 }, duration: 350, ease: 'Back.Out' });
    const prompt = label(this, 480, 375, IS_TOUCH ? '<Tap to continue>' : '<Press any key to continue>', 10, '#ffffff').setAlpha(0);

    let done = false;
    const go = () => {
      if (done || prompt.alpha === 0) return;
      done = true;
      this.scene.resume('Game');
      this.scene.get('Game').cameras.main.shake(300, 0.005);
      this.scene.stop();
    };
    // Short grace period so keys already being mashed don't dismiss it unseen.
    this.time.delayedCall(800, () => {
      prompt.setAlpha(1);
      this.tweens.add({ targets: prompt, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
    });
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => !e.repeat && go());
    this.input.on('pointerdown', go);
    this.input.gamepad?.on('down', go);
  }
}
