import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';
import type { ElfDef } from '../levels/suburbs';
import { GameState } from '../systems/GameState';
import { glitter } from '../systems/effects';
import { sfx } from '../systems/sfx';

type ElfState = 'patrol' | 'windup' | 'swipe' | 'aim' | 'throw';

export class Elf extends Enemy {
  private dir = 1;
  private mode: ElfState = 'patrol';
  private modeUntil = 0;
  private nextAttack = 0;
  private nextThrow = 0;
  private minX: number;
  private maxX: number;
  private variant: number;
  private glow: Phaser.GameObjects.Image;
  private glowPhase = Math.random() * Math.PI * 2;

  constructor(scene: GameScene, def: ElfDef) {
    const t = TUNING.elf;
    const hp = Math.round(Phaser.Math.Linear(t.minHealth, t.maxHealth, Phaser.Math.Clamp((def.scale - 0.8) / 0.7, 0, 1)) / 5) * 5;
    super(scene, def.x, def.y - 8 * def.scale, `elf${def.variant}_walk0`, hp);
    this.variant = def.variant;
    this.minX = def.minX;
    this.maxX = def.maxX;
    this.contactDamage = t.contact;
    this.setScale(def.scale / ART);
    this.body.setSize(8 * ART, 14 * ART).setOffset(10 * ART, 2 * ART);
    this.setDepth(15);
    this.dir = Math.random() > 0.5 ? 1 : -1;
    this.play(`elf${this.variant}_walk`);
    this.glow = scene.add.image(this.x, this.y, `${this.texture.key}_glow`).setDepth(14);
    scene.events.on('postupdate', this.syncGlow, this);
    this.once(Phaser.GameObjects.Events.DESTROY, () => scene.events.off('postupdate', this.syncGlow, this));
  }

  /** Magical pulsing halo so elves stand out against the busy, festive scenery. Synced after physics moves the elf. */
  private syncGlow(time: number): void {
    const g = this.glow;
    g.setVisible(this.visible);
    if (!this.visible) return;
    g.setTexture(`${this.texture.key}_glow`).setPosition(this.x, this.y).setScale(this.scaleX).setFlipX(this.flipX);
    g.setAlpha(0.6 + 0.4 * Math.sin(time / 260 + this.glowPhase));
  }

  protected defeat(): void {
    glitter(this.scene, this.x, this.y - this.displayHeight / 2, Math.max(0.8, this.sz));
    super.defeat();
    this.scene.events.off('postupdate', this.syncGlow, this);
    this.glow.destroy();
  }

  protected defeatSound(): void {
    sfx.elfDie();
  }

  tick(time: number): void {
    if (!this.alive) return;
    if (time < this.stunUntil) return;
    const player = this.scene.player;
    const dx = player.x - this.x;
    const reach = 14 * this.sz + 10;
    const sameLevel = Math.abs(player.body.bottom - this.body.bottom) < 14 * this.sz;

    switch (this.mode) {
      case 'patrol': {
        if (this.x < this.minX) this.dir = 1;
        else if (this.x > this.maxX) this.dir = -1;
        this.setVelocityX(this.dir * TUNING.elf.speed);
        this.setFlipX(this.dir < 0);
        if (!this.anims.isPlaying) this.play(`elf${this.variant}_walk`);
        if (!player.dead && sameLevel && Math.abs(dx) < reach && time >= this.nextAttack) {
          this.mode = 'windup';
          this.modeUntil = time + 420;
          this.dir = Math.sign(dx) || 1;
          this.setFlipX(this.dir < 0);
          this.setVelocityX(0);
          this.stop();
          this.setTexture(`elf${this.variant}_windup`);
        } else if (this.canThrow(time, dx, player.y - this.y)) {
          this.mode = 'aim';
          this.modeUntil = time + 520;
          this.dir = Math.sign(dx) || 1;
          this.setFlipX(this.dir < 0);
          this.setVelocityX(0);
          this.stop();
          this.setTexture(`elf${this.variant}_windup`);
        }
        break;
      }
      case 'aim':
        this.setVelocityX(0);
        this.setTint(Math.floor(time / 70) % 2 ? 0xfff0a0 : 0xffffff);
        if (time >= this.modeUntil) {
          this.clearTint();
          this.mode = 'throw';
          this.modeUntil = time + 260;
          this.setTexture(`elf${this.variant}_swipe`);
          const lead = Phaser.Math.Clamp(player.body.velocity.x * 0.25, -40, 40);
          this.scene.throwCandyCane(this.x + this.dir * 6 * this.sz, this.body.top + 2, player.x + lead, player.body.center.y);
          this.nextThrow = time + TUNING.elf.caneCooldown * Phaser.Math.FloatBetween(0.8, 1.3);
        }
        break;
      case 'throw':
      case 'windup':
        this.setVelocityX(0);
        this.setTint(Math.floor(time / 70) % 2 ? 0xffa8a8 : 0xffffff);
        if (time >= this.modeUntil) {
          this.clearTint();
          this.mode = 'swipe';
          this.modeUntil = time + 180;
          this.setTexture(`elf${this.variant}_swipe`);
          const w = 14 * this.sz;
          const rect = new Phaser.Geom.Rectangle(
            this.dir > 0 ? this.x : this.x - w,
            this.body.top,
            w,
            this.body.height,
          );
          this.scene.enemyAttack(rect, TUNING.elf.swipe, this.x);
        }
        break;
      case 'swipe':
        if (time >= this.modeUntil) {
          this.mode = 'patrol';
          this.nextAttack = time + 800;
          this.play(`elf${this.variant}_walk`);
        }
        break;
    }
  }

  /** Elves only start lobbing their candy canes once the player can shoot back. */
  private canThrow(time: number, dx: number, dy: number): boolean {
    if (time < this.nextThrow || this.scene.player.dead || GameState.save.powers.length === 0) return false;
    if (Math.abs(dx) > TUNING.elf.caneRange || Math.abs(dy) > 90) return false;
    return this.scene.cameras.main.worldView.contains(this.x, this.y);
  }
}
