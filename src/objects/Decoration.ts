import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { PROP_SIZE, PropKind } from '../art/props';
import { chips } from '../systems/effects';
import { sfx } from '../systems/sfx';
import type { PropDef } from '../levels/suburbs';

export class Decoration extends Phaser.GameObjects.Image {
  readonly id: string;
  readonly kind: PropKind;
  readonly size: 'small' | 'medium' | 'large';
  readonly value: number;
  readonly reveals?: string;
  hp: number;
  broken = false;

  constructor(scene: Phaser.Scene, def: PropDef) {
    super(scene, def.x, def.y, `prop_${def.kind}`);
    this.id = def.id;
    this.kind = def.kind;
    this.size = PROP_SIZE[def.kind];
    this.value = TUNING.prop[this.size].value;
    this.hp = TUNING.prop[this.size].hp;
    this.reveals = def.reveals;
    this.setOrigin(0.5, 1).setDepth(8).setScale(1 / ART);
    scene.add.existing(this);
  }

  /** Punch breaks small/medium props; large props need a stomp or several punches. Returns true if it broke. */
  hit(dmg: number, heavy: boolean): boolean {
    if (this.broken) return false;
    if (heavy || this.size !== 'large') this.hp = 0;
    else this.hp -= dmg;
    if (this.hp <= 0) {
      this.broken = true;
      this.setTexture(`prop_${this.kind}_broken`);
      chips(this.scene, this.x, this.y - this.displayHeight / 2);
      if (this.kind === 'lights') sfx.breakGlass();
      else if (this.kind === 'candles') sfx.breakCandles();
      else sfx.breakProp();
      return true;
    }
    sfx.hit();
    this.scene.tweens.add({ targets: this, x: this.x + 1, duration: 40, yoyo: true, repeat: 2 });
    return false;
  }
}
