import Phaser from 'phaser';
import { sfx } from '../systems/sfx';
import { IS_TOUCH } from '../systems/touch';
import { label, uiCam } from './menu';

export interface Announcement {
  title: string;
  body: string;
  /** Small controls hint under the body. */
  hint?: string;
  /** Shake the game camera when play resumes. */
  shake?: boolean;
  /** Starts (true) and stops (false) a sound that plays only while the message is up. */
  sound?: (on: boolean) => void;
  /** Runs as play resumes. */
  onClose?: () => void;
}

export const MONKEY_INTRO: Announcement = {
  title: "Darwin's theory of evolution activated!",
  body: "You descended from monkeys. Now you're a big one.\nDestroy things by just running into them. Like monkeys do.",
  shake: true,
};

export const MENORAH_INTRO: Announcement = {
  title: 'Chanukah Menorah!',
  body: 'You now have the traditional Chanukah power of\nshooting candles at your enemies!\nLatkes not included.',
  hint: IS_TOUCH ? 'Fire: the FIRE button' : 'Fire: K / Right-click / RT',
  sound: sfx.menorahSong,
};

export const MUHINDI_INTRO: Announcement = {
  title: 'Kwanzaa Muhindi!',
  body: 'You now have Kwanzaa Muhindi powers.\nFeel free to pause the game and Google this.',
  hint: IS_TOUCH ? 'Throw corn grenades: FIRE   Switch powers: SWITCH' : 'Throw corn grenades: K / Right-click / RT   Switch powers: Q / Y',
};

export const HAMMER_INTRO: Announcement = {
  title: 'The Hammer and Sickle!',
  body: 'Seize the means of destruction, comrade!\nThrow it and it flies back to you,\nsmashing everything on the way out AND on the way back.',
  hint: IS_TOUCH ? 'Throw: FIRE   Switch powers: SWITCH' : 'Throw: K / Right-click / RT   Switch powers: Q / Y',
};

/** Freezes the paused Game scene behind a big message until any key, click, tap or gamepad button. */
export class AnnounceScene extends Phaser.Scene {
  constructor() {
    super('Announce');
  }

  create(a: Announcement): void {
    uiCam(this);
    if (a.sound) {
      a.sound(true);
      this.events.once('shutdown', () => a.sound!(false));
    }
    this.add.rectangle(480, 270, 960, 540, 0x05070f, 0.6).setDepth(50);
    const title = label(this, 480, 200, a.title, 26, '#ffd43b');
    label(this, 480, 300, a.body, 13, '#ffffff').setLineSpacing(10);
    if (a.hint) label(this, 480, 350, a.hint, 9, '#ffd43b');
    this.tweens.add({ targets: title, scale: { from: 0.6, to: 1 }, duration: 350, ease: 'Back.Out' });
    const prompt = label(this, 480, a.hint ? 395 : 375, IS_TOUCH ? '<Tap to continue>' : '<Press any key to continue>', 10, '#ffffff').setAlpha(0);

    let done = false;
    const go = () => {
      if (done || prompt.alpha === 0) return;
      done = true;
      this.scene.resume('Game');
      a.onClose?.();
      if (a.shake) this.scene.get('Game').cameras.main.shake(300, 0.005);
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
