import { TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';

/** Small reindeer summoned by Beacon; runs across the arena and leaves. */
export class Reindeer extends Enemy {
  private dir: number;
  private expires: number;

  constructor(scene: GameScene, x: number, y: number, dir: number) {
    super(scene, x, y, 'deer_0', TUNING.reindeer.health);
    this.dir = dir;
    this.contactDamage = TUNING.reindeer.contact;
    this.body.setSize(16, 10).setOffset(2, 4);
    this.setFlipX(dir < 0);
    this.setDepth(15);
    this.play('deer_run');
    this.expires = scene.time.now + 6000;
  }

  tick(time: number): void {
    if (!this.alive) return;
    if (time > this.expires) {
      this.alive = false;
      this.disableBody(true, true);
      return;
    }
    if (time < this.stunUntil) return;
    this.setVelocityX(this.dir * TUNING.reindeer.speed);
    if (this.body.blocked.left || this.body.blocked.right) {
      this.dir *= -1;
      this.setFlipX(this.dir < 0);
    }
  }
}
