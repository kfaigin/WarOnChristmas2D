import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';
import type { MobDef } from '../levels/suburbs';
import { sfx } from '../systems/sfx';

/** Shared walk-and-turn patrol on one floor; mall mobs only notice a player on their own floor. */
abstract class MallMob extends Enemy {
  protected dir = Math.random() > 0.5 ? 1 : -1;
  protected readonly minX: number;
  protected readonly maxX: number;
  protected readonly floorY: number;
  protected busyUntil = 0;
  protected nextAttack = 0;

  constructor(scene: GameScene, def: MobDef, tex: string, hp: number, bw: number, bh: number, fw: number, fh: number) {
    super(scene, def.x, def.y - fh / 2, tex, hp);
    this.minX = def.minX;
    this.maxX = def.maxX;
    this.floorY = def.y;
    this.setDepth(15);
    this.body.setSize(bw * ART, bh * ART).setOffset(((fw - bw) / 2) * ART, (fh - bh - 0.5) * ART);
  }

  /** Player is on this floor, within range px horizontally. */
  protected sees(range: number): boolean {
    const p = this.scene.player;
    return !p.dead && !p.riding && Math.abs(p.body.bottom - this.body.bottom) < 24 && Math.abs(p.x - this.x) < range;
  }

  protected patrol(speed: number): void {
    if (this.x < this.minX) this.dir = 1;
    else if (this.x > this.maxX) this.dir = -1;
    this.setVelocityX(this.dir * speed);
    this.setFlipX(this.dir < 0);
  }

  protected face(): number {
    const d = Math.sign(this.scene.player.x - this.x) || 1;
    this.setFlipX(d < 0);
    return d;
  }

  protected stunned(time: number): boolean {
    if (time < this.stunUntil) return true;
    if (this.body.blocked.down) this.setVelocityX(this.body.velocity.x * 0.8);
    return false;
  }
}

/** Throws dollar bills in a shallow arc. */
export class MallWorker extends MallMob {
  constructor(scene: GameScene, def: MobDef) {
    super(scene, def, 'worker_walk0', TUNING.worker.health, 8, 20, 26, 24);
    this.contactDamage = TUNING.worker.contact;
    if (!scene.anims.exists('worker_walk')) scene.anims.create({ key: 'worker_walk', frames: [{ key: 'worker_walk0' }, { key: 'worker_walk1' }], frameRate: 5, repeat: -1 });
    this.play('worker_walk');
  }

  tick(time: number): void {
    if (!this.alive || this.stunned(time)) return;
    if (time < this.busyUntil) return;
    if (this.sees(TUNING.worker.range) && time >= this.nextAttack) {
      const d = this.face();
      this.setVelocityX(0);
      this.stop();
      this.setTexture('worker_windup');
      this.busyUntil = time + 700;
      this.nextAttack = time + TUNING.worker.cooldown;
      this.scene.time.delayedCall(400, () => {
        if (!this.alive) return;
        this.setTexture('worker_throw');
        const p = this.scene.player;
        this.scene.throwBill(this.x + d * 8, this.body.top + 6, p.x, p.body.center.y);
        this.scene.time.delayedCall(300, () => this.alive && this.play('worker_walk'));
      });
      return;
    }
    if (!this.anims.isPlaying) this.play('worker_walk');
    this.patrol(TUNING.worker.speed);
  }
}

/** Hops about slowly and sprays a short perfume cloud at a nearby player. */
export class PerfumeBottle extends MallMob {
  constructor(scene: GameScene, def: MobDef) {
    super(scene, def, 'perfume_idle', TUNING.perfume.health, 10, 14, 20, 18);
    this.contactDamage = TUNING.perfume.contact;
  }

  tick(time: number): void {
    if (!this.alive || this.stunned(time)) return;
    if (time < this.busyUntil) return;
    const onGround = this.body.blocked.down;
    if (this.sees(TUNING.perfume.range + 30) && time >= this.nextAttack && onGround) {
      const d = this.face();
      this.setVelocityX(0);
      this.setTexture('perfume_windup');
      this.busyUntil = time + 1100;
      this.nextAttack = time + TUNING.perfume.cooldown;
      this.scene.time.delayedCall(450, () => {
        if (!this.alive) return;
        this.setTexture('perfume_spray');
        this.scene.perfumeCloud(this.x + d * 8, this.body.top + 5, d);
        this.scene.time.delayedCall(600, () => this.alive && this.setTexture('perfume_idle'));
      });
      return;
    }
    if (onGround) {
      this.setTexture('perfume_idle');
      if (Math.random() < 0.02) {
        if (this.x < this.minX) this.dir = 1;
        else if (this.x > this.maxX) this.dir = -1;
        this.setVelocity(this.dir * 40, -110);
        this.setFlipX(this.dir < 0);
      } else this.setVelocityX(0);
    } else this.setTexture('perfume_hop');
  }
}

/** Hops toward the player; contact hurts; one stomp kills it. */
export class CellPhone extends MallMob {
  constructor(scene: GameScene, def: MobDef) {
    super(scene, def, 'phone_crouch', TUNING.phone.health, 8, 11, 16, 16);
    this.contactDamage = TUNING.phone.contact;
  }

