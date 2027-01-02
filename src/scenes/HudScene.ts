import Phaser from 'phaser';
import { ART, FONT, FONT_SCALE, TUNING, UI_ZOOM } from '../config';
import { GameState } from '../systems/GameState';
import { snow, uiCam } from './menu';
import type { GameScene } from './GameScene';

export class HudScene extends Phaser.Scene {
  private game_!: GameScene;
  private g!: Phaser.GameObjects.Graphics;
  private texts: Record<string, Phaser.GameObjects.Text> = {};
  private powerIcon!: Phaser.GameObjects.Image;
  private toast!: Phaser.GameObjects.Text;
  private toastTween?: Phaser.Tweens.Tween;

  constructor() {
    super('Hud');
  }

  create(): void {
    uiCam(this);
    this.game_ = this.scene.get('Game') as GameScene;
    snow(this);
    this.g = this.add.graphics();
    const t = (key: string, x: number, y: number, size = 8, color = '#ffffff', ox = 0) =>
      (this.texts[key] = this.add
        .text(x, y, '', { fontFamily: FONT, resolution: UI_ZOOM, fontSize: `${size * FONT_SCALE}px`, color, stroke: '#000000', strokeThickness: 3 })
        .setOrigin(ox, 0));
    t('hp', 16, 14);
    t('meter', 16, 42, 8, '#ffd43b');
    t('decor', 944, 14, 8, '#ffffff', 1);
    t('collect', 944, 42, 8, '#ffffff', 1);
    t('boss', 944, 56, 8, '#ffffff', 1);
    t('power', 60, 78, 8, '#ffd43b');
    t('bossName', 480, 488, 8, '#ffd43b', 0.5);
    this.powerIcon = this.add.image(36, 84, 'pickup_menorah').setScale(2 / ART).setVisible(false);
    this.toast = this.add
      .text(480, 120, '', { fontFamily: FONT, resolution: UI_ZOOM, fontSize: `${16 * FONT_SCALE}px`, color: '#ffffff', stroke: '#000000', strokeThickness: 5, align: 'center' })
      .setOrigin(0.5)
      .setAlpha(0);
    this.game_.events.on('toast', this.showToast, this);
    this.events.once('shutdown', () => this.game_.events.off('toast', this.showToast, this));
  }

  private showToast(text: string, color = '#ffffff', ms = 1800): void {
    this.toastTween?.stop();
    this.toast.setText(text).setColor(color).setAlpha(1).setFontSize((text.length > 28 ? 10 : 16) * FONT_SCALE);
    this.toastTween = this.tweens.add({ targets: this.toast, alpha: 0, delay: ms, duration: 400 });
  }

  private bar(x: number, y: number, w: number, h: number, frac: number, color: number, back = 0x212529): void {
    const g = this.g;
    g.fillStyle(0x000000, 1).fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(back, 1).fillRect(x, y, w, h);
    g.fillStyle(color, 1).fillRect(x, y, Math.round(w * Phaser.Math.Clamp(frac, 0, 1)), h);
    g.fillStyle(0xffffff, 0.25).fillRect(x, y, Math.round(w * Phaser.Math.Clamp(frac, 0, 1)), 2);
  }

  update(time: number): void {
    const gs = this.game_;
    const p = gs.player;
    if (!p || gs.scene.isPaused()) return;
    const g = this.g;
    g.clear();
    g.fillStyle(0x000000, 0.45).fillRoundedRect(6, 6, 252, 104, 6).fillRoundedRect(640, 6, 314, 66, 6);

    // health
    this.texts.hp.setText(`HP ${Math.ceil(p.health)}/${p.maxHealth}`);
    this.bar(16, 26, 230, 8, p.health / p.maxHealth, 0xe03131);

    // atheist power meter / monkey timer
    if (p.isMonkey) {
      const left = (p.monkeyUntil - time) / TUNING.monkey.duration;
      this.texts.meter.setText(`GIANT MONKEY ${((p.monkeyUntil - time) / 1000).toFixed(1)}s`);
      this.bar(16, 54, 230, 8, left, Math.floor(time / 120) % 2 ? 0xffd43b : 0xff922b);
    } else {
      const bonus = GameState.save.meterBonus;
      this.texts.meter.setText(`ATHEIST POWER${bonus ? ` (+${Math.round(bonus * 100)}% FILL)` : ''}`);
      this.bar(16, 54, 230, 8, p.meter / TUNING.meter.max, 0xffd43b);
    }

    // ranged power
    const power = GameState.save.powers[p.activePower];
    this.powerIcon.setVisible(!!power).setTexture(power === 'grenade' ? 'pickup_muhindi' : power === 'hammer' ? 'pickup_hammer' : 'pickup_menorah');
    const many = GameState.save.powers.length > 1 ? '  (Q SWITCH)' : '';
    this.texts.power.setText(power ? `${power === 'grenade' ? 'CORN GRENADES' : power === 'hammer' ? 'HAMMER & SICKLE' : 'CANDLES'}  K / R-CLICK${many}` : 'NO POWER YET');
    this.texts.power.setColor(power ? '#ffd43b' : '#868e96');

    // quota / collectibles / boss checklist
    const pct = gs.totalValue ? gs.destroyedValue / gs.totalValue : 0;
    const quota = TUNING.quota;
    const check = (ok: boolean) => (ok ? '[X]' : '[ ]');
    this.texts.decor.setText(`${check(gs.quotaMet)} DECOR ${Math.floor(pct * 100)}% / ${quota * 100}%`);
    this.texts.decor.setColor(gs.quotaMet ? '#69db7c' : '#ffffff');
    const x0 = 650;
    const w = 294;
    this.bar(x0, 28, w, 6, pct, gs.quotaMet ? 0x69db7c : 0x51cf66);
    g.fillStyle(0xffffff, 1).fillRect(x0 + Math.round(w * quota), 24, 2, 14);
    const total = gs.level.pickups.length;
    const allFound = gs.collected.size >= total;
    this.texts.collect.setText(`${check(allFound)} COLLECTIBLES ${gs.collected.size}/${total}`);
    this.texts.collect.setColor(allFound ? '#69db7c' : '#ffffff');
    this.texts.boss.setText(`${check(gs.bossDefeated)} BOSS: ${gs.level.bossName}`);
    this.texts.boss.setColor(gs.bossDefeated ? '#69db7c' : '#ffffff');

    // boss bar
    const showBoss = gs.bossActive && gs.boss.alive;
    this.texts.bossName.setVisible(showBoss).setText(gs.level.bossName);
    if (showBoss) this.bar(230, 502, 500, 12, gs.boss.health / gs.boss.maxHealth, 0xffd43b, 0x3b2f2f);
  }
}
