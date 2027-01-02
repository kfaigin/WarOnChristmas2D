import Phaser from 'phaser';
import { FONT, TUNING } from '../config';
import type { ElevatorDef, EscalatorDef, LevelDef } from '../levels/suburbs';
import type { Controls } from '../systems/Controls';
import type { GameScene } from '../scenes/GameScene';
import { sfx } from '../systems/sfx';

interface Elevator {
  def: ElevatorDef;
  seq: number[];
  idx: number;
  y: number;
  moving: boolean;
  stopAt: number;
  until: number;
  cab: Phaser.GameObjects.Image;
  doorL: Phaser.GameObjects.Image;
  doorR: Phaser.GameObjects.Image;
}

/** Mall escalators and elevators: the only way between floors. Press UP (or DOWN at an escalator top) to board. */
export class Transit {
  private readonly scene: GameScene;
  private readonly escalators: EscalatorDef[];
  private readonly elevators: Elevator[] = [];
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly hint: Phaser.GameObjects.Text;
  private esc: EscalatorDef | null = null;
  private u = 0;
  /** +1 riding toward the top, -1 toward the bottom. */
  private travel = 1;
  private elev: Elevator | null = null;

  constructor(scene: GameScene, L: LevelDef) {
    this.scene = scene;
    this.escalators = L.escalators ?? [];
    this.g = scene.add.graphics().setDepth(3);
    const top = (L.camTop ?? 0) + 20;
    for (const def of L.elevators ?? []) {
      const lo = def.floors[0];
      scene.add.tileSprite(def.x, (top + lo) / 2, 30, lo - top, 'tile_shaft').setTileScale(1 / 4).setDepth(3);
      const seq = [...def.floors.keys(), ...[...def.floors.keys()].slice(1, -1).reverse()];
      const idx = def.phase % seq.length;
      const y = def.floors[seq[idx]];
      const cab = scene.add.image(def.x, y, 'elev_cab').setOrigin(0.5, 1).setScale(1 / 4).setDepth(19);
      const doorL = scene.add.image(def.x, y - 2, 'elev_door').setOrigin(1, 1).setScale(1 / 4).setDepth(22);
      const doorR = scene.add.image(def.x, y - 2, 'elev_door').setOrigin(0, 1).setScale(1 / 4).setDepth(22);
      this.elevators.push({ def, seq, idx, y, moving: false, stopAt: 0, until: 0, cab, doorL, doorR });
    }
    this.hint = scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '24px', color: '#ffffff', stroke: '#000000', strokeThickness: 5 })
      .setOrigin(0.5, 1).setScale(0.25).setDepth(30).setVisible(false);
  }

  get riding(): '' | 'escalator' | 'elevator' {
    return this.elev ? 'elevator' : this.esc ? 'escalator' : '';
  }

  private doorsOpen(e: Elevator, time: number): boolean {
    const D = TUNING.elevator.doorMs;
    return !e.moving && time >= e.stopAt + D && time <= e.until - D;
  }

  /** Runs every frame: moves elevators and redraws escalators. */
  tick(time: number, delta: number): void {
    const E = TUNING.elevator;
    const dt = Math.min(delta, 50) / 1000;
    for (const e of this.elevators) {
      if (!e.moving && time >= e.until) {
        e.moving = true;
        e.idx = (e.idx + 1) % e.seq.length;
      }
      if (e.moving) {
        const ty = e.def.floors[e.seq[e.idx]];
        const step = E.speed * dt;
        e.y = Math.abs(ty - e.y) <= step ? ty : e.y + Math.sign(ty - e.y) * step;
        if (e.y === ty) {
          e.moving = false;
          e.stopAt = time;
          e.until = time + E.stopMs;
          if (this.elev === e) sfx.ding();
        }
      }
      const D = E.doorMs;
      const open = e.moving ? 0 : Phaser.Math.Clamp(Math.min(time - e.stopAt, e.until - time) / D, 0, 1);
      e.cab.y = e.y;
      e.doorL.setPosition(e.def.x - open * 10, e.y - 2);
      e.doorR.setPosition(e.def.x + open * 10, e.y - 2);
      e.doorL.setAlpha(1 - open * 0.7);
      e.doorR.setAlpha(1 - open * 0.7);
    }
    this.draw(time);
  }

  private draw(time: number): void {
    const g = this.g.clear();
    for (const s of this.escalators) {
      const sx = Math.sign(s.xt - s.xb);
      g.fillStyle(0x495057, 1);
      g.fillPoints([
        { x: s.xb - sx * 8, y: s.yb }, { x: s.xt, y: s.yt }, { x: s.xt + sx * 8, y: s.yt },
        { x: s.xt + sx * 8, y: s.yt + 6 }, { x: s.xt, y: s.yt + 6 }, { x: s.xb, y: s.yb },
      ].map((p) => new Phaser.Geom.Point(p.x, p.y)), true);
      // moving step lines
      const len = Math.abs(s.xt - s.xb);
      const off = (((time / 1000) * TUNING.escalator.belt) % 6) * (s.up ? 1 : -1);
      g.lineStyle(0.6, 0xced4da, 1);
      for (let d = ((off % 6) + 6) % 6; d < len; d += 6) {
        const t = d / len;
        const x = s.xb + (s.xt - s.xb) * t;
        const y = s.yb + (s.yt - s.yb) * t;
        g.lineBetween(x, y, x, y + 2.5);
      }
      // glass balustrade and handrail
      g.fillStyle(0xa5d8ff, 0.25);
      g.fillPoints([
        { x: s.xb - sx * 8, y: s.yb }, { x: s.xb - sx * 8, y: s.yb - 11 }, { x: s.xt + sx * 2, y: s.yt - 11 }, { x: s.xt + sx * 2, y: s.yt },
      ].map((p) => new Phaser.Geom.Point(p.x, p.y)), true);
      g.lineStyle(1.4, 0x212529, 1);
      g.lineBetween(s.xb - sx * 8, s.yb - 11, s.xt + sx * 2, s.yt - 11);
      // direction arrow at the foot
      g.fillStyle(s.up ? 0x51cf66 : 0xff6b6b, 1);
      const ax = s.xb - sx * 4;
      const ay = s.yb - 16;
      g.fillTriangle(ax - 2.5, ay + (s.up ? 2 : -2), ax + 2.5, ay + (s.up ? 2 : -2), ax, ay + (s.up ? -2 : 2));
    }
  }

  private place(x: number, bottom: number): void {
    const p = this.scene.player;
    const b = p.body;
    // Body.reset() leaves body.center without the body offset until the next physics step, so work the offset out
    // the way Arcade does: body.x = sprite.x + scaleX * (offset.x - displayOriginX).
    const cx = p.scaleX * (b.offset.x - p.displayOriginX) + b.width / 2;
    const by = p.scaleY * (b.offset.y - p.displayOriginY) + b.height;
    b.reset(x - cx, bottom - by);
  }

  private setFree(on: boolean): void {
    const b = this.scene.player.body;
    b.setAllowGravity(on);
    b.checkCollision.none = !on;
    b.setVelocity(0, 0);
  }

  /** Forced off (death, respawn, boss cutscene). */
  release(): void {
    if (!this.riding) return;
    this.esc = null;
    if (this.elev) sfx.muzak(false);
    this.elev = null;
    this.setFree(true);
  }

  /** Boarding checks and riding; returns true while the player is on an escalator or in an elevator. */
  update(c: Controls, time: number, delta: number): boolean {
    const p = this.scene.player;
    this.hint.setVisible(false);
    if (this.esc) return this.rideEscalator(c, delta);
    if (this.elev) return this.rideElevator(c, time);
    if (!p.onGround) return false;
    const bottom = p.body.bottom;
    const x = p.body.center.x;
    for (const s of this.escalators) {
      const sx = Math.sign(s.xt - s.xb);
      if (Math.abs(bottom - s.yb) < 3 && Math.abs(x - (s.xb - sx * 4)) < 9) {
        this.showHint(s.xb - sx * 4, s.yb - 24, s.up ? '▲ UP' : '▲ (AGAINST)');
        if (c.upPressed) return this.boardEscalator(s, 0);
      }
      if (Math.abs(bottom - s.yt) < 3 && Math.abs(x - (s.xt + sx * 4)) < 9) {
        this.showHint(s.xt + sx * 4, s.yt - 24, s.up ? '▼ (AGAINST)' : '▼ DOWN');
        if (c.down) return this.boardEscalator(s, 1);
      }
    }
    for (const e of this.elevators) {
      if (Math.abs(bottom - e.y) < 3 && Math.abs(x - e.def.x) < 12 && this.doorsOpen(e, time)) {
        this.showHint(e.def.x, e.y - 36, '▲ ELEVATOR');
        if (c.upPressed) {
          this.elev = e;
          this.setFree(false);
          this.place(e.def.x, e.y - 2);
          sfx.muzak(true);
          return true;
        }
      }
    }
    return false;
  }

  private showHint(x: number, y: number, text: string): void {
    this.hint.setText(text).setPosition(x, y).setVisible(true);
  }

  private boardEscalator(s: EscalatorDef, u: number): boolean {
    this.esc = s;
    this.u = u;
    this.travel = u === 0 ? 1 : -1;
    this.setFree(false);
    return true;
  }

  private rideEscalator(c: Controls, delta: number): boolean {
    const s = this.esc!;
    const p = this.scene.player;
    const dt = Math.min(delta, 50) / 1000;
    const sx = Math.sign(s.xt - s.xb);
    const len = Math.abs(s.xt - s.xb);
    const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    const belt = (TUNING.escalator.belt / len) * (s.up ? 1 : -1);
    // Going against the belt you always walk, at a crawl; going with it, holding the direction walks faster.
    const against = (s.up ? 1 : -1) !== this.travel;
    const walking = against || dir * sx * this.travel > 0;
    const walk = walking ? (this.travel * TUNING.escalator.walk) / len : 0;
    this.u += (belt + walk) * dt;
    p.facing = sx * this.travel;
    p.setFlipX(p.facing < 0);
    const pre = p.isMonkey ? 'm' : 'p';
    p.play(walking ? `${pre}_run` : `${pre}_idle`, true);
    if (this.u >= 1 || this.u <= 0) {
      const top = this.u >= 1;
      this.esc = null;
      this.setFree(true);
      if (top) this.place(s.xt + sx * 7, s.yt);
      else this.place(s.xb - sx * 7, s.yb);
      p.body.setVelocityX((top ? sx : -sx) * 60);
      return true;
    }
    this.place(s.xb + (s.xt - s.xb) * this.u, s.yb + (s.yt - s.yb) * this.u);
    return true;
  }

  private rideElevator(c: Controls, time: number): boolean {
    const e = this.elev!;
    const p = this.scene.player;
    this.place(e.def.x, e.y - 2);
    p.facing = 1;
    p.setFlipX(false);
    p.play(p.isMonkey ? 'm_idle' : 'p_idle', true);
    if (this.doorsOpen(e, time)) {
      this.showHint(e.def.x, e.y - 36, '◀ EXIT ▶');
      const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
      if (dir) {
        this.elev = null;
        sfx.muzak(false);
        this.setFree(true);
        this.place(e.def.x + dir * 16, e.y);
        p.facing = dir;
        p.body.setVelocityX(dir * 100);
      }
    }
    return true;
  }
}