  tick(time: number): void {
    if (!this.alive || this.stunned(time)) return;
    if (this.body.blocked.down) {
      this.setVelocityX(0);
      this.setTexture(time < this.busyUntil - 250 ? 'phone_land' : 'phone_crouch');
      if (time >= this.busyUntil) {
        const chase = this.sees(160);
        const d = chase ? this.face() : (this.x < this.minX ? 1 : this.x > this.maxX ? -1 : this.dir);
        this.dir = d;
        this.setFlipX(d < 0);
        const x = Phaser.Math.Clamp(this.x, this.minX, this.maxX);
        const speed = chase ? TUNING.phone.hopSpeed : TUNING.phone.hopSpeed * 0.5;
        this.setVelocity(x === this.x || Math.sign(x - this.x) === d ? d * speed : 0, -TUNING.phone.hopVel * (chase ? 1 : 0.7));
        this.busyUntil = time + (chase ? 700 : 1300);
        if (chase) sfx.phoneHop();
      }
    } else this.setTexture(this.body.velocity.y < 0 ? 'phone_up' : 'phone_air');
  }

  takeHit(dmg: number, fromX: number, knockback = true): boolean {
    return super.takeHit(this.scene.player.stomping || this.scene.player.body.velocity.y > 0 && this.scene.player.body.bottom <= this.body.top + 4 ? this.health : dmg, fromX, knockback);
  }
}

/** Mall cop on a Segway: patrols, then charges along the floor when he spots the player. Dizzy after a charge. */
export class MallCop extends MallMob {
  private mode: 'patrol' | 'rev' | 'charge' | 'dizzy' = 'patrol';
  constructor(scene: GameScene, def: MobDef) {
    super(scene, def, 'cop_ride0', TUNING.cop.health, 14, 26, 36, 30);
    this.contactDamage = TUNING.cop.contact;
    if (!scene.anims.exists('cop_ride')) scene.anims.create({ key: 'cop_ride', frames: [{ key: 'cop_ride0' }, { key: 'cop_ride1' }], frameRate: 4, repeat: -1 });
    this.play('cop_ride');
  }

  takeHit(dmg: number, fromX: number, knockback = true): boolean {
    return super.takeHit(dmg, fromX, knockback && this.mode === 'dizzy');
  }

  tick(time: number): void {
    if (!this.alive || this.stunned(time)) return;
    const C = TUNING.cop;
    switch (this.mode) {
      case 'patrol':
        this.contactDamage = C.contact;
        if (!this.anims.isPlaying) this.play('cop_ride');
        this.patrol(C.speed);
        if (time >= this.nextAttack && this.sees(C.range)) {
          this.mode = 'rev';
          this.busyUntil = time + 600;
          this.dir = this.face();
          this.setVelocityX(0);
          this.stop();
          this.setTexture('cop_charge');
          sfx.segway();
        }
        break;
      case 'rev':
        this.setTint(Math.floor(time / 80) % 2 ? 0xffc9c9 : 0xffffff);
        if (time >= this.busyUntil) {
          this.clearTint();
          this.mode = 'charge';
          this.busyUntil = time + 1600;
        }
        break;
      case 'charge':
        this.contactDamage = C.charge;
        this.setVelocityX(this.dir * C.chargeSpeed);
        if (time >= this.busyUntil || this.body.blocked.left || this.body.blocked.right || this.x < this.minX - 40 || this.x > this.maxX + 40) {
          this.mode = 'dizzy';
          this.busyUntil = time + 1400;
          this.setVelocityX(0);
          this.setTexture('cop_dizzy');
        }
        break;
      case 'dizzy':
        this.contactDamage = 0;
        if (time >= this.busyUntil) {
          this.mode = 'patrol';
          this.nextAttack = time + 1500;
        }
        break;
    }
  }
}

/** Kiosk hawker: rushes a short way out from the kiosk and grabs the player, holding them in place for a moment. */
export class KioskHawker extends MallMob {
  private home: number;
  constructor(scene: GameScene, def: MobDef) {
    super(scene, def, 'hawker_idle', TUNING.hawker.health, 8, 20, 26, 24);
    this.home = def.x;
    this.contactDamage = TUNING.hawker.contact;
    if (!scene.anims.exists('hawker_walk')) scene.anims.create({ key: 'hawker_walk', frames: [{ key: 'hawker_walk0' }, { key: 'hawker_walk1' }], frameRate: 7, repeat: -1 });
  }

  tick(time: number): void {
    if (!this.alive || this.stunned(time)) return;
    if (time < this.busyUntil) return;
    const H = TUNING.hawker;
    const p = this.scene.player;
    if (this.sees(H.range) && Math.abs(this.x - this.home) < H.leash) {
      const d = this.face();
      if (Math.abs(p.x - this.x) < 14 && time >= this.nextAttack) {
        this.setVelocityX(0);
        this.stop();
        this.setTexture('hawker_grab');
        this.nextAttack = time + H.cooldown;
        this.busyUntil = time + H.holdMs;
        if (this.scene.player.grab(H.holdMs, H.grab, this.x)) this.scene.events.emit('toast', 'FREE LOTION SAMPLE?', '#ffd43b', 1000);
        return;
      }
      if (!this.anims.isPlaying) this.play('hawker_walk');
      this.setVelocityX(d * H.speed);
      return;
    }
    if (Math.abs(this.x - this.home) > 4) {
      if (!this.anims.isPlaying) this.play('hawker_walk');
      this.dir = Math.sign(this.home - this.x);
      this.setFlipX(this.dir < 0);
      this.setVelocityX(this.dir * H.speed * 0.6);
    } else {
      this.stop();
      this.setTexture('hawker_idle');
      this.setVelocityX(0);
    }
  }
}

export function makeMallMob(scene: GameScene, def: MobDef): Enemy | null {
  switch (def.type) {
    case 'worker': return new MallWorker(scene, def);
    case 'perfume': return new PerfumeBottle(scene, def);
    case 'phone': return new CellPhone(scene, def);
    case 'cop': return new MallCop(scene, def);
    case 'hawker': return new KioskHawker(scene, def);
    default: return null;
  }
}
