import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';
import { burst, chips } from '../systems/effects';
import { sfx } from '../systems/sfx';

const DIE_MS = 1600;
/** Sleigh flight height above the arena floor: clear of the top candy-cane ledge. */
const SLEIGH_Y = 124;
/** Santa fades out this long before his sleigh swoops in. */
const VANISH_MS = 700;

type SantaState = 'dormant' | 'idle' | 'toss' | 'raise' | 'air' | 'dizzy' | 'call' | 'vanish' | 'sleigh' | 'drop' | 'dead';
type Attack = 'toss' | 'slam' | 'call' | 'sleigh';

/** Santa Claus, the mall's Meet Santa display gone rogue: sack slams, exploding presents, a sleigh run, and his helpers. */
export class Santa extends Enemy {
  state: SantaState = 'dormant';
  private until = 0;
  private t0 = 0;
  private step = 0;
  private facing = -1;
  private stompImmuneUntil = 0;
  private nextDrop = 0;
  private sleighDir = -1;
  private readonly sleigh: Phaser.GameObjects.Image;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly pattern: Attack[] = ['toss', 'slam', 'call', 'toss', 'sleigh', 'slam', 'toss', 'call', 'slam', 'sleigh'];

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'santa_idle', TUNING.santa.health);
    this.homeX = x;
    this.homeY = y;
    this.isBoss = true;
    this.contactDamage = TUNING.santa.contact;
    this.body.setSize(22 * ART, 38 * ART).setOffset(27 * ART, 13 * ART);
    this.setCollideWorldBounds(true);
    this.setDepth(14);
    this.setFlipX(true);
    this.sleigh = scene.add.image(x, y, 'santa_sleigh').setScale(1 / ART).setDepth(20).setVisible(false);
  }

  get enraged(): boolean {
    return this.health < this.maxHealth / 2;
  }

  activate(): void {
    this.state = 'idle';
    this.until = this.scene.time.now + 1500;
    this.setTexture('santa_raise');
    sfx.santaIntro(true);
  }

  readonly intro = sfx.santaIntro;
  readonly victory = sfx.santaVictory;

  reset(): void {
    this.enableBody(true, this.homeX, this.homeY, true, true);
    this.body.setAllowGravity(true);
    this.alive = true;
    this.health = this.maxHealth;
    this.state = 'dormant';
    this.step = 0;
    this.clearTint();
    this.setAlpha(1);
    this.setTexture('santa_idle');
    this.setVelocity(0, 0);
    this.sleigh.setVisible(false);
  }

  takeHit(dmg: number, fromX: number, knockback = true): boolean {
    if (this.state === 'vanish' || this.state === 'sleigh' || this.state === 'dormant') return false;
    return super.takeHit(dmg, fromX, knockback);
  }

  acceptStomp(): boolean {
    const now = this.scene.time.now;
    if (now < this.stompImmuneUntil || this.state === 'vanish' || this.state === 'sleigh') return false;
    this.stompImmuneUntil = now + 700;
    return true;
  }

  /** Only a dizzy Santa (after a sack slam) lets you stay on top of him. */
  afterStomp(): void {
    if (!this.alive || this.state === 'dizzy') return;
    const p = this.scene.player;
    p.bucked(this.scene.towardArenaCenter(p.x));
    sfx.hoho();
  }

  canLandOn(): boolean {
    return this.body.velocity.y >= 0;
  }

  private face(dir: number): void {
    this.facing = dir;
    this.setFlipX(dir < 0);
  }

  private next(time: number): void {
    const atk = this.pattern[this.step++ % this.pattern.length];
    const p = this.scene.player;
    this.face(Math.sign(p.x - this.x) || -1);
    this.setVelocityX(0);
    this.t0 = time;
    const fast = this.enraged ? 0.7 : 1;
    if (atk === 'toss') {
      this.state = 'toss';
      this.until = time + 1200 * fast;
      this.setTexture('santa_raise');
      this.nextDrop = time + 350 * fast;
    } else if (atk === 'slam') {
      this.state = 'raise';
      this.until = time + 500 * fast;
      this.setTexture('santa_raise');
      sfx.hoho();
    } else if (atk === 'call') {
      this.state = 'call';
      this.until = time + 1100;
      this.setTexture('santa_call');
      sfx.hoho();
      this.scene.spawnSantaHelpers(this.enraged ? 2 : 1, 1);
    } else {
      // Sleigh run: Santa fades away, then his sleigh crosses the arena, bombing it with presents.
      this.state = 'vanish';
      this.until = time + VANISH_MS;
      this.contactDamage = 0;
      this.setTexture('santa_call');
      this.scene.tweens.add({ targets: this, alpha: 0, duration: VANISH_MS });
      sfx.bells(true);
    }
  }

  private launchSleigh(time: number): void {
    const a = this.scene.level.arena;
    this.state = 'sleigh';
    this.contactDamage = TUNING.santa.contact;
    this.sleighDir = this.x > (a.x1 + a.x2) / 2 ? -1 : 1;
    this.disableBody(true, true);
    // The art has the reindeer on the right, so flip it when flying left to keep them in front.
    this.sleigh.setVisible(true).setFlipX(this.sleighDir < 0).setPosition(this.sleighDir < 0 ? a.x2 + 50 : a.x1 - 50, this.scene.level.groundY - SLEIGH_Y);
    this.nextDrop = time + 500;
  }

  private throwPresents(): void {
    const p = this.scene.player;
    const n = this.enraged ? 4 : 3;
    const dx = p.x - this.x;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * 30;
      const t = 0.9;
      const vx = Phaser.Math.Clamp((dx + spread) / t, -260, 260);
      this.scene.throwPresent(this.x + this.facing * 10, this.body.top + 6, vx, -320 + Math.abs(i - (n - 1) / 2) * 30);
    }
    sfx.micThrow();
  }

  tick(time: number): void {
    if (!this.alive || this.state === 'dormant') return;
    const p = this.scene.player;
    const fast = this.enraged ? 0.7 : 1;
    const onGround = this.body.blocked.down || this.body.touching.down;
    switch (this.state) {
      case 'idle': {
        const d = Math.sign(p.x - this.x) || -1;
        this.face(d);
        this.setTexture('santa_idle');
        this.setVelocityX(Math.abs(p.x - this.x) > 50 ? d * 35 : 0);
        if (time >= this.until) this.next(time);
        break;
      }
      case 'toss':
        if (this.nextDrop && time >= this.nextDrop) {
          this.nextDrop = 0;
          this.setTexture('santa_toss');
          this.throwPresents();
        }
        if (time >= this.until) this.rest(time);
        break;
      case 'raise':
        if (time >= this.until) {
          this.state = 'air';
          this.t0 = time;
          this.setTexture('santa_slam');
          this.setVelocity(Phaser.Math.Clamp((p.x - this.x) * 1.1, -220, 220), -400);
        }
        break;
      case 'air':
        if (time - this.t0 > 200 && onGround) {
          this.setVelocityX(0);
          this.setTexture('santa_kneel');
          this.scene.santaShockwave(this.x, this.body.bottom);
          this.state = 'dizzy';
          this.until = time + 2000 * (this.enraged ? 0.8 : 1);
          this.scene.time.delayedCall(350, () => this.state === 'dizzy' && this.setTexture('santa_dizzy'));
        }
        break;
      case 'dizzy':
        this.contactDamage = 0;
        this.setVelocityX(0);
        if (time >= this.until) {
          this.contactDamage = TUNING.santa.contact;
          this.rest(time);
        }
        break;
      case 'call':
        if (time >= this.until) this.rest(time);
        break;
      case 'vanish':
        this.setVelocityX(0);
        if (time >= this.until) this.launchSleigh(time);
        break;
      case 'sleigh': {
        const a = this.scene.level.arena;
        this.sleigh.x += this.sleighDir * (this.enraged ? 190 : 150) * (this.scene.game.loop.delta / 1000);
        this.sleigh.y = this.scene.level.groundY - SLEIGH_Y + Math.sin(time / 200) * 4;
        if (time >= this.nextDrop && this.sleigh.x > a.x1 + 20 && this.sleigh.x < a.x2 - 20) {
          this.nextDrop = time + 420 * fast;
          this.scene.throwPresent(this.sleigh.x, this.sleigh.y + 10, this.sleighDir * 20, 0, TUNING.santa.sleighPresent);
        }
        if ((this.sleighDir < 0 && this.sleigh.x < a.x1 - 60) || (this.sleighDir > 0 && this.sleigh.x > a.x2 + 60)) {
          this.sleigh.setVisible(false);
          sfx.bells(false);
          // drops back in from above, near where the sleigh left
          const x = this.sleighDir < 0 ? a.x1 + 70 : a.x2 - 60;
          this.enableBody(true, x, this.scene.level.groundY - 120, true, true);
          this.setAlpha(1);
          this.setTexture('santa_slam');
          this.state = 'air';
          this.t0 = time;
          this.face(-this.sleighDir);
        }
        break;
      }
      default:
        break;
    }
  }

  private rest(time: number): void {
    this.state = 'idle';
    this.until = time + (this.enraged ? 800 : 1300);
    this.setTexture('santa_idle');
    this.clearTint();
  }

  protected defeat(): void {
    this.alive = false;
    this.state = 'dead';
    this.sleigh.setVisible(false);
    sfx.bells(false);
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1);
    this.clearTint();
    this.setVelocity(0, Math.max(0, this.body.velocity.y));
    this.setTexture('santa_ko');
    sfx.santaDown();
    this.scene.onBossDying();
    this.scene.time.delayedCall(DIE_MS, () => this.explode());
  }

  private explode(): void {
    if (this.state !== 'dead') return;
    const { x, y } = this.body.center;
    burst(this.scene, x, y, 3);
    chips(this.scene, x, y, [0xe03131, 0xffffff, 0x2f9e44, 0xffd43b]);
    sfx.grenade();
    sfx.slam();
    this.disableBody(true, true);
    this.scene.cameras.main.flash(250, 255, 235, 235);
    for (let i = 1; i <= 3; i++) {
      this.scene.time.delayedCall(i * 180, () => burst(this.scene, x + Phaser.Math.Between(-20, 20), y - Phaser.Math.Between(0, 20), 1.5));
    }
    this.scene.onBossDefeated();
  }
}
