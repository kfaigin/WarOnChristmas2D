import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import { burst } from '../systems/effects';
import { sfx } from '../systems/sfx';
import type { GameScene } from '../scenes/GameScene';

/** Length of the death scream; Beacon explodes when it ends. */
const SCREAM_MS = 1650;

type BossState =
  | 'dormant' | 'idle' | 'windupCharge' | 'charge' | 'stunned' | 'windupBeam' | 'beam' | 'call'
  | 'takeoff' | 'fly' | 'land' | 'buck' | 'dead';
type Attack = 'charge' | 'beam' | 'call' | 'fly';

/** Glowing-nose position per painted frame, in world units from the sprite centre (facing right). */
const NOSE: Record<string, [number, number]> = {
  beacon_idle: [14.5, -2.6],
  beacon_windup: [11.6, 11.3],
  beacon_beam: [14.1, -2.2],
  beacon_rear: [6.9, -12.2],
  beacon_run0: [17.3, 7.2],
  beacon_run1: [13.5, 6.7],
  beacon_fly0: [16.1, 5],
  beacon_fly1: [11.3, -4.9],
};

/** Beacon: an original lead reindeer whose nose is a searchlight. */
export class Beacon extends Enemy {
  state: BossState = 'dormant';
  private until = 0;
  private facing = -1;
  private step = 0;
  private beamAngle = 0;
  private stompImmuneUntil = 0;
  private beamGfx: Phaser.GameObjects.Graphics;
  private homeX: number;
  private homeY: number;
  private readonly pattern: Attack[] = ['charge', 'beam', 'fly', 'charge', 'call', 'fly'];

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'beacon_idle', TUNING.beacon.health);
    this.homeX = x;
    this.homeY = y;
    this.isBoss = true;
    this.contactDamage = TUNING.beacon.contact;
    this.body.setSize(38 * ART, 28 * ART).setOffset(9 * ART, 12 * ART);
    this.setCollideWorldBounds(true);
    this.setDepth(14);
    this.setFlipX(true);
    this.beamGfx = scene.add.graphics().setDepth(30);
    const silence = () => sfx.bells(false);
    scene.events.on('pause', silence);
    scene.events.once('shutdown', () => {
      scene.events.off('pause', silence);
      silence();
    });
  }

  get enraged(): boolean {
    return this.health < this.maxHealth / 2;
  }

  activate(): void {
    this.state = 'idle';
    this.until = this.scene.time.now + 1200;
    sfx.bossRoar();
    this.scene.cameras.main.shake(400, 0.006);
  }

  reset(): void {
    this.enableBody(true, this.homeX, this.homeY, true, true);
    this.alive = true;
    this.health = this.maxHealth;
    this.state = 'dormant';
    this.step = 0;
    this.clearTint();
    this.setAngle(0);
    this.setTexture('beacon_idle');
    this.setVelocity(0, 0);
    this.body.setAllowGravity(true);
    this.beamGfx.clear();
    sfx.bells(false);
  }

  /** Beacon only takes one stomp at a time; returns false if this stomp should glance off. */
  acceptStomp(): boolean {
    const now = this.scene.time.now;
    if (now < this.stompImmuneUntil) return false;
    this.stompImmuneUntil = now + TUNING.beacon.stompImmuneMs;
    return true;
  }

  /** After a stomp lands during a stun, Beacon rears up early and throws the player off. */
  afterStomp(): void {
    if (!this.alive || this.state !== 'stunned') return;
    const p = this.scene.player;
    const dir = Math.sign(p.x - this.x) || this.facing;
    this.state = 'buck';
    this.until = this.scene.time.now + 450;
    this.setAngle(0);
    this.face(dir);
    this.setTexture('beacon_rear');
    p.bucked(this.scene.towardArenaCenter(p.x));
    this.scene.cameras.main.shake(150, 0.005);
    sfx.bossRoar();
  }

  /** One-way platforms hold Beacon only when he drops onto them from above, never while flying. */
  canLandOn(plat: Phaser.Physics.Arcade.StaticBody): boolean {
    if (this.state === 'fly' || this.state === 'takeoff') return false;
    const b = this.body;
    return b.velocity.y >= 0 && b.prev.y + b.height <= plat.top + 2;
  }

  private nose(): Phaser.Math.Vector2 {
    const [dx, dy] = NOSE[this.texture.key] ?? NOSE.beacon_idle;
    return new Phaser.Math.Vector2(this.x + this.facing * dx, this.y + dy);
  }

  private face(dir: number): void {
    this.facing = dir;
    this.setFlipX(dir < 0);
  }

  private next(time: number): void {
    const atk = this.pattern[this.step % this.pattern.length];
    this.step++;
    const p = this.scene.player;
    this.face(Math.sign(p.x - this.x) || -1);
    this.anims.stop();
    if (atk === 'charge') {
      this.state = 'windupCharge';
      this.until = time + (this.enraged ? 600 : 850);
      this.setTexture('beacon_windup');
    } else if (atk === 'beam') {
      this.state = 'windupBeam';
      this.until = time + 750;
      this.setTexture('beacon_windup');
      const n = this.nose();
      const raw = Math.atan2(p.y - n.y, Math.abs(p.x - n.x));
      const perched = this.y < this.homeY - 10;
      this.beamAngle = Phaser.Math.Clamp(raw, -0.5, perched ? 0.6 : 0.15);
    } else if (atk === 'fly') {
      this.state = 'takeoff';
      this.until = time + (this.enraged ? 400 : 600);
      this.setTexture('beacon_rear');
      sfx.jump();
    } else {
      this.state = 'call';
      this.until = time + 700;
      this.setTexture('beacon_rear');
      sfx.bossRoar();
    }
  }

  private beamPoly(len: number, halfFar: number): Phaser.Geom.Polygon {
    const n = this.nose();
    const a = this.beamAngle;
    const dx = Math.cos(a) * this.facing;
    const dy = Math.sin(a);
    const px = -dy;
    const py = dx;
    const fx = n.x + dx * len;
    const fy = n.y + dy * len;
    return new Phaser.Geom.Polygon([
      n.x + px * 2, n.y + py * 2,
      fx + px * halfFar, fy + py * halfFar,
      fx - px * halfFar, fy - py * halfFar,
      n.x - px * 2, n.y - py * 2,
    ]);
  }

  tick(time: number): void {
    if (!this.alive || this.state === 'dormant') return;
    sfx.bells(this.state === 'fly' || this.state === 'land');
    const g = this.beamGfx;
    g.clear();
    switch (this.state) {
      case 'idle':
        this.setVelocityX(0);
        this.face(Math.sign(this.scene.player.x - this.x) || -1);
        this.setTexture('beacon_idle');
        if (time >= this.until) this.next(time);
        break;
      case 'windupCharge':
        this.setVelocityX(0);
        this.setX(this.x + (Math.floor(time / 50) % 2 ? 0.6 : -0.6));
        if (time >= this.until) {
          this.state = 'charge';
          this.play('beacon_run');
          this.setVelocityX(this.facing * TUNING.beacon.chargeSpeed * (this.enraged ? 1.2 : 1));
          this.contactDamage = TUNING.beacon.charge;
        }
        break;
      case 'charge': {
        const b = this.body;
        const arena = this.scene.level.arena;
        const hitWall =
          b.blocked.left || b.blocked.right || b.left <= arena.x1 + 13 || b.right >= arena.x2 - 1;
        if (hitWall) {
          this.anims.stop();
          this.setVelocityX(0);
          this.state = 'stunned';
          this.until = time + (this.enraged ? 1000 : 1400);
          this.contactDamage = TUNING.beacon.contact;
          this.setTexture('beacon_idle');
          this.setAngle(-this.facing * 8);
          this.scene.cameras.main.shake(250, 0.008);
          sfx.stomp();
          burst(this.scene, this.x + this.facing * 20, this.y - 10, 0.6);
        }
        break;
      }
      case 'buck':
        this.setVelocityX(0);
        if (time >= this.until) {
          this.state = 'idle';
          this.until = time + 350;
        }
        break;
      case 'stunned':
        this.setVelocityX(0);
        if (time >= this.until) {
          this.setAngle(0);
          this.state = 'idle';
          this.until = time + 500;
        }
        break;
      case 'windupBeam': {
        this.setVelocityX(0);
        if (Math.floor(time / 90) % 2) {
          const poly = this.beamPoly(520, 1);
          g.lineStyle(1, 0xfff3bf, 0.8).strokePoints(poly.points, true);
        }
        if (time >= this.until) {
          this.state = 'beam';
          this.until = time + 1100;
          this.setTexture('beacon_beam');
          sfx.beam();
        }
        break;
      }
      case 'beam': {
        this.setVelocityX(0);
        const outer = this.beamPoly(520, 18);
        const inner = this.beamPoly(520, 7);
        const flick = 0.35 + 0.1 * Math.sin(time / 30);
        g.fillStyle(0xfff3bf, flick).fillPoints(outer.points, true);
        g.fillStyle(0xffffff, 0.6).fillPoints(inner.points, true);
        const p = this.scene.player;
        const pts = [
          [p.x, p.body.top + 2],
          [p.x, p.body.center.y],
          [p.x, p.body.bottom - 2],
        ];
        if (pts.some(([x, y]) => Phaser.Geom.Polygon.Contains(outer, x, y))) {
          p.hurt(TUNING.beacon.beam, this.x);
        }
        if (time >= this.until) {
          this.state = 'idle';
          this.until = time + (this.enraged ? 500 : 900);
        }
        break;
      }
      case 'takeoff':
        this.setVelocityX(0);
        if (time >= this.until) {
          this.state = 'fly';
          this.until = time + TUNING.beacon.flyMs * (this.enraged ? 1.25 : 1);
          this.body.setAllowGravity(false);
          this.setVelocityY(-120);
          this.play('beacon_fly');
        }
        break;
      case 'fly': {
        // slow homing flight that hovers just above the player's feet, so landing puts him on their platform
        const p = this.scene.player;
        const feetToCentre = this.body.bottom - this.y;
        const ty = Phaser.Math.Clamp(p.body.bottom - 6 - feetToCentre, this.homeY - 175, this.homeY);
        const dx = p.x - this.x;
        const dy = ty - this.y;
        const len = Math.hypot(dx, dy) || 1;
        const speed = TUNING.beacon.flySpeed * (this.enraged ? 1.2 : 1);
        const v = this.body.velocity;
        this.setVelocity(
          Phaser.Math.Linear(v.x, (dx / len) * speed, 0.08),
          Phaser.Math.Linear(v.y, (dy / len) * speed, 0.08),
        );
        if (Math.abs(this.body.velocity.x) > 10) this.face(Math.sign(this.body.velocity.x));
        if (time >= this.until) {
          this.state = 'land';
          this.anims.stop();
          this.setTexture('beacon_fly0');
          this.body.setAllowGravity(true);
          this.setVelocityX(0);
        }
        break;
      }
      case 'land':
        this.setVelocityX(0);
        if (this.body.blocked.down) {
          this.state = 'stunned';
          this.until = time + (this.enraged ? 600 : 900);
          this.setTexture('beacon_idle');
          this.scene.cameras.main.shake(150, 0.005);
          sfx.stomp();
        }
        break;
      case 'call':
        this.setVelocityX(0);
        if (time >= this.until) {
          this.scene.spawnReindeer(this.enraged ? 3 : 2);
          this.state = 'idle';
          this.until = time + 1100;
        }
        break;
    }
  }

  /** Death: collapse while screaming, then explode once the scream ends. */
  protected defeat(): void {
    this.alive = false;
    sfx.bells(false);
    this.state = 'dead';
    this.beamGfx.clear();
    this.clearTint();
    this.setAngle(0);
    this.setVelocity(0, Math.max(0, this.body.velocity.y));
    this.body.setAllowGravity(true);
    this.play('beacon_die');
    sfx.beaconScream();
    this.scene.cameras.main.shake(SCREAM_MS, 0.002);
    this.scene.onBossDying();
    this.scene.time.delayedCall(SCREAM_MS, () => this.explode());
  }

  private explode(): void {
    if (this.state !== 'dead') return;
    const { x, y } = this.body.center;
    burst(this.scene, x, y, 3);
    sfx.beaconExplode();
    this.disableBody(true, true);
    this.scene.cameras.main.shake(500, 0.012);
    this.scene.cameras.main.flash(250, 255, 240, 200);
    for (let i = 1; i <= 3; i++) {
      this.scene.time.delayedCall(i * 180, () => burst(this.scene, x + Phaser.Math.Between(-20, 20), y - Phaser.Math.Between(0, 20), 1.5));
    }
    this.scene.onBossDefeated();
  }

}
