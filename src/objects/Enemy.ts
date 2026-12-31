import Phaser from 'phaser';
import { ART } from '../config';
import { burst, HealthPop } from '../systems/effects';
import { sfx } from '../systems/sfx';
import type { GameScene } from '../scenes/GameScene';

export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare scene: GameScene;
  declare body: Phaser.Physics.Arcade.Body;
  health: number;
  maxHealth: number;
  alive = true;
  contactDamage = 5;
  stunUntil = 0;
  isBoss = false;
  /** Spawned by a boss; removed when the fight ends. */
  summoned = false;
  private healthPop?: HealthPop;

  constructor(scene: GameScene, x: number, y: number, texture: string, health: number) {
    super(scene, x, y, texture);
    this.health = health;
    this.maxHealth = health;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setScale(1 / ART);
  }

  /** Size relative to the base art. */
  get sz(): number {
    return this.scaleX * ART;
  }

  /** Returns true if this hit defeated the enemy. */
  takeHit(dmg: number, fromX: number, knockback = true): boolean {
    if (!this.alive) return false;
    const before = this.health;
    this.health -= dmg;
    if (!this.isBoss) (this.healthPop ??= new HealthPop(this.scene, this)).show(before, this.health, this.maxHealth);
    sfx.hit();
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.alive && this.clearTint());
    if (knockback && !this.isBoss) {
      const dir = Math.sign(this.x - fromX) || 1;
      this.setVelocity(dir * 110, -120);
      this.stunUntil = this.scene.time.now + 260;
    }
    if (this.health <= 0) {
      this.defeat();
      return true;
    }
    return false;
  }

  protected defeat(): void {
    this.alive = false;
    burst(this.scene, this.x, this.y, this.isBoss ? 3 : Math.max(0.8, this.sz));
    this.defeatSound();
    this.disableBody(true, true);
  }

  protected defeatSound(): void {
    sfx.burst();
  }

  abstract tick(time: number, delta: number): void;
}
