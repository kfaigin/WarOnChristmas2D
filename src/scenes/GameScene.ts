import Phaser from 'phaser';
import { ART, GAME_H, GAME_W, SCENERY_RES, TUNING, ZOOM, FONT } from '../config';
import { generateHouse, HOUSE_STYLES } from '../art/scenery';
import { addSkaters, generateBuilding } from '../art/town';
import { generateMallArt } from '../art/mall';
import { Transit } from '../objects/Transit';
import { makeMallMob } from '../objects/MallMobs';
import { LevelDef, PickupDef } from '../levels/suburbs';
import { buildLevel } from '../levels';
import { Player } from '../objects/Player';
import { Decoration } from '../objects/Decoration';
import { Enemy } from '../objects/Enemy';
import { Elf } from '../objects/Elf';
import { Reindeer } from '../objects/Reindeer';
import { Beacon } from '../objects/Beacon';
import { MariaCandy } from '../objects/MariaCandy';
import { Santa } from '../objects/Santa';
import { Fairy } from '../objects/Fairy';
import { WalkingTree } from '../objects/WalkingTree';
import { Controls } from '../systems/Controls';
import { IS_TOUCH, showTouchControls } from '../systems/touch';
import { GameState } from '../systems/GameState';
import { burst, chips, floatText } from '../systems/effects';
import { sfx } from '../systems/sfx';
import { Announcement, HAMMER_INTRO, MENORAH_INTRO, MUHINDI_INTRO } from './AnnounceScene';

interface PickupObj {
  def: PickupDef;
  sprite: Phaser.GameObjects.Image;
  revealed: boolean;
}
interface CheckpointObj {
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  on: boolean;
}

const PLATFORM_TEX: Record<string, [string, number]> = {
  porch: ['tile_porch', 6],
  balcony: ['tile_balcony', 6],
  roof: ['tile_roof', 8],
  hedge: ['tile_hedge', 10],
  awning: ['tile_awning', 6],
  stone: ['tile_stone', 8],
  wood: ['tile_wood', 6],
  metal: ['tile_metal', 5],
  ice: ['tile_iceplat', 6],
  candy: ['tile_candy', 6],
};

const bodyRect = (b: Phaser.Physics.Arcade.Body) => new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height);

export class GameScene extends Phaser.Scene {
  level!: LevelDef;
  player!: Player;
  controls!: Controls;
  boss!: Beacon | MariaCandy | Santa;
  levelId = 'suburbs';
  private grenades!: Phaser.Physics.Arcade.Group;
  decorations: Decoration[] = [];
  enemies: Enemy[] = [];
  pickups: PickupObj[] = [];
  checkpoints: CheckpointObj[] = [];
  collected = new Set<string>();
  totalValue = 0;
  destroyedValue = 0;
  bossActive = false;
  bossDefeated = false;
  cleared = false;
  /** Boss-kill cutscene: things still to happen (boss explodes, player reaches the ground) before the fist goes up. */
  private cheerWaits = 0;
  private playerDown = false;
  quotaAnnounced = false;
  startTime = 0;

  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private oneWays!: Phaser.Physics.Arcade.StaticGroup;
  private shots!: Phaser.Physics.Arcade.Group;
  private enemyShots!: Phaser.Physics.Arcade.Group;
  private gate!: Phaser.Physics.Arcade.Image;
  private arenaLocked = true;
  private lockToastAt = 0;
  private skyline!: Phaser.GameObjects.TileSprite;
  private respawn = { x: 0, y: 0 };
  private lookAhead = 0;
  private ramReadyAt = new Map<object, number>();

  constructor() {
    super('Game');
  }

  init(data?: { level?: string }): void {
    if (data?.level) this.levelId = data.level;
  }

