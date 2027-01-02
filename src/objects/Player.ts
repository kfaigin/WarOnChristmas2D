import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { GameState } from '../systems/GameState';
import { sfx } from '../systems/sfx';
import type { Controls } from '../systems/Controls';
import type { GameScene } from '../scenes/GameScene';
import { MONKEY_INTRO } from '../scenes/AnnounceScene';
import type { SlideDef } from '../levels/suburbs';

/** Point and (unnormalized) tangent on a slide's curve at t in [0, 1]. */
function slideAt(s: SlideDef, t: number) {
  const u = 1 - t;
  return {
    x: u * u * s.x0 + 2 * u * t * s.cx + t * t * s.x1,
    y: u * u * s.y0 + 2 * u * t * s.cy + t * t * s.y1,
    dx: 2 * u * (s.cx - s.x0) + 2 * t * (s.x1 - s.cx),
    dy: 2 * u * (s.cy - s.y0) + 2 * t * (s.y1 - s.cy),
  };
}

/** The t whose curve point has this x (x is monotonic along a slide). */
function slideTAtX(s: SlideDef, x: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (slideAt(s, mid).x < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare scene: GameScene;
  declare body: Phaser.Physics.Arcade.Body;
  facing = 1;
  health: number;
  meter = 0;
  monkeyUntil = 0;
  dead = false;
  stomping = false;
  stompSafeUntil = 0;
  dropUntil = 0;
  activePower = 0;
  private invulnUntil = 0;
  private hurtUntil = 0;
  private punchUntil = 0;
  private nextPunch = 0;
  private nextShot = 0;
  private lastGround = 0;
  private jumpBufferUntil = 0;
  private jumpCut = false;
  private stompHits = new Set<object>();
  /** Boss-kill cutscene: no control while heading down to the ground, then a raised fist. */
  victory: '' | 'down' | 'cheer' = '';
  private slide: SlideDef | null = null;
  private slideT = 0;
  private slideSpeed = 0;
  /** Feet position at the previous update, to catch fast falls crossing a slide between frames. */
  private feetX = 0;
  private feetY = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'p_idle0');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setScale(1 / ART);
    this.body.setSize(8 * ART, 20 * ART).setOffset(12 * ART, 4 * ART);
    this.body.setMaxVelocityY(620);
    this.setCollideWorldBounds(true);
    this.setDepth(20);
    this.health = this.maxHealth;
  }

  /** Size relative to the normal character (2 while a giant monkey). */
  get sz(): number {
    return this.scaleX * ART;
  }

  get maxHealth(): number {
    return TUNING.player.health + GameState.save.maxHealthBonus;
  }

  get isMonkey(): boolean {
    return this.scene.time.now < this.monkeyUntil;
  }

  get damageMult(): number {
    return this.isMonkey ? TUNING.monkey.damageMult : 1;
  }

  /** On a mall escalator or in an elevator. */
  get riding(): '' | 'escalator' | 'elevator' {
    return this.scene.transit?.riding ?? '';
  }

  /** A kiosk hawker's grab: a little damage and held in place. Returns false if it didn't land. */
  grab(ms: number, dmg: number, fromX: number): boolean {
    const now = this.scene.time.now;
    if (this.dead || this.victory || this.isMonkey || this.riding || now < this.invulnUntil) return false;
    this.hurt(dmg, fromX, false);
    this.hurtUntil = now + ms;
    this.setVelocityX(0);
    return true;
  }

  get onGround(): boolean {
    return this.body.blocked.down || this.body.touching.down;
  }

  addMeter(amount: number): void {
    if (this.isMonkey || this.dead) return;
    this.meter = Math.min(TUNING.meter.max, this.meter + amount * (1 + GameState.save.meterBonus));
    if (this.meter >= TUNING.meter.max) this.startMonkey();
  }

  private startMonkey(): void {
    this.monkeyUntil = this.scene.time.now + TUNING.monkey.duration;
    this.y -= 12;
    this.setScale(TUNING.monkey.scale / ART);
    sfx.monkey();
    if (!GameState.save.monkeyIntroSeen) {
      GameState.save.monkeyIntroSeen = true;
      GameState.persist();
      this.play('m_idle');
      this.scene.announce(MONKEY_INTRO);
      return;
    }
    this.scene.cameras.main.shake(300, 0.005);
    this.scene.events.emit('toast', "Darwin's theory of evolution activated!", '#ffd43b');
  }

  private endMonkey(): void {
    this.monkeyUntil = 0;
    this.meter = 0;
    this.setScale(1 / ART);
  }

  /** Thrown clear by Beacon bucking: no damage, brief loss of control. */
  bucked(dir: number): void {
    const now = this.scene.time.now;
    this.endSlide();
    this.stomping = false;
    this.hurtUntil = now + 350;
    this.stompSafeUntil = now + 700;
    this.setVelocity(dir * 230, -300);
  }

  hurt(dmg: number, fromX: number, knockback = true): void {
    const now = this.scene.time.now;
    if (this.dead || this.victory || this.isMonkey || now < this.invulnUntil || this.riding === 'elevator') return;
    if (this.riding) knockback = false;
    this.health -= dmg;
    this.invulnUntil = now + TUNING.player.iframes;
    if (knockback) {
      this.endSlide();
      this.hurtUntil = now + 220;
      this.stomping = false;
      const dir = Math.sign(this.x - fromX) || -this.facing;
      this.setVelocity(dir * 170, -200);
    }
    this.scene.cameras.main.shake(120, 0.004);
    // A lethal hit plays the death moan instead.
    if (this.health > 0) sfx.hurt();
    else {
      this.health = 0;
      this.scene.playerDied();
    }
  }

  respawn(x: number, y: number): void {
    this.scene.transit?.release();
    if (this.isMonkey || this.sz !== 1) this.setScale(1 / ART);
    this.monkeyUntil = 0;
    this.meter = 0;
    this.health = this.maxHealth;
    this.dead = false;
    this.stomping = false;
    this.endSlide();
    this.enableBody(true, x, y, true, true);
    this.setVelocity(0, 0);
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1);
    this.invulnUntil = this.scene.time.now + 1500;
  }

  /** Collapse in place (still falling under gravity) and fade out just before respawn. */
  die(fadeAfter: number): void {
    this.scene.transit?.release();
    this.endSlide();
    this.dead = true;
    this.stomping = false;
    if (this.sz !== 1) this.setScale(1 / ART);
    this.monkeyUntil = 0;
    this.setVelocityX(0);
    this.setAlpha(1);
    this.setFlipX(this.facing < 0);
    this.play('p_die');
    this.scene.tweens.add({ targets: this, alpha: 0, delay: fadeAfter, duration: 300 });
  }

  startVictory(): void {
    this.scene.transit?.release();
    if (this.dead) return;
    if (this.monkeyUntil) this.endMonkey();
    this.victory = 'down';
    this.endSlide();
    this.stomping = false;
    this.hurtUntil = 0;
    this.punchUntil = 0;
    this.invulnUntil = 0;
    this.setAlpha(1);
  }

  cheer(): void {
    this.victory = 'cheer';
    this.setVelocityX(0);
    this.setFrameKey('p_cheer');
  }

  endVictory(): void {
    this.victory = '';
  }

  /** Drop through platforms to the ground, then stand still; tells the scene once on the ground. */
  private updateVictory(time: number): void {
    const ground = this.onGround;
    const onFloor = ground && this.body.bottom >= this.scene.level.groundY - 2;
    this.setVelocityX(ground ? 0 : this.body.velocity.x * 0.9);
    if (this.victory === 'cheer') return;
    if (ground && !onFloor && time >= this.dropUntil) {
      this.dropUntil = time + 260;
      this.setVelocityY(60);
    }
    if (onFloor) {
      this.play('p_idle', true);
      this.scene.playerReadyToCheer();
    } else this.setFrameKey(this.body.velocity.y < 0 ? 'p_jump' : 'p_fall');
  }

  update(c: Controls, time: number, delta: number): void {
    if (this.dead) return;
    if (this.victory) {
      this.updateVictory(time);
      return;
    }
    if (this.monkeyUntil && time >= this.monkeyUntil) this.endMonkey();
    if (this.scene.transit?.update(c, time, delta)) {
      this.setAlpha(time < this.invulnUntil && Math.floor(time / 80) % 2 ? 0.4 : 1);
      if (c.switchPressed) this.scene.switchPower();
      return;
    }
    const prevX = this.feetX;
    const prevY = this.feetY;
    this.feetX = this.body.center.x;
    this.feetY = this.body.bottom;
    if (this.slide || this.tryStartSlide(prevX, prevY)) {
      this.updateSlide(c, time, delta);
      return;
    }
    const T = TUNING.player;
    const monkey = this.isMonkey;
    const ground = this.onGround;
    if (ground) {
      this.lastGround = time;
      if (this.stomping) this.landStomp();
    }

    const controllable = time >= this.hurtUntil;
    let dir = controllable ? (c.right ? 1 : 0) - (c.left ? 1 : 0) : 0;
    if (this.stomping) dir = 0;
    if (dir && time >= this.punchUntil) this.facing = dir;
    this.setFlipX(this.facing < 0);

    const speed = T.speed * (monkey ? TUNING.monkey.speedMult : 1);
    if (controllable) {
      const ice = ground && this.scene.onIce(this.body);
      const accel = (ice ? T.accel * 0.14 : ground ? T.accel : T.airAccel) * (delta / 1000);
      const vx = this.body.velocity.x;
      const target = dir * speed;
      this.setVelocityX(vx < target ? Math.min(target, vx + accel) : Math.max(target, vx - accel));
    }

    // jumping (with coyote time + buffer) and drop-through
    if (controllable && c.jumpPressed) this.jumpBufferUntil = time + T.jumpBufferMs;
    if (this.jumpBufferUntil > time && time - this.lastGround <= T.coyoteMs) {
      this.jumpBufferUntil = 0;
      if (c.down && ground && this.body.bottom < this.scene.level.groundY - 2) {
        this.dropUntil = time + 260;
        this.setVelocityY(60);
      } else {
        this.setVelocityY(-T.jumpVel * (monkey ? 1.05 : 1));
        this.jumpCut = false;
        this.lastGround = -1e9;
        sfx.jump();
      }
    }
    if (!c.jumpHeld && !this.jumpCut && this.body.velocity.y < -120) {
      this.setVelocityY(this.body.velocity.y * 0.5);
      this.jumpCut = true;
    }

    // punch / stomp
    if (controllable && c.punchPressed && time >= this.nextPunch && !this.stomping) {
      if (ground) {
        this.punchUntil = time + 140;
        this.nextPunch = time + T.punchCooldown;
        sfx.punch();
        const reach = 14 * this.sz;
        const r = new Phaser.Geom.Rectangle(
          this.facing > 0 ? this.x : this.x - reach,
          this.body.top + 2,
          reach,
          this.body.height - 2,
        );
        this.scene.playerHit(r, T.punch * this.damageMult, false);
      } else {
        this.stomping = true;
        this.stompHits.clear();
        this.setVelocity(this.body.velocity.x * 0.2, T.stompVel);
      }
    }
    if (this.stomping) {
      this.setVelocityY(Math.max(this.body.velocity.y, T.stompVel));
      const feet = new Phaser.Geom.Rectangle(this.body.left - 2, this.body.bottom - 6, this.body.width + 4, 10);
      if (this.scene.playerStompFall(feet, T.stomp * this.damageMult, this.stompHits)) {
        this.stomping = false;
        this.stompSafeUntil = Math.max(this.stompSafeUntil, time + 250);
        if (time >= this.hurtUntil) this.setVelocityY(-260);
      }
    } else if (!ground && this.body.velocity.y > T.fallStompMinVy) {
      const feet = new Phaser.Geom.Rectangle(this.body.left, this.body.bottom - 6, this.body.width, 10);
      if (this.scene.playerFallStomp(feet, T.stomp * T.fallStompMult * this.damageMult)) {
        this.stompSafeUntil = Math.max(this.stompSafeUntil, time + 250);
        if (time >= this.hurtUntil) {
          this.jumpCut = true;
          this.setVelocityY(-200);
        }
      }
    }

    // ranged power
    const power = GameState.save.powers[this.activePower];
    if (controllable && power && (c.firePressed || c.fireHeld) && time >= this.nextShot) {
      this.nextShot = time + (power === 'grenade' ? TUNING.grenade.cooldown : power === 'hammer' ? 200 : TUNING.candle.cooldown);
      const aim = c.aim ?? new Phaser.Math.Vector2(this.facing, 0);
      if (Math.abs(aim.x) > 0.2) this.facing = Math.sign(aim.x);
      const fx = this.x + this.facing * 6 * this.sz;
      const fy = this.body.top + 9 * this.sz;
      if (power === 'grenade') this.scene.fireGrenade(fx, fy, aim, c.aimPoint);
      else if (power === 'hammer') this.scene.fireHammer(fx, fy, aim);
      else this.scene.fireCandle(fx, fy, aim);
    }
    if (c.switchPressed) this.scene.switchPower();

    // visuals
    this.setAlpha(time < this.invulnUntil && Math.floor(time / 80) % 2 ? 0.4 : 1);
    const pre = monkey ? 'm' : 'p';
    if (time < this.hurtUntil) this.setFrameKey(`${pre}_hurt`);
    else if (this.stomping) this.setFrameKey(`${pre}_stomp`);
    else if (time < this.punchUntil) this.setFrameKey(`${pre}_punch`);
    else if (!ground) this.setFrameKey(this.body.velocity.y < 0 ? `${pre}_jump` : `${pre}_fall`);
    else if (Math.abs(this.body.velocity.x) > 10) this.play(`${pre}_run`, true);
    else this.play(`${pre}_idle`, true);
  }

  /** Landing on a playground slide (falling onto it, or stepping off its top) starts a ride down. */
  private tryStartSlide(prevX: number, prevY: number): boolean {
    const b = this.body;
    if (this.onGround || b.velocity.y < 0 || this.stomping) return false;
    const x = b.center.x;
    for (const s of this.scene.level.slides) {
      if (x < s.x0 || x > s.x1) continue;
      const t = slideTAtX(s, x);
      const y = slideAt(s, t).y;
      const wasY = slideAt(s, slideTAtX(s, Phaser.Math.Clamp(prevX, s.x0, s.x1))).y;
      if (b.bottom >= y - 3 && b.bottom <= y + 24 && prevY <= wasY + 3) {
        this.slide = s;
        this.slideT = t;
        this.slideSpeed = Math.max(150, Math.abs(b.velocity.x));
        b.setAllowGravity(false);
        b.checkCollision.none = true;
        this.setVelocity(0, 0);
        sfx.slide();
        return true;
      }
    }
    return false;
  }

  /** Rides the curve, speeding up on the steep part; jump to hop off, or run out of the bottom. */
  private updateSlide(c: Controls, time: number, delta: number): void {
    const s = this.slide!;
    const dt = Math.min(delta, 50) / 1000;
    this.lastGround = time;
    const here = slideAt(s, this.slideT);
    const len = Math.hypot(here.dx, here.dy);
    if (c.jumpPressed && time >= this.hurtUntil) {
      this.endSlide();
      this.setVelocity((here.dx / len) * this.slideSpeed, -TUNING.player.jumpVel * (this.isMonkey ? 1.05 : 1));
      this.jumpCut = false;
      this.lastGround = -1e9;
      sfx.jump();
      return;
    }
    this.slideSpeed = Math.min(420, this.slideSpeed + 900 * (here.dy / len) * dt);
    this.slideT = Math.min(1, this.slideT + (this.slideSpeed * dt) / len);
    const p = slideAt(s, this.slideT);
    // reset() also moves body.prev, so the physics post-update doesn't apply this move a second time
    this.body.reset(this.x + p.x - this.body.center.x, this.y + p.y - this.body.bottom);
    this.facing = 1;
    this.setFlipX(false);
    this.setRotation(Math.atan2(p.dy, p.dx) * 0.5);
    this.setAlpha(time < this.invulnUntil && Math.floor(time / 80) % 2 ? 0.4 : 1);
    this.setFrameKey(`${this.isMonkey ? 'm' : 'p'}_fall`);
    // Shoot out of the bottom level with the ground; a steep downward exit can skip the ground collision.
    if (this.slideT >= 1) {
      this.endSlide();
      this.setVelocity(Math.min(this.slideSpeed, 320), 0);
    }
  }

  private endSlide(): void {
    if (!this.slide) return;
    this.slide = null;
    this.body.setAllowGravity(true);
    this.body.checkCollision.none = false;
    this.setRotation(0);
  }

  private setFrameKey(key: string): void {
    if (this.anims.isPlaying) this.anims.stop();
    if (this.texture.key !== key) this.setTexture(key);
  }

  private landStomp(): void {
    this.stomping = false;
    sfx.stomp();
    this.scene.cameras.main.shake(120, this.isMonkey ? 0.01 : 0.005);
    const w = 44 * this.sz;
    const r = new Phaser.Geom.Rectangle(this.x - w / 2, this.body.bottom - 14 * this.sz, w, 14 * this.sz + 16);
    this.scene.playerHit(r, TUNING.player.stomp * this.damageMult, true, this.stompHits);
    this.scene.stompDust(this.x, this.body.bottom);
  }
}
