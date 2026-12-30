import Phaser from 'phaser';
import { sfx } from '../systems/sfx';
import { IS_TOUCH, requestLandscape } from '../systems/touch';
import { backdrop, label, uiCam } from './menu';

interface Mission {
  title: string;
  story: string;
  goal: string;
  objectives: string[];
}

const MISSIONS: Record<string, Mission> = {
  suburbs: {
    title: 'Mission 1: The Suburbs',
    story:
      'The upper-middle class normals live in the suburbs, go to their normal jobs and live their normal lives. ' +
      "The only thing they look forward to is Christmas. Not for long. That's where you come in.",
    goal: 'Destroy Christmas in the suburbs!',
    objectives: ['Destroy 80% of All Christmas Decorations', 'Find All 5 Collectibles', 'Defeat Beacon!'],
  },
};

/** Title card shown before each level; waits for any key, click or gamepad button. */
export class MissionScene extends Phaser.Scene {
  constructor() {
    super('Mission');
  }

  create(data: { level?: string }): void {
    const m = MISSIONS[data?.level ?? 'suburbs'] ?? MISSIONS.suburbs;
    uiCam(this);
    backdrop(this);
    this.add.rectangle(480, 270, 960, 540, 0x05070f, 0.65).setDepth(50);
    this.cameras.main.fadeIn(400);

    label(this, 480, 90, m.title, 28, '#ffd43b');
    label(this, 480, 190, m.story, 12, '#e9ecef').setWordWrapWidth(700);
    label(this, 480, 280, m.goal, 18, '#ff6b6b');
    label(this, 480, 360, m.objectives.map((o) => `- ${o}`).join('\n'), 12, '#ffffff')
      .setAlign('left')
      .setLineSpacing(8);
    const prompt = label(this, 480, 465, IS_TOUCH ? '<Tap to continue>' : '<Press any key to continue>', 10, '#ffffff');
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });

    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      sfx.unlock();
      sfx.pickup();
      requestLandscape();
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game'));
    };
    // Ignore auto-repeat so the key held from the title menu can't skip the card.
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => !e.repeat && go());
    this.input.on('pointerdown', go);
    this.input.gamepad?.on('down', go);
  }
}
