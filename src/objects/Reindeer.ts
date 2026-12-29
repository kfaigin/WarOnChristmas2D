import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';

/** Small reindeer summoned by Beacon; runs across the arena, takes off after a player up on a platform, then leaves. */
export class Reindeer extends Enemy {
  private dir: number;
  private expires: number;
  private flying = false;

  constructor(scene: GameScene, x: number, y: number, dir: number) {
    super(scene, x, y, 'deer_0', TUNING.reindeer.health);
    this.dir = dir;
    this.contactDamage = TUNING.reindeer.contact;
    this.body.setSize(16 * ART, 10 * ART).setOffset(4 * ART, 4 * ART);
    this.setFlipX(dir < 0);
    this.setDepth(15);
    this.play('deer_run');
    this.expires = scene.time.now + TUNING.reindeer.lifeMs;
  }

  tick(time: number): void {
    if (!this.alive) return;
    if (time > this.expires) {
      this.alive = false;
      this.disableBody(true, true);
      return;
    }
    if (time < this.stunUntil) return;
    const p = this.scene.player;
    if (!this.flying && !p.dead && p.body.bottom < this.body.bottom - 20) {
      this.flying = true;
      this.body.setAllowGravity(false);
      this.play('deer_fly');
    }
    if (this.flying) {
      const dx = p.x - this.x;
      const dy = p.y - this.y;
      const len = Math.hypot(dx, dy) || 1;
      this.setVelocity((dx / len) * TUNING.reindeer.flySpeed, (dy / len) * TUNING.reindeer.flySpeed);
      if (Math.abs(dx) > 2) {
        this.dir = Math.sign(dx);
        this.setFlipX(this.dir < 0);
      }
      return;
    }
    this.setVelocityX(this.dir * TUNING.reindeer.speed);
    if (this.body.blocked.left || this.body.blocked.right) {
      this.dir *= -1;
      this.setFlipX(this.dir < 0);
    }
  }
}
