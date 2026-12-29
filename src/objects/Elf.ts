import Phaser from 'phaser';
import { ART, TUNING } from '../config';
import { Enemy } from './Enemy';
import type { GameScene } from '../scenes/GameScene';
import type { ElfDef } from '../levels/suburbs';

type ElfState = 'patrol' | 'windup' | 'swipe';

export class Elf extends Enemy {
  private dir = 1;
  private mode: ElfState = 'patrol';
  private modeUntil = 0;
  private nextAttack = 0;
  private minX: number;
  private maxX: number;
  private variant: number;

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
        }
        break;
      }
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
}
