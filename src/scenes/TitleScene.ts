import Phaser from 'phaser';
import { version } from '../../package.json';
import { GameState } from '../systems/GameState';
import { furthestLevel } from '../levels';
import { ART } from '../config';
import { IS_IOS, IS_STANDALONE, IS_TOUCH } from '../systems/touch';
import { backdrop, createMenu, label, MenuItem, uiCam } from './menu';

export class TitleScene extends Phaser.Scene {
  private get continueLevel(): string {
    return furthestLevel(GameState.save.unlockedLevel);
  }

  constructor() {
    super('Title');
  }

  create(): void {
    uiCam(this);
    backdrop(this);
    label(this, 480, 70, 'THE WAR ON', 32, '#e03131');
    label(this, 480, 116, 'CHRISTMAS', 48, '#51cf66');
    label(
      this,
      480,
      182,
      'You are a very angry atheist. Maybe even antifa. Who knows?\nYour mission: destroy Christmas for all of the believers!',
      10,
      '#e9ecef',
    );

    const ground = 540 - 30;
    this.add.sprite(230, ground, 'p_idle0').setScale(5 / ART).setOrigin(0.5, 1).play('p_idle');
    this.add.image(740, ground, 'beacon_idle').setScale(3 / ART).setOrigin(0.5, 1).setFlipX(true);
    this.add.sprite(640, ground, 'elf0_walk0').setScale(3 / ART).setOrigin(0.5, 1).setFlipX(true).play('elf0_walk');

    const items: MenuItem[] = [];
    const hasSave = GameState.hasSave();
    if (hasSave) {
      items.push({
        label: 'CONTINUE',
        action: () => this.go(GameState.save.cleared.includes(this.continueLevel) ? 'Continue' : 'Mission'),
      });
    }
    items.push({
      label: 'NEW GAME',
      action: () => {
        GameState.reset();
        this.go('Mission');
      },
    });
    createMenu(this, 480, 230, items, 34);

    if (IS_TOUCH) {
      label(
        this,
        480,
        335,
        'LEFT STICK: MOVE (PUSH UP/DOWN TO AIM)   JUMP   PUNCH (IN AIR = STOMP)\n' +
          'FIRE POWER (AIMS AT THE NEAREST ENEMY AHEAD)   SWITCH POWER   ❚❚ PAUSE   ♪ MUTE',
        8,
        '#e9ecef',
      );
      if (IS_IOS && !IS_STANDALONE) {
        label(this, 480, 380, 'For fullscreen on iPhone: tap Share, then "Add to Home Screen"', 8, '#ffd43b');
      }
    } else label(
      this,
      480,
      335,
      'MOVE A/D   JUMP W/SPACE   PUNCH J/L-CLICK (IN AIR = STOMP)\n' +
        'FIRE POWER K/R-CLICK (AIM WITH MOUSE)   SWITCH Q   PAUSE ESC   MUTE M\n' +
        'GAMEPAD: STICK MOVE  A JUMP  X PUNCH  RT FIRE  R-STICK AIM  Y SWITCH  START PAUSE',
      8,
      '#e9ecef',
    );

    const build = import.meta.env.VITE_BUILD_NUMBER;
    label(this, 950, 530, `v${version} ${build ? `build ${build}` : 'dev'}`, 8, '#adb5bd').setOrigin(1, 1);
  }

  private go(scene: string): void {
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () =>
      this.scene.start(scene, scene === 'Continue' ? { replay: true, level: this.continueLevel } : { level: this.continueLevel }),
    );
  }
}