  create(): void {
    this.decorations = [];
    this.enemies = [];
    this.pickups = [];
    this.checkpoints = [];
    this.collected = new Set();
    this.totalValue = 0;
    this.destroyedValue = 0;
    this.bossActive = false;
    this.bossDefeated = false;
    this.cleared = false;
    this.cheerWaits = 0;
    this.playerDown = false;
    this.quotaAnnounced = false;
    this.ramReadyAt = new Map();
    this.startTime = this.time.now;

    const L = (this.level = buildLevel(this.levelId));
    const G = L.groundY;
    this.physics.world.setBounds(0, -200, L.width, L.height + 400);
    this.physics.world.setBoundsCollision(true, true, false, false);

    const cam = this.cameras.main;
    cam.setZoom(ZOOM).setBounds(0, L.camTop ?? 0, L.width, L.height - (L.camTop ?? 0));
    this.hammerShot = undefined;
    this.nextStampede = 0;
    this.stampeders = [];
    this.stampedeLane = undefined;
    this.stampedeSpawned = false;
    this.stampedeMask = undefined;

    // backdrop
    this.add.image(GAME_W / 2, GAME_H / 2, 'sky').setDisplaySize(480, 270).setScrollFactor(0).setDepth(-20);
    this.skyline = this.add.tileSprite(GAME_W / 2, GAME_H / 2 + 135, 480, 90, L.skyline).setOrigin(0.5, 1).setScrollFactor(0).setDepth(-19);
    this.skyline.setTileScale(90 / this.textures.get(L.skyline).getSourceImage().height);

    // houses
    const allHouses = [...L.houses, ...L.backdropHouses];
    allHouses.forEach((h, i) => {
      const style = HOUSE_STYLES[h.tier][i % 2];
      generateHouse(this, h.key, h.w, h.wallTop, h.peak, h.floors, style, 100 + i);
      this.add.image(h.x, G, h.key).setOrigin(0, 1).setScale(1 / SCENERY_RES).setDepth(h.key === 'house_arena' ? 1 : 2);
    });

    for (const b of L.buildings) {
      generateBuilding(this, b);
      this.add.image(b.x, G, b.key).setOrigin(0, 1).setScale(1 / SCENERY_RES).setDepth(b.key === 'bld_arena' ? 1 : 2);
      if (b.kind === 'rink') addSkaters(this, b, G);
    }

    if (L.stores) {
      generateMallArt(this, L);
      const open = L.stores.filter((st) => st.kind === 'court' || st.kind === 'santa').map((st) => [st.x, st.x + st.w]).sort((a, b) => a[0] - b[0]);
      const segs: [number, number][] = [];
      let x0 = 0;
      for (const [a, b] of open) {
        if (a > x0) segs.push([x0, a]);
        x0 = Math.max(x0, b);
      }
      if (x0 < L.width) segs.push([x0, L.width]);
      for (const f of [G, G - 80, G - 160]) {
        for (const [a, b] of segs) this.add.tileSprite((a + b) / 2, f - 36, b - a, 72, 'mall_back').setTileScale(1 / SCENERY_RES).setDepth(-18);
      }
      for (const st of L.stores) {
        const big = st.kind === 'court' || st.kind === 'santa';
        this.add.image(st.x, st.y, st.key).setOrigin(0, 1).setScale(1 / SCENERY_RES).setDepth(big ? -17 : 1);
      }
    }
    this.transit = L.escalators || L.elevators ? new Transit(this, L) : undefined;

    // terrain
    this.solids = this.physics.add.staticGroup();
    this.oneWays = this.physics.add.staticGroup();
    for (const [x1, x2] of L.ground) {
      const ts = this.add.tileSprite((x1 + x2) / 2, G + 32, x2 - x1, 64, L.groundTex?.[1] ?? 'tile_dirt').setTileScale(1 / SCENERY_RES).setDepth(6);
      this.solids.add(ts);
      this.add.tileSprite((x1 + x2) / 2, G + 8, x2 - x1, 16, L.groundTex?.[0] ?? 'tile_ground').setTileScale(1 / SCENERY_RES).setDepth(6);
    }
    const BLOCK_TEX = { slab: 'tile_mallslab', wall: 'tile_mallwall', ceiling: 'tile_mallceil' } as const;
    for (const b of L.blocks ?? []) {
      const ts = this.add.tileSprite((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2, b.x2 - b.x1, b.y2 - b.y1, BLOCK_TEX[b.kind]).setTileScale(1 / SCENERY_RES).setDepth(b.kind === 'wall' ? 8 : 6);
      this.solids.add(ts);
    }
    for (const w of L.wet ?? []) this.add.rectangle((w.x1 + w.x2) / 2, w.y - 0.4, w.x2 - w.x1, 1.2, 0x74c0fc, 0.7).setDepth(6.2);
    for (const [x1, x2] of L.ice) {
      this.add.tileSprite((x1 + x2) / 2, G + 5, x2 - x1, 10, 'tile_ice').setTileScale(1 / SCENERY_RES).setDepth(6.1);
    }
    for (const p of L.platforms) {
      const [key, th] = PLATFORM_TEX[p.kind];
      const ts = this.add.tileSprite((p.x1 + p.x2) / 2, p.y + th / 2, p.x2 - p.x1, th, key).setTileScale(1 / SCENERY_RES).setDepth(5);
      this.oneWays.add(ts);
      const b = ts.body as Phaser.Physics.Arcade.StaticBody;
      b.checkCollision.down = false;
      b.checkCollision.left = false;
      b.checkCollision.right = false;
    }

    // decorations
    for (const def of L.props) {
      const d = new Decoration(this, def);
      this.decorations.push(d);
      this.totalValue += d.value;
    }
    if (L.blocks) {
      const cords = this.add.graphics().setDepth(4).lineStyle(0.5, 0xadb5bd, 1);
      for (const d of this.decorations) {
        if (d.kind !== 'ornament' && d.kind !== 'snowflake' && d.kind !== 'salebanner') continue;
        const top = d.getBounds().top;
        const ceil = Math.max(...L.blocks.filter((b) => b.kind !== 'wall' && d.x >= b.x1 && d.x <= b.x2 && b.y2 <= top + 1).map((b) => b.y2));
        if (Number.isFinite(ceil)) cords.lineBetween(d.x, ceil, d.x, top + 1);
      }
    }

    // pickups
    for (const def of L.pickups) {
      const owned = def.type === 'menorah' ? GameState.hasPower('menorah') : def.type === 'muhindi' ? GameState.hasPower('grenade') : def.type === 'hammer' ? GameState.hasPower('hammer') : GameState.save.minorsCollected.includes(def.id);
      if (owned) {
        this.collected.add(def.id);
        continue;
      }
      const key = def.type === 'menorah' ? 'pickup_menorah' : def.type === 'muhindi' ? 'pickup_muhindi' : def.type === 'hammer' ? 'pickup_hammer' : def.type === 'health' ? 'pickup_health' : 'pickup_meter';
      const sprite = this.add.image(def.x, def.y, key).setScale(1 / ART).setDepth(def.hidden ? 7 : 12);
      this.tweens.add({ targets: sprite, y: def.y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      if (def.hidden) sprite.setVisible(false);
      this.pickups.push({ def, sprite, revealed: !def.hidden });
    }

    // checkpoints
    L.checkpoints.forEach((cp, i) => {
      const sprite = this.add.image(cp.x, cp.y, (L.checkpointTex ?? ['checkpoint_off', 'checkpoint_on'])[i === 0 ? 1 : 0]).setOrigin(0.5, 1).setScale(1 / ART).setDepth(7);
      this.checkpoints.push({ ...cp, sprite, on: i === 0 });
    });
    this.respawn = { x: L.start.x, y: L.start.y };

    // actors
    this.player = new Player(this, L.start.x, L.start.y);
    for (const def of L.elves) this.enemies.push(new Elf(this, def));
    for (const def of L.mobs) this.enemies.push(makeMallMob(this, def) ?? (def.type === 'fairy' ? new Fairy(this, def) : new WalkingTree(this, def)));
    this.boss = L.boss === 'maria' ? new MariaCandy(this, L.arena.bossX, G - 22)
      : L.boss === 'santa' ? new Santa(this, L.arena.bossX, G - 28)
      : new Beacon(this, L.arena.bossX, G - 22);
    this.gate = this.physics.add.staticImage(L.arena.x1 + 6, G - 48, 'gate').setDepth(9).setScale(1 / SCENERY_RES).refreshBody();
    this.arenaLocked = true;
    this.lockToastAt = 0;

    // projectiles
    this.shots = this.physics.add.group({ allowGravity: false });
    this.enemyShots = this.physics.add.group();
    this.grenades = this.physics.add.group();

    // collisions
    const canLand = () => this.time.now >= this.player.dropUntil;
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.collider(this.player, this.gate);
    this.physics.add.collider(this.player, this.oneWays, undefined, canLand);
    this.physics.add.collider(this.enemies, this.solids);
    this.physics.add.collider(this.enemies, this.oneWays);
    this.physics.add.collider(this.boss, this.solids);
    this.physics.add.collider(this.boss, this.gate);
    this.physics.add.collider(this.boss, this.oneWays, undefined, (_b, plat) =>
      this.boss.canLandOn((plat as Phaser.GameObjects.TileSprite).body as Phaser.Physics.Arcade.StaticBody),
    );
    this.physics.add.collider(this.shots, this.solids, (s) => s.destroy());
    // Checked in the physics step too: fast icicles would otherwise hit the ground before the player's head.
    this.physics.add.overlap(this.enemyShots, this.player, (_p, s) => this.shotHitsPlayer(s as Phaser.Physics.Arcade.Image));
    this.physics.add.collider(this.enemyShots, this.solids, (s) => this.enemyShotLanded(s as Phaser.Physics.Arcade.Image));
    this.physics.add.collider(this.grenades, this.solids, (g) => this.explodeGrenade(g as Phaser.Physics.Arcade.Image));
    this.physics.add.collider(this.grenades, this.oneWays, (g) => this.explodeGrenade(g as Phaser.Physics.Arcade.Image));

    cam.startFollow(this.player, true, 0.12, 0.12);
    this.controls = new Controls(this);
    // Testing shortcut: type G O T O to warp to the last checkpoint before Beacon's arena.
    this.input.keyboard!.createCombo('GOTO', { resetOnMatch: true, maxKeyDelay: 1500 });
    this.input.keyboard!.on('keycombomatch', () => this.warpToLastCheckpoint());

    this.scene.launch('Hud');
    this.time.delayedCall(300, () => this.events.emit('toast', L.name.toUpperCase(), '#ffffff', 2200));
    this.time.delayedCall(2700, () =>
      this.events.emit('toast', 'SMASH 80% OF DECOR, FIND 5 COLLECTIBLES, BEAT THE BOSS', '#ffd43b', 3200),
    );
    this.events.once('shutdown', () => this.scene.stop('Hud'));
    const hideTouch = () => showTouchControls(false);
    const showTouch = () => showTouchControls(true);
    showTouch();
    // Scene clock jumps ahead on resume; don't let a pause eat the monkey timer.
    let pausedAt = 0;
    const onPause = () => {
      hideTouch();
      pausedAt = this.game.loop.time;
    };
    const onResume = () => {
      showTouch();
      if (this.player.monkeyUntil) this.player.monkeyUntil += this.game.loop.time - pausedAt;
    };
    this.events.on('pause', onPause);
    this.events.on('resume', onResume);
    this.events.once('shutdown', () => {
      hideTouch();
      this.boss.intro(false);
      this.events.off('pause', onPause).off('resume', onResume);
    });
  }

  /** Freeze the level behind a full-screen message until the player continues. */
  announce(a: Announcement): void {
    this.scene.launch('Announce', a);
    this.scene.pause();
  }

  /** Touch aim assist: the nearest enemy ahead of the player, within roughly a screen. */
  private autoAim(origin: { x: number; y: number }): Phaser.Math.Vector2 | null {
    const p = this.player;
    let best: Phaser.Math.Vector2 | null = null;
    let bestD = Infinity;
    for (const e of [...this.enemies, ...(this.bossActive ? [this.boss] : [])]) {
      if (!e.alive) continue;
      const v = new Phaser.Math.Vector2(e.body.center.x - origin.x, e.body.center.y - origin.y);
      if (Math.abs(v.x) > 220 || Math.abs(v.y) > 140 || (Math.abs(v.x) > 12 && Math.sign(v.x) !== p.facing)) continue;
      const d = v.lengthSq();
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best?.normalize() ?? null;
  }

  /** Mall escalators and elevators. */
  transit?: Transit;
  private hammerShot?: { img: Phaser.GameObjects.Image; dx: number; dy: number; dist: number; back: boolean; born: number; hitOut: Set<object>; hitBack: Set<object> };
  private nextStampede = 0;
  private stampeders: Phaser.GameObjects.Image[] = [];
  private stampedeLane?: NonNullable<LevelDef['stampede']>[number];
  private stampedeSpawned = false;
  private stampedeMask?: Phaser.GameObjects.Graphics;
  private safeText?: Phaser.GameObjects.Text;

  private get camTop(): number {
    return this.level.camTop ?? 0;
  }

  update(time: number, delta: number): void {
    const c = this.controls;
    const origin = { x: this.player.x, y: this.player.body.top + 9 * this.player.sz };
    c.update(origin);
    if (IS_TOUCH && !c.aim) c.aim = this.autoAim(origin);
    if (c.pausePressed) {
      this.scene.launch('Pause');
      this.scene.pause();
      return;
    }
    if (c.mutePressed) this.events.emit('toast', sfx.toggleMute() ? 'SOUND OFF' : 'SOUND ON', '#ffffff');

    if (this.bossActive) this.keepPlayerInArena();
    else if (!this.bossDefeated) this.updateArenaLock(time);
    this.transit?.tick(time, delta);
    this.player.update(c, time, delta);
    for (const e of this.enemies) e.tick(time, delta);
    this.boss.tick(time);
    this.enemies = this.enemies.filter((e) => e.alive);

    const p = this.player;
    if (!p.dead) {
      const pr = bodyRect(p.body);
      const ramming = this.monkeyRam(pr, time);
      // contact damage
      for (const e of [...this.enemies, ...(this.bossActive ? [this.boss] : [])]) {
        if (!ramming && e.alive && Phaser.Geom.Intersects.RectangleToRectangle(pr, bodyRect(e.body))) {
          if (!(p.stomping && p.body.velocity.y > 0) && time >= p.stompSafeUntil) p.hurt(e.contactDamage, e.x);
        }
      }
      this.updatePickups(pr);
      this.updateCheckpoints();
      if (p.y > this.level.height + 40) this.playerDied();
      if (!this.bossActive && !this.bossDefeated && p.x > this.level.arena.triggerX) this.startBossFight();
    }
    this.updateShots(time);
    this.updateGrenades(time, delta);
    this.updateEnemyShots(time, delta);
    this.updateHammer(time, delta);
    this.updateStampede(time, delta);

    // camera look-ahead in facing direction
    this.lookAhead = Phaser.Math.Linear(this.lookAhead, -p.facing * 48, 0.04);
    this.cameras.main.setFollowOffset(this.lookAhead, 20);
    this.skyline.tilePositionX = this.cameras.main.scrollX * 0.3;
  }

  // ---------- combat ----------

  playerHit(rect: Phaser.Geom.Rectangle, dmg: number, heavy: boolean, already?: Set<object>): void {
    const targets: Enemy[] = [...this.enemies, ...(this.bossActive ? [this.boss] : [])];
    for (const e of targets) {
      if (!e.alive || already?.has(e)) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(rect, bodyRect(e.body))) {
        already?.add(e);
        e.takeHit(dmg, this.player.x);
      }
    }
    for (const d of this.decorations) {
      if (d.broken || already?.has(d)) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(rect, d.getBounds())) {
        already?.add(d);
        if (d.hit(dmg, heavy)) this.onPropBroken(d);
      }
    }
  }

  /** Giant monkey running into enemies or decorations damages them; rammed enemies hurt the monkey a little. */
  private monkeyRam(pr: Phaser.Geom.Rectangle, time: number): boolean {
    const p = this.player;
    const M = TUNING.monkey;
    if (!p.isMonkey || Math.abs(p.body.velocity.x) < M.ramMinSpeed) return false;
    const dmg = TUNING.player.punch * p.damageMult;
    const ready = (o: object) => (this.ramReadyAt.get(o) ?? 0) <= time;
    for (const e of [...this.enemies, ...(this.bossActive ? [this.boss] : [])]) {
      if (!e.alive || !ready(e) || !Phaser.Geom.Intersects.RectangleToRectangle(pr, bodyRect(e.body))) continue;
      this.ramReadyAt.set(e, time + M.ramCooldown);
      e.takeHit(dmg, p.x);
    }
    for (const d of this.decorations) {
      if (d.broken || !ready(d) || !Phaser.Geom.Intersects.RectangleToRectangle(pr, d.getBounds())) continue;
      this.ramReadyAt.set(d, time + M.ramCooldown);
      if (d.hit(dmg, false)) this.onPropBroken(d);
    }
    return true;
  }

  /** Feet hitbox while stomping down; returns true if an enemy was hit (player bounces). */
  playerStompFall(feet: Phaser.Geom.Rectangle, dmg: number, already: Set<object>, topOnly = false): boolean {
    let hit = false;
    for (const e of [...this.enemies, ...(this.bossActive ? [this.boss] : [])]) {
      if (!e.alive || already.has(e)) continue;
      const eb = bodyRect(e.body);
      if (topOnly && eb.top < feet.y - 4) continue;
      if (Phaser.Geom.Intersects.RectangleToRectangle(feet, eb)) {
        already.add(e);
        hit = true;
        if (e === this.boss && !this.boss.acceptStomp()) {
          floatText(this, e.x, e.body.top, 'SHRUGGED OFF', '#adb5bd');
          this.player.bucked(this.towardArenaCenter(this.player.x));
          continue;
        }
        e.takeHit(dmg, this.player.x);
        sfx.stomp();
        if (e === this.boss) this.boss.afterStomp();
      }
    }
    return hit;
  }

  /** Landing on an enemy or decoration without pressing stomp: a weaker stomp that only counts from above. */
  playerFallStomp(feet: Phaser.Geom.Rectangle, dmg: number): boolean {
    let hit = this.playerStompFall(feet, dmg, new Set(), true);
    for (const d of this.decorations) {
      if (d.broken) continue;
      const b = d.getBounds();
      if (b.top < feet.y - 4 || !Phaser.Geom.Intersects.RectangleToRectangle(feet, b)) continue;
      hit = true;
      if (d.hit(dmg, false)) this.onPropBroken(d);
    }
    if (hit) this.stompDust(this.player.x, this.player.body.bottom);
    return hit;
  }

  enemyAttack(rect: Phaser.Geom.Rectangle, dmg: number, fromX: number): void {
    const p = this.player;
    if (!p.dead && Phaser.Geom.Intersects.RectangleToRectangle(rect, bodyRect(p.body))) p.hurt(dmg, fromX);
  }

  fireCandle(x: number, y: number, aim: Phaser.Math.Vector2): void {
    const s = this.shots.create(x, y, 'shot_candle') as Phaser.Physics.Arcade.Image;
    s.setScale(1 / ART).setDepth(18).setRotation(Math.atan2(aim.y, aim.x));
    s.setVelocity(aim.x * TUNING.candle.speed, aim.y * TUNING.candle.speed);
    s.setData('born', this.time.now);
    (s.body as Phaser.Physics.Arcade.Body).setSize(6 * ART, 4 * ART);
    sfx.shoot();
  }

  /** Hammer and Sickle: flies straight out, then boomerangs back to the player, hitting everything both ways. */
  fireHammer(x: number, y: number, aim: Phaser.Math.Vector2): void {
    if (this.hammerShot) return;
    const v = aim.clone().normalize();
    const img = this.add.image(x, y, 'shot_hammer').setScale(1 / ART).setDepth(18);
    this.hammerShot = { img, dx: v.x, dy: v.y, dist: 0, back: false, born: this.time.now, hitOut: new Set(), hitBack: new Set() };
    sfx.hammerThrow();
  }

  private updateHammer(time: number, delta: number): void {
    const h = this.hammerShot;
    if (!h) return;
    const H = TUNING.hammer;
    const dt = Math.min(delta, 50) / 1000;
    const p = this.player;
    const img = h.img;
    img.rotation += delta * H.spin * (h.dx < 0 ? -1 : 1);
    if (!h.back) {
      const step = H.speed * dt;
      img.x += h.dx * step;
      img.y += h.dy * step;
      h.dist += step;
      const wall = this.physics.overlapRect(img.x - 2, img.y - 2, 4, 4, false, true).some((b) => this.solids.contains(b.gameObject));
      if (h.dist >= H.range || wall) h.back = true;
    } else {
      const tx = p.x;
      const ty = p.body.center.y;
      const d = Phaser.Math.Distance.Between(img.x, img.y, tx, ty);
      if (d < 8 || p.dead || time - h.born > 4000) {
        img.destroy();
        this.hammerShot = undefined;
        if (!p.dead) sfx.hammerCatch();
        return;
      }
      const step = Math.min(d, H.returnSpeed * dt);
      img.x += ((tx - img.x) / d) * step;
      img.y += ((ty - img.y) / d) * step;
    }
    const r = new Phaser.Geom.Rectangle(img.x - 6, img.y - 6, 12, 12);
    const hit = h.back ? h.hitBack : h.hitOut;
    for (const e of [...this.enemies, ...(this.bossActive ? [this.boss] : [])]) {
      if (!e.alive || hit.has(e) || !Phaser.Geom.Intersects.RectangleToRectangle(r, bodyRect(e.body))) continue;
      hit.add(e);
      e.takeHit(H.damage, img.x);
    }
    for (const d of this.decorations) {
      if (d.broken || hit.has(d) || !Phaser.Geom.Intersects.RectangleToRectangle(r, d.getBounds())) continue;
      hit.add(d);
      if (d.hit(H.damage, false)) this.onPropBroken(d);
    }
    for (const c of this.enemyShots.getChildren().slice()) {
      const es = c as Phaser.Physics.Arcade.Image;
      if (es.active && !es.getData('icicle') && Phaser.Geom.Intersects.RectangleToRectangle(r, es.getBounds())) es.destroy();
    }
  }

  /** Mall worker's dollar bill: a shallow arc toward (tx, ty). */
  throwBill(x: number, y: number, tx: number, ty: number): void {
    const s = this.enemyShots.create(x, y, 'shot_bill') as Phaser.Physics.Arcade.Image;
    s.setScale(1 / ART).setDepth(18).setData('born', this.time.now).setData('dmg', TUNING.worker.bill);
    const body = s.body as Phaser.Physics.Arcade.Body;
    const g = this.physics.world.gravity.y * 0.3;
    body.setSize(8 * ART, 4 * ART).setGravityY(g - this.physics.world.gravity.y);
    const W = TUNING.worker;
    const t = Math.max(0.25, Math.abs(tx - x) / W.billSpeed);
    s.setVelocity(Math.sign(tx - x || 1) * W.billSpeed, Phaser.Math.Clamp((ty - y - 0.5 * g * t * t) / t, -160, 80));
    sfx.billThrow();
  }

  /** Perfume bottle's spray: a short pink cloud that hurts while the player stands in it. */
  perfumeCloud(x: number, y: number, dir: number): void {
    const P = TUNING.perfume;
    for (let i = 0; i < 6; i++) {
      const puff = this.add.ellipse(x, y, 6, 5, i % 2 ? 0xf783ac : 0xe599f7, 0.6).setDepth(19);
      this.tweens.add({
        targets: puff, x: x + dir * (10 + i * 7), y: y - 3 + Math.random() * 6, scale: 2 + Math.random(), alpha: 0,
        duration: 900, delay: i * 40, ease: 'Sine.easeOut', onComplete: () => puff.destroy(),
      });
    }
    sfx.spray();
    const rect = new Phaser.Geom.Rectangle(dir > 0 ? x : x - P.range, y - 10, P.range, 20);
    const ticks = Math.ceil(900 / P.tickMs);
    this.time.addEvent({ delay: P.tickMs, repeat: ticks - 1, startAt: P.tickMs - 1, callback: () => this.enemyAttack(rect, P.cloud, x) });
  }

  /** Black Friday: every so often a crowd of shoppers charges along a random east-wing floor; store doorways are safe. */
  private updateStampede(time: number, delta: number): void {
    const lanes = this.level.stampede;
    if (!lanes?.length) return;
    const T = TUNING.stampede;
    const p = this.player;
    const px = p.body.center.x;
    const inWing = !p.dead && !p.riding && lanes.some((l) => Math.abs(p.body.bottom - l.y) < 4 && px > l.x1 && px < l.x2);
    if (inWing && !this.bossActive && !this.stampedeLane) {
      if (!this.nextStampede) this.nextStampede = time + 3000;
      if (time >= this.nextStampede) {
        this.nextStampede = time + T.everyMs;
        const lane = Phaser.Utils.Array.GetRandom(lanes);
        this.stampedeLane = lane;
        this.stampedeSpawned = false;
        const floor = 1 + [...lanes].sort((a, b) => b.y - a.y).indexOf(lane);
        this.events.emit('toast', `BLACK FRIDAY STAMPEDE ON FLOOR ${floor}!\nDUCK INTO A STORE DOORWAY!`, '#ff6b6b', T.warnMs);
        sfx.stampede();
        this.time.delayedCall(T.warnMs, () => {
          if (this.stampedeLane !== lane) return;
          const view = this.cameras.main.worldView;
          const offscreen = lane.x2 > view.right + 20;
          // Upper floors end in a wall the crowd bursts out of; the ground floor has no wall, so they fade in there.
          const fromWall = !offscreen && !!lane.wall;
          const x0 = offscreen ? view.right + 20 : fromWall ? lane.x2 + 12 : lane.x2 - 14;
          // They pour into the last doorway on their way, rather than running into the end wall.
          const exit = Math.min(...lane.doors.filter((d) => d < x0 - 40), x0 - 40);
          if (fromWall) {
            this.stampedeMask = this.make.graphics({}, false);
            this.stampedeMask.fillStyle(0xffffff).fillRect(lane.x1 - 400, lane.y - 60, lane.x2 - lane.x1 + 400, 64);
          }
          const mask = fromWall ? this.stampedeMask!.createGeometryMask() : undefined;
          for (let i = 0; i < T.count; i++) {
            const img = this.add.image(x0 + i * 22 + Math.random() * 10, lane.y, `shopper${i % 4}`)
              .setOrigin(0.5, 1)
              .setScale(1 / ART)
              .setFlipX(true)
              .setDepth(21);
            if (mask) img.setMask(mask);
            else if (!offscreen) {
              img.setAlpha(0);
              this.tweens.add({ targets: img, alpha: 1, duration: 450, delay: i * 90 });
            }
            img.setData('v', T.speed * (0.9 + Math.random() * 0.25)).setData('exit', exit);
            this.stampeders.push(img);
          }
          this.stampedeSpawned = true;
        });
      }
    }
    const lane = this.stampedeLane;
    const onLane = !!lane && !p.dead && !p.riding && Math.abs(p.body.bottom - lane.y) < 4;
    const safe = onLane && lane!.doors.some((d) => Math.abs(px - d) <= 10);
    if (!this.safeText) {
      this.safeText = this.add.text(0, 0, 'SAFE!', { fontFamily: FONT, fontSize: '24px', color: '#8ce99a', stroke: '#000000', strokeThickness: 5 })
        .setOrigin(0.5, 1).setScale(0.25).setDepth(30);
    }
    this.safeText.setVisible(safe).setPosition(px, p.body.top - 3);
    if (!lane) return;
    if (this.stampedeSpawned && !this.stampeders.length) {
      this.stampedeLane = undefined;
      this.safeText.setVisible(false);
      this.stampedeMask?.destroy();
      this.stampedeMask = undefined;
      return;
    }
    const dt = Math.min(delta, 50) / 1000;
    const pr = bodyRect(p.body);
    for (const img of this.stampeders) {
      if (img.getData('gone')) continue;
      img.x -= (img.getData('v') as number) * dt;
      img.y = lane.y - Math.abs(Math.sin(time / 90 + img.x)) * 2;
      if (onLane && !safe && Phaser.Geom.Intersects.RectangleToRectangle(pr, new Phaser.Geom.Rectangle(img.x - 4, lane.y - 20, 8, 20))) p.hurt(T.damage, img.x + 10);
      if (img.x <= (img.getData('exit') as number)) {
        img.setData('gone', true);
        this.tweens.add({ targets: img, alpha: 0, scale: img.scale * 0.8, y: img.y - 2, duration: 220, onComplete: () => img.destroy() });
      }
    }
    this.stampeders = this.stampeders.filter((i) => i.active);
  }

  /** Corn grenade: lobbed on an arc, bursts on contact with ground, platforms, enemies or decorations. */
  /**
   * Lobs a corn grenade. With a mouse `target` within full-throw range it is aimed to arc through that
   * point; otherwise (keyboard, gamepad, touch, or a far target) it gets the full-strength throw along `aim`.
   */
  fireGrenade(x: number, y: number, aim: Phaser.Math.Vector2, target?: Phaser.Math.Vector2 | null): void {
    const s = this.grenades.create(x, y, 'shot_grenade') as Phaser.Physics.Arcade.Image;
    s.setScale(1 / ART).setDepth(18);
    const gravScale = 0.55;
    (s.body as Phaser.Physics.Arcade.Body).setSize(6 * ART, 5 * ART).setGravityY(-this.physics.world.gravity.y * (1 - gravScale));
    const { speed, lift } = TUNING.grenade;
    const g = this.physics.world.gravity.y * gravScale;
    const a = aim.clone().normalize();
    let vx = a.x * speed;
    let vy = Math.min(a.y * speed, 0) - lift;
    if (target) {
      const dx = target.x - x;
      const dy = target.y - 4 - y; // it bursts with its centre ~4 above the surface it hits
      const maxRange = (2 * speed * lift) / g;
      // time of flight scales with distance so short lobs stay low and quick
      const t = Math.max(0.35, (Math.abs(dx) / maxRange) * ((2 * lift) / g));
      const tx = dx / t;
      const ty = (dy - 0.5 * g * t * t) / t;
      if (Math.abs(dx) <= maxRange && Math.hypot(tx, ty) <= speed + lift * 1.6) {
        vx = tx;
        vy = ty;
      }
    }
    s.setVelocity(vx, vy);
    s.setData('born', this.time.now);
    sfx.shoot();
  }

  private explodeGrenade(s: Phaser.Physics.Arcade.Image): void {
    if (!s.active) return;
    const { x, y } = s;
    s.destroy();
    const R = TUNING.grenade.radius;
    sfx.grenade();
    burst(this, x, y, 0.9);
    chips(this, x, y, [0xffd43b, 0xfab005, 0x2b8a3e, 0xe03131]);
    this.cameras.main.shake(120, 0.004);
    const circle = new Phaser.Geom.Circle(x, y, R);
    for (const c of this.enemyShots.getChildren().slice()) {
      const cane = c as Phaser.Physics.Arcade.Image;
      if (cane.active && Phaser.Geom.Intersects.CircleToRectangle(circle, cane.getBounds())) cane.destroy();
    }
    for (const e of [...this.enemies, ...(this.bossActive ? [this.boss] : [])]) {
      if (e.alive && Phaser.Geom.Intersects.CircleToRectangle(circle, bodyRect(e.body))) {
        const dmg = TUNING.grenade.damage * (e.isBoss ? TUNING.rangedBossMult : 1);
        e.takeHit(dmg, x);
      }
    }
    for (const d of this.decorations) {
      if (!d.broken && Phaser.Geom.Intersects.CircleToRectangle(circle, d.getBounds()) && d.hit(TUNING.grenade.damage, false)) this.onPropBroken(d);
    }
  }

  private updateGrenades(time: number, delta: number): void {
    for (const obj of this.grenades.getChildren().slice()) {
      const s = obj as Phaser.Physics.Arcade.Image;
      if (!s.active) continue;
      s.rotation += (Math.sign(s.body!.velocity.x) || 1) * delta * 0.012;
      if (time - (s.getData('born') as number) > 2500 || s.y > this.level.height + 40) {
        s.destroy();
        continue;
      }
      const r = s.getBounds();
      const hitEnemy = [...this.enemies, ...(this.bossActive ? [this.boss] : [])].some(
        (e) => e.alive && Phaser.Geom.Intersects.RectangleToRectangle(r, bodyRect(e.body)),
      );
      const hitProp = this.decorations.some((d) => !d.broken && Phaser.Geom.Intersects.RectangleToRectangle(r, d.getBounds()));
      if (hitEnemy || hitProp) this.explodeGrenade(s);
    }
  }

  /** True if the body stands on rink ice or on an ice platform. */
  onIce(body: Phaser.Physics.Arcade.Body): boolean {
    const L = this.level;
    const cx = body.center.x;
    if (L.wet?.some((w) => Math.abs(body.bottom - w.y) <= 2 && cx >= w.x1 && cx <= w.x2)) return true;
    if (Math.abs(body.bottom - L.groundY) <= 2) return L.ice.some(([a, b]) => cx >= a && cx <= b);
    return L.platforms.some((p) => p.kind === 'ice' && Math.abs(body.bottom - p.y) <= 2 && cx >= p.x1 && cx <= p.x2);
  }

  /** An enemy projectile hits the ground; Santa's presents blow up. */
  private enemyShotLanded(s: Phaser.Physics.Arcade.Image): void {
    if (!s.active) return;
    if (s.getData('boom')) {
      const { x, y } = s;
      burst(this, x, y, 0.9);
      chips(this, x, y, [0xe03131, 0x2f9e44, 0xffd43b, 0xffffff]);
      sfx.grenade();
      s.destroy();
      this.enemyAttack(new Phaser.Geom.Rectangle(x - 18, y - 22, 36, 30), TUNING.santa.boom, x);
      return;
    }
    s.destroy();
  }

  /** Santa's exploding present: lobbed, or dropped from the sleigh. */
  throwPresent(x: number, y: number, vx: number, vy: number, dmg = TUNING.santa.present): void {
    const s = this.enemyShots.create(x, y, 'shot_present') as Phaser.Physics.Arcade.Image;
    s.setScale(1 / ART).setDepth(18).setData('born', this.time.now).setData('dmg', dmg).setData('boom', true);
    (s.body as Phaser.Physics.Arcade.Body).setSize(7 * ART, 7 * ART);
    s.setVelocity(vx, vy);
  }

  /** Santa's sack slam: a ground shockwave either side of him. */
  santaShockwave(x: number, y: number): void {
    this.cameras.main.shake(250, 0.008);
    sfx.slam();
    for (const d of [-1, 1]) {
      for (let i = 0; i < 5; i++) this.time.delayedCall(i * 60, () => this.stompDust(x + d * (12 + i * 14), y));
    }
    this.enemyAttack(new Phaser.Geom.Rectangle(x - 80, y - 12, 160, 12), TUNING.santa.slam, x);
  }

  /** Santa calls in elves and sugarplum fairies from the arena edges. */
  spawnSantaHelpers(elves: number, fairies: number): void {
    this.spawnBackupElves(elves, false);
    const a = this.level.arena;
    for (let i = 0; i < fairies; i++) {
      this.time.delayedCall(300 + i * 500, () => {
        if (!this.bossActive || !this.boss.alive) return;
        const x = i % 2 ? a.x1 + 50 : a.x2 - 40;
        const f = new Fairy(this, { type: 'fairy', x, y: this.level.groundY - 55, minX: a.x1 + 30, maxX: a.x2 - 20, scale: 1 });
        f.summoned = true;
        burst(this, x, f.y, 0.4);
        this.enemies.push(f);
      });
    }
  }

  /** Maria's backup-dancer elves cartwheel in from the arena edges. */
  spawnBackupElves(n: number, dancer = true): void {
    const a = this.level.arena;
    for (let i = 0; i < n; i++) {
      this.time.delayedCall(i * 400, () => {
        if (!this.bossActive || !this.boss.alive) return;
        const left = i % 2 === 0;
        const x = left ? a.x1 + 40 : a.x2 - 30;
        const e = new Elf(this, { x, y: this.level.groundY - 60, minX: a.x1 + 30, maxX: a.x2 - 20, scale: 1, variant: i % 3, dancer });
        e.summoned = true;
        burst(this, x, this.level.groundY - 40, 0.4);
        this.physics.add.collider(e, this.solids);
        this.physics.add.collider(e, this.oneWays);
        this.physics.add.collider(e, this.gate);
        this.enemies.push(e);
      });
    }
  }

  /** An icicle from Maria's shattered high note, dropping straight down. */
  dropIcicle(x: number, y: number): void {
    const s = this.enemyShots.create(x, y, 'shot_icicle') as Phaser.Physics.Arcade.Image;
    s.setScale(1 / ART).setDepth(18);
    (s.body as Phaser.Physics.Arcade.Body).setSize(4 * ART, 12 * ART);
    s.setVelocity(0, 40);
    s.setData({ born: this.time.now, icicle: true, dmg: TUNING.maria.icicle });
    sfx.icicle();
  }

  /** Lobs a spinning candy cane on an arc that lands at (tx, ty). */
  throwCandyCane(x: number, y: number, tx: number, ty: number): void {
    const t = TUNING.elf;
    const g = this.physics.world.gravity.y * 0.5;
    const flight = Phaser.Math.Clamp(Math.abs(tx - x) / t.caneSpeed, 0.35, 1.1);
    const s = this.enemyShots.create(x, y, 'shot_candycane') as Phaser.Physics.Arcade.Image;
    s.setScale(1 / ART).setDepth(18);
    const b = s.body as Phaser.Physics.Arcade.Body;
    b.setSize(5 * ART, 5 * ART).setGravityY(-g);
    s.setVelocity((tx - x) / flight, (ty - y) / flight - 0.5 * g * flight);
    s.setData('born', this.time.now);
    sfx.shoot();
  }

  private updateEnemyShots(time: number, delta: number): void {
    const p = this.player;
    const pr = p.dead ? null : bodyRect(p.body);
    for (const obj of this.enemyShots.getChildren().slice()) {
      const s = obj as Phaser.Physics.Arcade.Image;
      if (!s.active) continue;
      if (!s.getData('icicle')) s.rotation += (Math.sign(s.body!.velocity.x) || 1) * delta * 0.014;
      if (time - (s.getData('born') as number) > 3000 || s.y > this.level.height + 40) {
        s.destroy();
        continue;
      }
      if (pr && Phaser.Geom.Intersects.RectangleToRectangle(s.getBounds(), pr)) this.shotHitsPlayer(s);
    }
  }

  private shotHitsPlayer(s: Phaser.Physics.Arcade.Image): void {
    if (!s.active || this.player.dead) return;
    this.player.hurt((s.getData('dmg') as number | undefined) ?? TUNING.elf.cane, s.x);
    if (s.getData('boom')) this.enemyShotLanded(s);
    else s.destroy();
  }

  private updateShots(time: number): void {
    for (const obj of this.shots.getChildren().slice()) {
      const s = obj as Phaser.Physics.Arcade.Image;
      if (!s.active) continue;
      if (time - (s.getData('born') as number) > 1400) {
        s.destroy();
        continue;
      }
      const r = s.getBounds();
      let used = false;
      for (const c of this.enemyShots.getChildren()) {
        const cane = c as Phaser.Physics.Arcade.Image;
        if (cane.active && Phaser.Geom.Intersects.RectangleToRectangle(r, cane.getBounds())) {
          chips(this, cane.x, cane.y, [0xe03131, 0xffffff, 0xff8787]);
          sfx.hit();
          cane.destroy();
          used = true;
          break;
        }
      }
      if (!used) for (const e of [...this.enemies, ...(this.bossActive ? [this.boss] : [])]) {
        if (e.alive && Phaser.Geom.Intersects.RectangleToRectangle(r, bodyRect(e.body))) {
          const dmg = TUNING.candle.damage * (e.isBoss ? TUNING.rangedBossMult : 1);
          e.takeHit(dmg, s.x);
          used = true;
          break;
        }
      }
      if (!used) {
        for (const d of this.decorations) {
          if (!d.broken && Phaser.Geom.Intersects.RectangleToRectangle(r, d.getBounds())) {
            if (d.hit(TUNING.candle.damage, false)) this.onPropBroken(d);
            used = true;
            break;
          }
        }
      }
      if (used) s.destroy();
    }
  }

  switchPower(): void {
    const powers = GameState.save.powers;
    if (powers.length < 2) {
      this.events.emit('toast', powers.length ? 'ONLY ONE POWER SO FAR' : 'NO POWERS YET', '#adb5bd', 1200);
      return;
    }
    this.player.activePower = (this.player.activePower + 1) % powers.length;
  }

  stompDust(x: number, y: number): void {
    const e = this.add.particles(x, y, 'puff', {
      speedX: { min: -90, max: 90 },
      speedY: { min: -30, max: -5 },
      lifespan: 400,
      scale: { start: 1, end: 0 },
      alpha: { start: 0.8, end: 0 },
      emitting: false,
    });
    e.setDepth(21).explode(10);
    this.time.delayedCall(500, () => e.destroy());
  }

  // ---------- progression ----------

  private onPropBroken(d: Decoration): void {
    this.destroyedValue += d.value;
    this.player.addMeter(d.value * TUNING.meter.perValue);
    floatText(this, d.x, d.y - d.displayHeight, `+${d.value}`, '#69db7c');
    if (d.reveals) {
      const pk = this.pickups.find((p) => p.def.id === d.reveals);
      if (pk && !pk.revealed) {
        pk.revealed = true;
        pk.sprite.setVisible(true).setDepth(12);
        this.events.emit('toast', 'SOMETHING WAS HIDDEN INSIDE!', '#66d9e8');
      }
    }
    if (!this.quotaAnnounced && this.destroyedValue >= this.totalValue * TUNING.quota) {
      this.quotaAnnounced = true;
      this.events.emit('toast', 'DECORATION QUOTA MET!', '#69db7c');
      sfx.checkpoint();
    }
    this.checkClear();
  }

  private updatePickups(pr: Phaser.Geom.Rectangle): void {
    for (const pk of this.pickups) {
      if (!pk.revealed || !pk.sprite.active) continue;
      if (!Phaser.Geom.Intersects.RectangleToRectangle(pr, pk.sprite.getBounds())) continue;
      this.collectPickup(pk, true);
    }
  }

  private collectPickup(pk: PickupObj, announce: boolean): void {
    const { def } = pk;
    pk.sprite.destroy();
    this.collected.add(def.id);
    burst(this, def.x, def.y, 0.6);
    if (def.type === 'menorah') {
      GameState.grantPower('menorah');
      if (announce) this.announce(MENORAH_INTRO);
      else sfx.power();
    } else if (def.type === 'muhindi') {
      GameState.grantPower('grenade');
      this.player.activePower = GameState.save.powers.indexOf('grenade');
      sfx.power();
      if (announce) this.announce(MUHINDI_INTRO);
    } else if (def.type === 'hammer') {
      GameState.grantPower('hammer');
      this.player.activePower = GameState.save.powers.indexOf('hammer');
      sfx.power();
      if (announce) this.announce(HAMMER_INTRO);
    } else if (def.type === 'health') {
      const fresh = !GameState.save.minorsCollected.includes(def.id);
      GameState.collectMinor(def.id, 'health', TUNING.minor.health, 0);
      this.player.health = Math.min(this.player.maxHealth, this.player.health + TUNING.minor.health);
      sfx.pickup();
      this.events.emit('toast', fresh ? `+${TUNING.minor.health} MAX HEALTH` : 'HEALTH UP', '#ff8787');
    } else {
      const fresh = !GameState.save.minorsCollected.includes(def.id);
      GameState.collectMinor(def.id, 'meter', 0, TUNING.minor.meterFill);
      sfx.pickup();
      this.events.emit('toast', fresh ? `+${Math.round(TUNING.minor.meterFill * 100)}% METER FILL` : 'COLLECTED', '#66d9e8');
    }
    this.checkClear();
  }

  /** Debug shortcut (B O S S): break decorations up to the quota, collect everything, and drop the player at the arena gate. */
  debugReadyBoss(): void {
    if (this.bossActive || this.bossDefeated || this.player.dead) return;
    const need = this.totalValue * TUNING.quota;
    for (const d of this.decorations) {
      if (this.destroyedValue >= need) break;
      if (d.broken) continue;
      d.broken = true;
      d.setTexture(`prop_${d.kind}_broken`);
      this.destroyedValue += d.value;
      if (d.reveals) {
        const pk = this.pickups.find((p) => p.def.id === d.reveals);
        if (pk) pk.revealed = true;
      }
    }
    this.quotaAnnounced = true;
    for (const pk of this.pickups) if (pk.sprite.active) this.collectPickup(pk, false);
    this.transit?.release();
    this.player.body.reset(this.level.arena.x1 - 30, this.level.groundY - 20);
    this.events.emit('toast', 'DEBUG: ARENA UNLOCKED', '#74c0fc', 1500);
  }

  private warpToLastCheckpoint(): void {
    const cp = this.checkpoints[this.checkpoints.length - 1];
    if (!cp || this.bossActive || this.player.dead) return;
    this.player.body.reset(cp.x, cp.y - 20);
    this.events.emit('toast', 'WARPED TO LAST CHECKPOINT', '#74c0fc', 1500);
  }

  private updateCheckpoints(): void {
    const p = this.player;
    // Passing a checkpoint at any height (e.g. jumping over it) counts; respawn only ever moves forward.
    for (const cp of this.checkpoints) {
      if (cp.on || p.x < cp.x - 10 || (this.level.camTop !== undefined && Math.abs(p.body.bottom - cp.y) > 30)) continue;
      cp.on = true;
      cp.sprite.setTexture(this.level.checkpointTex?.[1] ?? 'checkpoint_on');
      if (cp.x > this.respawn.x) this.respawn = { x: cp.x, y: cp.y - 20 };
      sfx.checkpoint();
      const missed = this.level.pickups.some((pk) => pk.x < cp.x && !this.collected.has(pk.id));
      if (missed) this.events.emit('toast', 'CHECKPOINT\nUh-oh! You missed a collectible!', '#ffa94d', 3000);
      else this.events.emit('toast', 'CHECKPOINT', '#69db7c', 1200);
    }
  }

  playerDied(): void {
    const p = this.player;
    if (p.dead) return;
    sfx.death();
    p.die(1800);
    this.time.delayedCall(2100, () => {
      if (this.bossActive) this.endBossFight(false);
      p.respawn(this.respawn.x, this.respawn.y);
      this.enemyShots.clear(true, true);
    });
  }

  private startBossFight(): void {
    const a = this.level.arena;
    this.bossActive = true;
    this.gate.enableBody(false, 0, 0, true, true);
    sfx.gateSlam();
    // Arena walls are infinitely tall so knockback can't throw the player over the gate.
    const left = (this.gate.body as Phaser.Physics.Arcade.StaticBody).right;
    this.physics.world.setBounds(left, -200, a.x2 - left, this.level.height + 400);
    this.cameras.main.setBounds(a.x1, this.camTop, a.x2 - a.x1, this.level.height - this.camTop);
    this.announce({ title: this.level.bossName, body: this.level.bossIntro, onClose: () => this.boss.activate() });
  }

  private endBossFight(won: boolean): void {
    this.bossActive = false;
    this.boss.intro(false);
    this.gate.disableBody(false, true);
    this.physics.world.setBounds(0, -200, this.level.width, this.level.height + 400);
    this.cameras.main.setBounds(0, this.camTop, this.level.width, this.level.height - this.camTop);
    for (const e of this.enemies) if ((e instanceof Reindeer || e.summoned) && e.alive) e.takeHit(999, e.x);
    this.enemyShots.clear(true, true);
    if (!won) this.boss.reset();
  }

  /** Horizontal direction (-1 or 1) from x toward the middle of Beacon's arena. */
  towardArenaCenter(x: number): number {
    const b = this.physics.world.bounds;
    return x < b.centerX ? 1 : -1;
  }

  /** Unmet decor/collectible goals, e.g. ['DECOR 45/80%', 'COLLECTIBLES 3/5']. */
  private missingGoals(): string[] {
    const missing: string[] = [];
    if (!this.quotaMet) {
      const pct = Math.floor((this.destroyedValue / this.totalValue) * 100);
      missing.push(`DECOR ${pct}/${Math.round(TUNING.quota * 100)}%`);
    }
    const total = this.level.pickups.length;
    if (this.collected.size < total) missing.push(`COLLECTIBLES ${this.collected.size}/${total}`);
    return missing;
  }

  /** The arena gate stays shut until the decor quota and every collectible are done. */
  private updateArenaLock(time: number): void {
    const locked = this.missingGoals().length > 0;
    if (locked !== this.arenaLocked) {
      this.arenaLocked = locked;
      if (locked) this.gate.enableBody(false, 0, 0, true, true);
      else {
        this.gate.disableBody(false, true);
        this.events.emit('toast', 'THE ARENA IS OPEN!', '#69db7c', 2500);
      }
    }
    if (!locked) return;
    // Clamp too, so the player can't jump over the gate.
    const body = this.player.body;
    const wall = (this.gate.body as Phaser.Physics.Arcade.StaticBody).left;
    if (body.right < wall - 1) return;
    if (body.right > wall) {
      body.x = wall - body.width;
      if (body.velocity.x > 0) body.velocity.x = 0;
    }
    if (time >= this.lockToastAt) {
      this.lockToastAt = time + 3000;
      this.events.emit('toast', `ARENA LOCKED! STILL NEEDED: ${this.missingGoals().join(' + ')}`, '#ff8787', 3000);
    }
  }

  /** Runs after the physics step and before sprites sync, so the clamp moves the sprite too. */
  private keepPlayerInArena(): void {
    const body = this.player.body;
    const b = this.physics.world.bounds;
    const x = Phaser.Math.Clamp(body.x, b.x, b.right - body.width);
    if (x === body.x) return;
    body.x = x;
    body.velocity.x = 0;
    body.updateCenter();
  }

  /** Baby reindeer pop out of Beacon one at a time and run at the player. */
  spawnReindeer(n: number): void {
    for (let i = 0; i < n; i++) {
      this.time.delayedCall(i * 450, () => {
        if (!this.bossActive || !this.boss.alive) return;
        const b = this.boss;
        const dir = Math.sign(this.player.x - b.x) || 1;
        const r = new Reindeer(this, b.x + dir * 8, b.body.bottom - 10, dir);
        r.setVelocityY(-160);
        burst(this, r.x, r.y, 0.4);
        this.physics.add.collider(r, this.solids);
        this.physics.add.collider(r, this.gate);
        this.enemies.push(r);
      });
    }
  }

  /** Beacon's death blow: the fight is over even though the collapse and explosion are still playing. */
  onBossDying(): void {
    this.bossDefeated = true;
    this.endBossFight(true);
    this.cheerWaits = 2;
    this.player.startVictory();
  }

  onBossDefeated(): void {
    this.events.emit('toast', `${this.level.bossName} DEFEATED!`, '#ffd43b', 2500);
    this.stepToCheer();
    // Don't wait forever if the player somehow can't reach the ground.
    this.time.delayedCall(3000, () => this.playerReadyToCheer());
  }

  /** Called each frame the post-boss player stands on the ground. */
  playerReadyToCheer(): void {
    if (this.playerDown || this.cheerWaits <= 0) return;
    this.playerDown = true;
    this.stepToCheer();
  }

  /** Fist up and the level's victory clip once the boss has exploded and the player is on the ground. */
  private stepToCheer(): void {
    if (this.cheerWaits <= 0 || --this.cheerWaits > 0) return;
    this.player.cheer();
    this.time.delayedCall(1000, () => {
      const ms = this.boss.victory() * 1000;
      this.checkClear(ms + 800, false);
      this.time.delayedCall(ms + 300, () => {
        this.player.endVictory();
        const missing = this.missingGoals();
        if (missing.length && !this.cleared) this.events.emit('toast', `STILL NEEDED: ${missing.join(' + ')}`, '#ff8787', 3000);
      });
    });
  }

  get quotaMet(): boolean {
    return this.destroyedValue >= this.totalValue * TUNING.quota;
  }

  private checkClear(holdMs = 3800, jingle = true): void {
    if (this.cleared) return;
    if (!this.quotaMet || this.collected.size < this.level.pickups.length || !this.bossDefeated) return;
    this.cleared = true;
    GameState.markCleared(this.level.id, this.level.index);
    if (jingle) sfx.clear();
    this.events.emit('toast', 'NEIGHBORHOOD CLEARED!', '#69db7c', 3500);
    const stats = {
      percent: Math.round((this.destroyedValue / this.totalValue) * 100),
      seconds: Math.round((this.time.now - this.startTime) / 1000),
      collected: this.collected.size,
      total: this.level.pickups.length,
      level: this.level.id,
    };
    this.time.delayedCall(Math.max(3800, holdMs), () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Continue', stats));
    });
  }
}
