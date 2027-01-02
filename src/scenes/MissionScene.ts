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
  townsquare: {
    title: 'Mission 2: Town Square',
    story:
      'Every December the whole town crowds into the square to skate, sip cocoa, shop for gifts and gawk at the giant civic tree. Nerds. ' +
      'Tonight pop superstar Maria Candy headlines the holiday concert on the bandstand. The show must not go on.',
    goal: 'Destroy Christmas in Town Square!',
    objectives: ['Destroy 80% of All Christmas Decorations', 'Find All 5 Collectibles', 'Defeat Maria Candy!'],
  },
  mall: {
    title: 'Mission 3: The Mall',
    story:
      'Three floors of consumerism, a food court and a fake-snow throne where Santa himself takes requests for more stuff. ' +
      'The shoppers are fighting over parking spots and the staff are armed with cash. Time to close this place for the holidays.',
    goal: 'Destroy Christmas at the Mall!',
    objectives: ['Destroy 80% of All Christmas Decorations', 'Find All 5 Collectibles', 'Defeat Santa Claus!'],
  },
};

/** Title card shown before each level; waits for any key, click or gamepad button. */
export class MissionScene extends Phaser.Scene {
  private level = 'suburbs';

  constructor() {
    super('Mission');
  }

  create(data: { level?: string }): void {
    this.level = data?.level && MISSIONS[data.level] ? data.level : 'suburbs';
    const m = MISSIONS[this.level];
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
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { level: this.level }));
    };
    // Ignore auto-repeat so the key held from the title menu can't skip the card.
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => !e.repeat && go());
    this.input.on('pointerdown', go);
    this.input.gamepad?.on('down', go);
  }
}
