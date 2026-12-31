import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { GameState } from '../systems/GameState';
import { sfx } from '../systems/sfx';
import type { Controls } from '../systems/Controls';
import type { GameScene } from '../scenes/GameScene';
import { MONKEY_INTRO } from '../scenes/AnnounceScene';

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
    this.stomping = false;
    this.hurtUntil = now + 350;
    this.stompSafeUntil = now + 700;
    this.setVelocity(dir * 230, -300);
  }

  hurt(dmg: number, fromX: number, knockback = true): void {
    const now = this.scene.time.now;
    if (this.dead || this.victory || this.isMonkey || now < this.invulnUntil) return;
    this.health -= dmg;
    this.invulnUntil = now + TUNING.player.iframes;
    if (knockback) {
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
    if (this.isMonkey || this.sz !== 1) this.setScale(1 / ART);
    this.monkeyUntil = 0;
    this.meter = 0;
    this.health = this.maxHealth;
    this.dead = false;
    this.stomping = false;
    this.enableBody(true, x, y, true, true);
    this.setVelocity(0, 0);
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1);
    this.invulnUntil = this.scene.time.now + 1500;
  }

  /** Collapse in place (still falling under gravity) and fade out just before respawn. */
  die(fadeAfter: number): void {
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
    if (this.dead) return;
    if (this.monkeyUntil) this.endMonkey();
    this.victory = 'down';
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
      this.nextShot = time + (power === 'grenade' ? TUNING.grenade.cooldown : TUNING.candle.cooldown);
      const aim = c.aim ?? new Phaser.Math.Vector2(this.facing, 0);
      if (Math.abs(aim.x) > 0.2) this.facing = Math.sign(aim.x);
      const fx = this.x + this.facing * 6 * this.sz;
      const fy = this.body.top + 9 * this.sz;
      if (power === 'grenade') this.scene.fireGrenade(fx, fy, aim, c.aimPoint);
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
