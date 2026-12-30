import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';
import type { MobDef } from '../levels/suburbs';
import { glitter } from '../systems/effects';
import { sfx } from '../systems/sfx';

type FairyMode = 'hover' | 'windup' | 'dive' | 'return';

/** Sugarplum fairy: hovers on a sine path, then swoops at the player and flutters back up. */
export class Fairy extends Enemy {
  private mode: FairyMode = 'hover';
  private modeUntil = 0;
  private nextDive = 0;
  private dir = 1;
  private readonly baseY: number;
  private readonly minX: number;
  private readonly maxX: number;
  private readonly phase = Math.random() * Math.PI * 2;

  constructor(scene: GameScene, def: MobDef) {
    super(scene, def.x, def.y, 'fairy_fly0', TUNING.fairy.health);
    if (!scene.anims.exists('fairy_fly')) {
      scene.anims.create({ key: 'fairy_fly', frames: [{ key: 'fairy_fly0' }, { key: 'fairy_fly1' }], frameRate: 10, repeat: -1 });
    }
    this.baseY = def.y;
    this.minX = def.minX;
    this.maxX = def.maxX;
    this.contactDamage = TUNING.fairy.contact;
    this.setScale(def.scale / ART).setDepth(15);
    this.body.setAllowGravity(false).setSize(10 * ART, 12 * ART).setOffset(6 * ART, 4 * ART);
    this.body.checkCollision.none = true;
    this.play('fairy_fly');
  }

  protected defeat(): void {
    glitter(this.scene, this.x, this.y, this.displayHeight * 1.5);
    super.defeat();
  }

  protected defeatSound(): void {
    sfx.fairyDie();
  }

  tick(time: number): void {
    if (!this.alive) return;
    if (time < this.stunUntil) {
      this.setVelocity(this.body.velocity.x * 0.9, this.body.velocity.y * 0.9);
      return;
    }
    const p = this.scene.player;
    const dx = p.x - this.x;
    switch (this.mode) {
      case 'hover': {
        if (this.x < this.minX) this.dir = 1;
        else if (this.x > this.maxX) this.dir = -1;
        const ty = this.baseY + Math.sin(time / 420 + this.phase) * 10;
        this.setVelocity(this.dir * TUNING.fairy.speed, (ty - this.y) * 4);
        this.setFlipX(this.dir < 0);
        if (!p.dead && time >= this.nextDive && Math.abs(dx) < 120 && p.y > this.y + 10) {
          this.mode = 'windup';
          this.modeUntil = time + 450;
          this.setVelocity(0, -30);
          this.setFlipX(dx < 0);
          this.stop();
          this.setTexture('fairy_windup');
        }
        break;
      }
      case 'windup':
        this.setTint(Math.floor(time / 70) % 2 ? 0xffc9ff : 0xffffff);
        if (time >= this.modeUntil) {
          this.clearTint();
          this.mode = 'dive';
          this.modeUntil = time + 900;
          this.setTexture('fairy_dive');
          sfx.fairySwoop();
          const v = new Phaser.Math.Vector2(p.x - this.x, p.body.center.y - this.y).normalize().scale(TUNING.fairy.dive);
          this.setVelocity(v.x, v.y);
          this.setFlipX(v.x < 0);
        }
        break;
      case 'dive':
        if (time >= this.modeUntil || this.y > this.scene.level.groundY - 8) {
          this.mode = 'return';
          this.play('fairy_fly');
        }
        break;
      case 'return':
        this.setVelocity(Phaser.Math.Clamp((Phaser.Math.Clamp(this.x, this.minX, this.maxX) - this.x) * 2, -60, 60), -90);
        if (this.y <= this.baseY) {
          this.mode = 'hover';
          this.nextDive = time + Phaser.Math.Between(1400, 2400);
        }
        break;
    }
  }
}
