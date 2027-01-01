import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';
import { burst, chips } from '../systems/effects';
import { sfx } from '../systems/sfx';

const DIE_MS = 1600;
/** How far the Spotlight Serenade cone reaches. */
const REACH = 221;

type MariaState =
  | 'dormant' | 'idle' | 'windupSerenade' | 'serenade' | 'throw' | 'windupHigh' | 'high' | 'call'
  | 'crouch' | 'dive' | 'slam' | 'dizzy' | 'hopCrouch' | 'hop' | 'dead';
type Attack = 'serenade' | 'mic' | 'dive' | 'high' | 'call';

/** Maria Candy: a pop-star monster in a Mrs. Claus mini-dress who headlines the Town Square stage. */
export class MariaCandy extends Enemy {
  state: MariaState = 'dormant';
  private until = 0;
  private facing = -1;
  private step = 0;
  /** No singing attacks this soon after she appears. */
  private quietUntil = 0;
  /** Her first spotlight waits until about 16 s into the fight; other attacks fill the gap. */
  private spotlightAt = 0;
  private filler = 0;
  private coneAngle = 0;
  private stompImmuneUntil = 0;
  private gfx: Phaser.GameObjects.Graphics;
  private mic: Phaser.GameObjects.Image;
  private micT0 = 0;
  private micFrom = new Phaser.Math.Vector2();
  private micDir = 1;
  private micHit = false;
  /** During a downward hop, one-way platforms at or above this line are passed through. */
  private dropLine = -Infinity;
  private hopTo = new Phaser.Math.Vector2();
  /** She alternates: after a hop she always attacks before hopping again. */
  private hopped = false;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly pattern: Attack[] = ['serenade', 'mic', 'dive', 'high', 'serenade', 'call', 'dive', 'mic'];

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'maria_idle', TUNING.maria.health);
    if (!scene.anims.exists('maria_die')) {
      scene.anims.create({ key: 'maria_die', frames: [0, 1, 2, 3].map((i) => ({ key: `maria_die${i}` })), frameRate: 2.5, repeat: 0 });
    }
    this.homeX = x;
    this.homeY = y;
    this.isBoss = true;
    this.contactDamage = TUNING.maria.contact;
    this.body.setSize(16 * ART, 36 * ART).setOffset(28 * ART, 7 * ART);
    this.setCollideWorldBounds(true);
    this.setDepth(14);
    this.setFlipX(true);
    this.gfx = scene.add.graphics().setDepth(30);
    this.mic = scene.add.image(x, y, 'shot_mic').setScale(1 / ART).setDepth(19).setVisible(false);
  }

  get enraged(): boolean {
    return this.health < this.maxHealth / 2;
  }

  activate(): void {
    this.state = 'idle';
    this.until = this.scene.time.now + 1200;
    this.quietUntil = this.scene.time.now + 5000;
    this.spotlightAt = this.scene.time.now + 15400;
    this.setTexture('maria_high');
    sfx.mariaIntro(true);
    this.scene.cameras.main.shake(400, 0.006);
  }

  readonly intro = sfx.mariaIntro;
  readonly victory = sfx.mariaVictory;

  reset(): void {
    this.enableBody(true, this.homeX, this.homeY, true, true);
    this.alive = true;
    this.health = this.maxHealth;
    this.state = 'dormant';
    this.step = 0;
    this.dropLine = -Infinity;
    this.hopped = false;
    this.clearTint();
    this.setAngle(0);
    this.setTexture('maria_idle');
    this.setVelocity(0, 0);
    this.gfx.clear();
    this.mic.setVisible(false);
  }

  acceptStomp(): boolean {
    const now = this.scene.time.now;
    if (now < this.stompImmuneUntil) return false;
    this.stompImmuneUntil = now + 700;
    return true;
  }

  /** Unless she's dizzy from a stage-dive, Maria shoves a stomping player back off. */
  afterStomp(): void {
    if (!this.alive || this.state === 'dizzy') return;
    const p = this.scene.player;
    p.bucked(this.scene.towardArenaCenter(p.x));
    sfx.mariaSing(0.25);
  }

  /** One-way platforms hold her up, except those she is hopping down from. */
  canLandOn(plat: Phaser.Physics.Arcade.StaticBody): boolean {
    const b = this.body;
    if (this.state === 'hop' && plat.top <= this.dropLine) return false;
    return b.velocity.y >= 0 && b.prev.y + b.height <= plat.top + 2;
  }

  /** Where Maria would land to reach the player's level: a stage surface at the player's height, nearest the player. */
  private hopTarget(): Phaser.Math.Vector2 | null {
    const p = this.scene.player;
    if (p.dead || !p.onGround || !this.onGround()) return null;
    const feet = p.body.bottom;
    if (Math.abs(feet - this.body.bottom) < 16) return null;
    const L = this.scene.level;
    const a = L.arena;
    const surfaces = [
      { x1: a.x1 + 20, x2: a.x2 - 20, y: L.groundY },
      ...L.platforms.filter((pl) => pl.x2 > a.x1 && pl.x1 < a.x2),
    ];
    const s = surfaces.find((pl) => Math.abs(pl.y - feet) <= 3 && p.x >= pl.x1 - 4 && p.x <= pl.x2 + 4);
    if (!s) return null;
    const half = this.body.width / 2 + 2;
    const tx = Phaser.Math.Clamp(p.x - Math.sign(p.x - this.x || 1) * 18, s.x1 + half, s.x2 - half);
    return new Phaser.Math.Vector2(tx, s.y);
  }

  private onGround(): boolean {
    return this.body.blocked.down || this.body.touching.down;
  }

  /** A ballistic leap whose arc peaks just above the higher of the two surfaces and lands on the target. */
  private launchHop(): void {
    const gy = this.scene.physics.world.gravity.y;
    const b = this.body;
    const y0 = b.bottom;
    const y1 = this.hopTo.y;
    const apex = Math.min(y0, y1) - 34;
    const vy = -Math.sqrt(2 * gy * (y0 - apex));
    const t = -vy / gy + Math.sqrt((2 * (y1 - apex)) / gy);
    this.dropLine = y1 > y0 + 4 ? y0 + 2 : -Infinity;
    this.face(Math.sign(this.hopTo.x - this.x) || this.facing);
    this.setVelocity((this.hopTo.x - b.center.x) / t, vy);
    this.setTexture('maria_dive');
    sfx.jump();
  }

  private face(dir: number): void {
    this.facing = dir;
    this.setFlipX(dir < 0);
  }

  private mouth(): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(this.x + this.facing * 7, this.y - 12);
  }

  private cone(len: number, halfFar: number): Phaser.Geom.Polygon {
    const m = this.mouth();
    const dx = Math.cos(this.coneAngle) * this.facing;
    const dy = Math.sin(this.coneAngle);
    const fx = m.x + dx * len;
    const fy = m.y + dy * len;
    return new Phaser.Geom.Polygon([m.x, m.y - 2, fx - dy * halfFar, fy + dx * this.facing * halfFar * 0 - halfFar, fx, fy + halfFar, m.x, m.y + 2]);
  }

  private next(time: number): void {
    let atk = this.pattern[this.step % this.pattern.length];
    this.step++;
    while (time < this.quietUntil && (atk === 'serenade' || atk === 'high')) atk = this.pattern[this.step++ % this.pattern.length];
    if (atk === 'serenade' && time < this.spotlightAt) {
      this.step--;
      if (this.spotlightAt - time < 2500) {
        this.rest(time);
        this.until = this.spotlightAt;
        return;
      }
      atk = (['call', 'mic', 'dive'] as const)[this.filler++ % 3];
    }
    const p = this.scene.player;
    this.face(Math.sign(p.x - this.x) || -1);
    this.anims.stop();
    this.setVelocityX(0);
    const fast = this.enraged ? 0.7 : 1;
    if (atk === 'serenade') {
      this.state = 'windupSerenade';
      this.until = time + 700 * fast;
      this.setTexture('maria_idle');
      const m = this.mouth();
      this.coneAngle = Phaser.Math.Clamp(Math.atan2(p.body.center.y - m.y, Math.abs(p.x - m.x)), -0.45, 0.45);
    } else if (atk === 'mic') {
      this.state = 'throw';
      this.until = time + 1500;
      this.setTexture('maria_throw');
      this.micT0 = time;
      this.micDir = this.facing;
      this.micFrom.set(this.x + this.facing * 10, this.y - 8);
      this.micHit = false;
      this.mic.setVisible(true).setPosition(this.micFrom.x, this.micFrom.y);
      sfx.micThrow();
    } else if (atk === 'high') {
      this.state = 'windupHigh';
      this.until = time + 600 * fast;
      this.setTexture('maria_high');
      sfx.mariaHighNote();
    } else if (atk === 'call') {
      this.state = 'call';
      this.until = time + 900;
      this.setTexture('maria_high');
      sfx.mariaSing(0.5);
      this.scene.spawnBackupElves(this.enraged ? 3 : 2);
    } else {
      this.state = 'crouch';
      this.until = time + 650 * fast;
      this.setTexture('maria_crouch');
    }
  }

  tick(time: number): void {
    if (!this.alive || this.state === 'dormant') return;
    const g = this.gfx;
    g.clear();
    const p = this.scene.player;
    switch (this.state) {
      case 'idle':
        this.setVelocityX(0);
        if (time >= this.until) {
          const to = this.hopped ? null : this.hopTarget();
          this.hopped = !!to;
          if (to) {
            this.hopTo.copy(to);
            this.state = 'hopCrouch';
            this.until = time + (this.enraged ? 160 : 260);
            this.face(Math.sign(to.x - this.x) || this.facing);
            this.setTexture('maria_crouch');
          } else this.next(time);
        }
        break;
      case 'hopCrouch':
        this.setVelocityX(0);
        if (time >= this.until) {
          this.state = 'hop';
          this.until = time + 2500;
          this.launchHop();
        }
        break;
      case 'hop':
        if (this.body.velocity.y >= 0 && this.onGround() && time > this.until - 2350) {
          this.setVelocityX(0);
          this.dropLine = -Infinity;
          this.rest(time);
          this.until = time + 250;
        } else if (time >= this.until) {
          this.dropLine = -Infinity;
          this.rest(time);
        }
        break;
      case 'windupSerenade': {
        if (Math.floor(time / 90) % 2) g.lineStyle(1, 0xffc9e3, 0.8).strokePoints(this.cone(REACH, 34).points, true);
        if (time >= this.until) {
          this.state = 'serenade';
          this.setTexture('maria_sing');
          this.until = time + sfx.mariaVoice() * 1000;
        }
        break;
      }
      case 'serenade': {
        const outer = this.cone(REACH, 34);
        g.fillStyle(0xf783ac, 0.28 + 0.1 * Math.sin(time / 35)).fillPoints(outer.points, true);
        g.fillStyle(0xffffff, 0.35).fillPoints(this.cone(REACH, 12).points, true);
        // sound rings travelling outward
        const m = this.mouth();
        for (let i = 0; i < 4; i++) {
          const r = ((time / 4 + i * (REACH / 4)) % REACH);
          g.lineStyle(1.5, 0xffffff, 0.6 * (1 - r / REACH)).beginPath();
          g.arc(m.x, m.y, r, this.facing > 0 ? this.coneAngle - 0.3 : Math.PI - this.coneAngle - 0.3, this.facing > 0 ? this.coneAngle + 0.3 : Math.PI - this.coneAngle + 0.3);
          g.strokePath();
        }
        if (!p.dead && [p.body.top + 2, p.body.center.y, p.body.bottom - 2].some((y) => Phaser.Geom.Polygon.Contains(outer, p.x, y))) {
          p.hurt(TUNING.maria.serenade, this.x);
          p.body.velocity.x += this.facing * 30;
        }
        if (time >= this.until) this.rest(time);
        break;
      }
      case 'throw': {
        const T = 1400;
        const t = Math.min(1, (time - this.micT0) / T);
        const reach = 200;
        const mx = this.micFrom.x + this.micDir * reach * Math.sin(Math.PI * t);
        const my = this.micFrom.y + Math.sin(Math.PI * 2 * t) * 10;
        this.mic.setPosition(mx, my).setRotation(time / 60);
        if (!this.micHit && !p.dead && Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(p.body.x - 3, p.body.y - 3, p.body.width + 6, p.body.height + 6), mx, my)) {
          this.micHit = true;
          p.hurt(TUNING.maria.mic, mx);
        }
        if (t >= 0.5) this.setTexture('maria_idle');
        if (t >= 1) {
          this.mic.setVisible(false);
          this.rest(time);
        }
        break;
      }
      case 'windupHigh':
        this.setTint(Math.floor(time / 70) % 2 ? 0xd0ebff : 0xffffff);
        if (time >= this.until) {
          this.clearTint();
          this.state = 'high';
          this.until = time + 900;
          this.scene.cameras.main.shake(300, 0.004);
          // a note shatters overhead and rains a cluster of icicles around the player, nearest first
          const a = this.scene.level.arena;
          const n = this.enraged ? 7 : 5;
          const cx = Phaser.Math.Clamp(this.scene.player.x, a.x1 + 30 + (n - 1) * 7, a.x2 - 20 - (n - 1) * 7);
          const xs = Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * 14 + Phaser.Math.FloatBetween(-3, 3));
          xs.sort((p, q) => Math.abs(p - cx) - Math.abs(q - cx));
          xs.forEach((x, i) => this.scene.time.delayedCall(i * 60, () => this.alive && this.scene.dropIcicle(x, 40)));
          chips(this.scene, this.x, this.y - 30, [0xd0ebff, 0xffffff, 0x74c0fc]);
        }
        break;
      case 'high':
        if (time >= this.until) this.rest(time);
        break;
      case 'call':
        if (time >= this.until) this.rest(time);
        break;
      case 'crouch':
        this.setTint(Math.floor(time / 70) % 2 ? 0xffa8a8 : 0xffffff);
        if (time >= this.until) {
          this.clearTint();
          this.state = 'dive';
          this.until = time + 2500;
          this.setTexture('maria_dive');
          const flight = 0.9;
          const gy = this.scene.physics.world.gravity.y;
          this.setVelocity(Phaser.Math.Clamp((p.x - this.x) / flight, -260, 260), -0.5 * gy * flight);
          sfx.mariaSing(0.4);
        }
        break;
      case 'dive':
        if (this.onGround() && this.body.velocity.y >= 0 && time > this.until - 2300) {
          this.state = 'slam';
          this.until = time + 350;
          this.setVelocityX(0);
          this.setTexture('maria_slam');
          sfx.slam();
          this.scene.cameras.main.shake(300, 0.01);
          burst(this.scene, this.x, this.body.bottom, 1);
          const r = new Phaser.Geom.Rectangle(this.x - 60, this.body.bottom - 14, 120, 16);
          this.scene.enemyAttack(r, TUNING.maria.slam, this.x);
        } else if (time >= this.until) this.rest(time);
        break;
      case 'slam':
        this.setVelocityX(0);
        if (time >= this.until) {
          this.state = 'dizzy';
          this.until = time + (this.enraged ? 1100 : 1600);
          this.setTexture('maria_dizzy');
        }
        break;
      case 'dizzy':
        this.setVelocityX(0);
        if (time >= this.until) this.rest(time);
        break;
    }
  }

  private rest(time: number): void {
    this.state = 'idle';
    this.until = time + (this.enraged ? 450 : 800);
    this.setTexture('maria_idle');
    this.clearTint();
  }

  protected defeat(): void {
    this.alive = false;
    this.state = 'dead';
    this.gfx.clear();
    this.mic.setVisible(false);
    this.clearTint();
    this.setVelocity(0, Math.max(0, this.body.velocity.y));
    this.play('maria_die');
    sfx.mariaScream();
    this.scene.onBossDying();
    this.scene.time.delayedCall(DIE_MS, () => this.explode());
  }

  private explode(): void {
    if (this.state !== 'dead') return;
    const { x, y } = this.body.center;
    burst(this.scene, x, y, 3);
    chips(this.scene, x, y, [0xe03131, 0xffffff, 0xffd43b, 0xf783ac]);
    sfx.grenade();
    sfx.slam();
    this.disableBody(true, true);
    this.scene.cameras.main.flash(250, 255, 220, 235);
    for (let i = 1; i <= 3; i++) {
      this.scene.time.delayedCall(i * 180, () => burst(this.scene, x + Phaser.Math.Between(-20, 20), y - Phaser.Math.Between(0, 20), 1.5));
    }
    this.scene.onBossDefeated();
  }
}
