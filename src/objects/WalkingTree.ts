import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';
import type { MobDef } from '../levels/suburbs';
import { burst, chips } from '../systems/effects';
import { sfx } from '../systems/sfx';

type TreeMode = 'walk' | 'windup' | 'swipe';

/** Walking Christmas tree: slow and tough, with a long telegraphed branch swipe. */
export class WalkingTree extends Enemy {
  private mode: TreeMode = 'walk';
  private modeUntil = 0;
  private nextAttack = 0;
  private dir = -1;
  private readonly minX: number;
  private readonly maxX: number;

  constructor(scene: GameScene, def: MobDef) {
    super(scene, def.x, def.y - 15 * def.scale, 'wtree_walk0', Math.round(TUNING.wtree.health * def.scale / 5) * 5);
    if (!scene.anims.exists('wtree_walk')) {
      scene.anims.create({ key: 'wtree_walk', frames: [{ key: 'wtree_walk0' }, { key: 'wtree_walk1' }], frameRate: 4, repeat: -1 });
    }
    this.minX = def.minX;
    this.maxX = def.maxX;
    this.contactDamage = TUNING.wtree.contact;
    this.setScale(def.scale / ART).setDepth(14);
    this.body.setSize(14 * ART, 26 * ART).setOffset(8 * ART, 4 * ART);
    this.play('wtree_walk');
  }

  /** Too heavy to be knocked far. */
  takeHit(dmg: number, fromX: number, knockback = true): boolean {
    const dead = super.takeHit(dmg, fromX, knockback);
    if (!dead && knockback) this.setVelocity(this.body.velocity.x * 0.3, -40);
    return dead;
  }

  protected defeat(): void {
    chips(this.scene, this.x, this.y, [0x2b8a3e, 0x40c057, 0xe03131, 0xffd43b, 0x74c0fc]);
    burst(this.scene, this.x, this.y, this.sz);
    super.defeat();
  }

  protected defeatSound(): void {
    sfx.treeDie();
  }

  tick(time: number): void {
    if (!this.alive || time < this.stunUntil) return;
    const p = this.scene.player;
    const dx = p.x - this.x;
    const reach = 16 * this.sz + 8;
    const sameLevel = Math.abs(p.body.bottom - this.body.bottom) < 20 * this.sz;
    switch (this.mode) {
      case 'walk':
        if (this.x < this.minX) this.dir = 1;
        else if (this.x > this.maxX) this.dir = -1;
        if (!p.dead && sameLevel && Math.abs(dx) < 90) this.dir = Math.sign(dx) || this.dir;
        this.setVelocityX(this.dir * TUNING.wtree.speed);
        this.setFlipX(this.dir < 0);
        if (!p.dead && sameLevel && Math.abs(dx) < reach && time >= this.nextAttack) {
          this.mode = 'windup';
          this.modeUntil = time + 620;
          this.setVelocityX(0);
          this.stop();
          this.setTexture('wtree_windup');
          sfx.treeGrowl();
        }
        break;
      case 'windup':
        this.setVelocityX(0);
        this.setTint(Math.floor(time / 80) % 2 ? 0xffa8a8 : 0xffffff);
        if (time >= this.modeUntil) {
          this.clearTint();
          this.mode = 'swipe';
          this.modeUntil = time + 260;
          this.setTexture('wtree_swipe');
          const w = 18 * this.sz;
          const rect = new Phaser.Geom.Rectangle(this.dir > 0 ? this.x : this.x - w, this.body.top, w, this.body.height);
          this.scene.enemyAttack(rect, TUNING.wtree.swipe, this.x);
        }
        break;
      case 'swipe':
        if (time >= this.modeUntil) {
          this.mode = 'walk';
          this.nextAttack = time + 1200;
          this.play('wtree_walk');
        }
        break;
    }
  }
}
