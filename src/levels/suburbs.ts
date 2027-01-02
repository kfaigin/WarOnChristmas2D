import type { PropKind } from '../art/props';
import { doorX } from '../art/scenery';

export type PlatformKind = 'porch' | 'balcony' | 'roof' | 'hedge' | 'awning' | 'stone' | 'wood' | 'metal' | 'ice' | 'candy';

export interface HouseDef {
  key: string;
  x: number;
  w: number;
  tier: number;
  floors: number[];
  wallTop: number;
  peak: number;
}
export interface PlatformDef { x1: number; x2: number; y: number; kind: PlatformKind }
export interface PropDef { id: string; kind: PropKind; x: number; y: number; reveals?: string; scale?: number }
export interface ElfDef { x: number; y: number; minX: number; maxX: number; scale: number; variant: number; dancer?: boolean }
export interface PickupDef { id: string; type: 'menorah' | 'muhindi' | 'hammer' | 'health' | 'meter'; x: number; y: number; hidden?: boolean }
export type MobType = 'fairy' | 'tree' | 'worker' | 'perfume' | 'phone' | 'cop' | 'hawker';
export interface MobDef { type: MobType; x: number; y: number; minX: number; maxX: number; scale: number }
/** Code-drawn town-square building facade, bottom-left anchored on the ground. */
export interface BuildingDef { key: string; kind: 'shop' | 'cafe' | 'diner' | 'hall' | 'bandstand' | 'playground' | 'rink'; x: number; w: number; h: number; floors: number[]; sign?: string; seed: number; style?: 'gable' | 'side' | 'dutch' | 'mansard'; ledge?: number }
export interface CheckpointDef { x: number; y: number }
/** Mall escalator: a straight moving stair from (xb, yb) on the lower floor to (xt, yt) on the upper one. */
export interface EscalatorDef { xb: number; yb: number; xt: number; yt: number; up: boolean }
/** Mall elevator: a glass cab at x that loops through `floors` (surface y, lowest first) and back. */
export interface ElevatorDef { x: number; floors: number[]; phase: number }
/** A solid rectangle (mall floor slabs, walls, ceiling). */
export interface BlockDef { x1: number; x2: number; y1: number; y2: number; kind: 'slab' | 'wall' | 'ceiling' }
/** A code-drawn mall storefront standing on floor surface y. */
export interface StoreDef { key: string; x: number; y: number; w: number; h: number; name: string; kind: 'clothing' | 'toys' | 'music' | 'jewelry' | 'swim' | 'house' | 'books' | 'food' | 'backroom' | 'closed' | 'santa' | 'court'; seed: number; door: number }
/** Slippery wet-floor stretch on surface y. */
export interface WetDef { x1: number; x2: number; y: number }
/** A playground slide: a quadratic curve from (x0, y0) high on the left, bent toward (cx, cy), down to (x1, y1). */
export interface SlideDef { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number }

export interface LevelDef {
  id: string;
  index: number;
  name: string;
  width: number;
  height: number;
  groundY: number;
  ground: [number, number][];
  houses: HouseDef[];
  backdropHouses: HouseDef[];
  platforms: PlatformDef[];
  props: PropDef[];
  elves: ElfDef[];
  pickups: PickupDef[];
  checkpoints: CheckpointDef[];
  start: { x: number; y: number };
  arena: { x1: number; x2: number; triggerX: number; bossX: number };
  boss: 'beacon' | 'maria' | 'santa';
  bossName: string;
  /** Title-card text shown, frozen, when the arena gate shuts. */
  bossIntro: string;
  skyline: string;
  /** Ground stretches covered in slippery ice. */
  ice: [number, number][];
  slides: SlideDef[];
  buildings: BuildingDef[];
  mobs: MobDef[];
  next?: string;
  /** Mall: the camera's top edge (the view is then fixed vertically). */
  camTop?: number;
  blocks?: BlockDef[];
  escalators?: EscalatorDef[];
  elevators?: ElevatorDef[];
  stores?: StoreDef[];
  wet?: WetDef[];
  /** Black Friday stampede lanes: shoppers charge left along floor y between x1 and x2; store doorways (x centres) are safe. */
  stampede?: { y: number; x1: number; x2: number; doors: number[]; wall?: boolean }[];
  /** Tile keys for the ground top strip and fill. */
  groundTex?: [string, string];
  checkpointTex?: [string, string];
}

const G = 368;

const TIERS = [
  { floors: [24, 64], wallTop: 104, extras: [] as number[], peak: 30, gap: 130 },
  { floors: [26, 70], wallTop: 114, extras: [], peak: 32, gap: 140 },
  { floors: [28, 74], wallTop: 120, extras: [160], peak: 54, gap: 150 },
  { floors: [30, 76, 122], wallTop: 168, extras: [208], peak: 54, gap: 160 },
];

const YARD: PropKind[][] = [
  ['candles', 'bush'],
  ['snowman', 'tree', 'candles'],
  ['santa', 'bush', 'snowman'],
  ['bigtree', 'deerlights', 'santa'],
];

export function buildSuburbs(): LevelDef {
  const houses: HouseDef[] = [];
  const platforms: PlatformDef[] = [];
  const props: PropDef[] = [];
  const elves: ElfDef[] = [];
  const pickups: PickupDef[] = [];
  const checkpoints: CheckpointDef[] = [{ x: 80, y: G }];
  const pits: [number, number][] = [];
  let pid = 0;
  let eid = 0;
  const prop = (kind: PropKind, x: number, y: number, reveals?: string) =>
    props.push({ id: `p${pid++}`, kind, x: Math.round(x), y, reveals });
  const doorWreath = (h: HouseDef) =>
    props.push({ id: `door_${h.key}`, kind: 'wreath', x: Math.round(h.x + doorX(h.w) + 6), y: G - 11, scale: 0.75 });
  const elf = (x: number, y: number, minX: number, maxX: number) => {
    const scales = [0.9, 1.1, 1.3, 1, 1.5, 0.8];
    elves.push({ x, y, minX, maxX, scale: scales[eid % scales.length], variant: eid % 3 });
    eid++;
  };

  // opening yard: tutorial props
  prop('candles', 170, G);
  prop('bush', 215, G);
  prop('wreath', 250, G);

  const blocks = [
    { tier: 0, widths: [150, 160, 150, 170] },
    { tier: 1, widths: [180, 190, 180, 200] },
    { tier: 2, widths: [210, 220, 220] },
    { tier: 3, widths: [270, 300] },
  ];

  let x = 300;
  blocks.forEach((block, bi) => {
    const t = TIERS[block.tier];
    block.widths.forEach((w, hi) => {
      const idx = houses.length;
      const h: HouseDef = {
        key: `house_${idx}`,
        x,
        w,
        tier: block.tier,
        floors: t.floors,
        wallTop: t.wallTop,
        peak: t.peak,
      };
      houses.push(h);
      doorWreath(h);
      const y = (hgt: number) => G - hgt;
      // platforms
      const porch = { x1: x - 10, x2: x + w * 0.6, y: y(t.floors[0]), kind: 'porch' as const };
      const bal = { x1: x + w * 0.35, x2: x + w + 8, y: y(t.floors[1]), kind: 'balcony' as const };
      platforms.push(porch, bal);
      let upper = bal;
      if (t.floors[2]) {
        upper = { x1: x - 8, x2: x + w * 0.62, y: y(t.floors[2]), kind: 'balcony' as const };
        platforms.push(upper);
      }
      const roof = { x1: x - 6, x2: x + w + 6, y: y(t.wallTop), kind: 'roof' as const };
      platforms.push(roof);
      const attic = t.extras.length
        ? { x1: x + w * 0.3, x2: x + w * 0.7, y: y(t.extras[0]), kind: 'roof' as const }
        : null;
      if (attic) platforms.push(attic);

      // decorations on the house
      prop('wreath', x + w * 0.12, porch.y);
      if (block.tier >= 1) prop('candles', x + w * 0.42, porch.y);
      prop('lights', x + w * 0.66, bal.y);
      if (block.tier >= 2) prop('wreath', x + w * 0.88, bal.y);
      if (upper !== bal) prop('candles', x + w * 0.3, upper.y);
      prop('lights', x + w * 0.2, roof.y);
      prop('lights', x + w * 0.8, roof.y);
      if (block.tier === 3) prop('deerlights', x + w * 0.5, roof.y);
      else if (block.tier === 2) prop('tree', x + w * 0.5, roof.y);
      if (attic) prop('lights', x + w * 0.5, attic.y);

      // elves
      const gap = t.gap;
      if (hi % 2 === 1 || block.tier >= 1) elf(x + w + gap / 2, G, x + w + 10, x + w + gap - 10);
      if (block.tier >= 1) elf(porch.x1 + 30, porch.y, porch.x1 + 6, porch.x2 - 6);
      if (block.tier >= 2) elf(bal.x2 - 30, bal.y, bal.x1 + 6, bal.x2 - 6);
      if (block.tier >= 3) elf(roof.x1 + 40, roof.y, roof.x1 + 8, roof.x2 - 8);

      // yard decorations
      const kinds = YARD[block.tier];
      const yardStart = x + w + 22;
      const yardEnd = x + w + gap - 22;
      kinds.forEach((kind, ki) => {
        const px = yardStart + ((ki + 0.5) * (yardEnd - yardStart)) / kinds.length;
        const reveals = bi === 0 && hi === 1 && ki === 0 ? 'minor_h1' : undefined;
        prop(reveals ? 'santa' : kind, px, G, reveals);
        if (reveals) pickups.push({ id: 'minor_h1', type: 'health', x: px, y: G - 12, hidden: true });
      });

      // collectibles tied to specific houses
      if (bi === 1 && hi === 2) {
        const cx = x + w * 0.72 + 5;
        const ledge = { x1: cx - 14, x2: cx + 14, y: roof.y - 44, kind: 'roof' as const };
        platforms.push(ledge);
        pickups.push({ id: 'menorah', type: 'menorah', x: cx, y: ledge.y - 14 });
      }
      if (bi === 2 && hi === 2 && attic) {
        pickups.push({ id: 'minor_m1', type: 'meter', x: x + w * 0.5, y: attic.y - 30 });
      }
      if (bi === 3 && hi === 1 && attic) {
        const tower = { x1: x + w * 0.42, x2: x + w * 0.58, y: attic.y - 42, kind: 'roof' as const };
        platforms.push(tower);
        pickups.push({ id: 'minor_m2', type: 'meter', x: x + w * 0.5, y: tower.y - 14 });
      }

      x += w + gap;
    });

    if (bi < 2) {
      const pitW = bi === 0 ? 64 : 80;
      const p1 = x + 30;
      pits.push([p1, p1 + pitW]);
      if (bi === 1) {
        platforms.push({ x1: p1 + 22, x2: p1 + pitW - 22, y: G - 50, kind: 'hedge' });
        pickups.push({ id: 'minor_h2', type: 'health', x: p1 + pitW / 2, y: G - 66 });
      }
      x = p1 + pitW + 70;
      checkpoints.push({ x: x - 40, y: G });
      prop('candles', x - 10, G);
      x += 50;
    } else if (bi === 2) {
      checkpoints.push({ x: x + 10, y: G });
      x += 80;
    }
  });

  checkpoints.push({ x: x + 30, y: G });
  const a1 = x + 90;
  const width = a1 + 480;
  platforms.push(
    { x1: a1 + 80, x2: a1 + 144, y: G - 44, kind: 'hedge' },
    { x1: a1 + 336, x2: a1 + 400, y: G - 44, kind: 'hedge' },
    { x1: a1 + 200, x2: a1 + 280, y: G - 90, kind: 'hedge' },
    { x1: a1 + 110, x2: a1 + 174, y: G - 136, kind: 'hedge' },
    { x1: a1 + 306, x2: a1 + 370, y: G - 136, kind: 'hedge' },
  );
  const backdropHouses: HouseDef[] = [
    { key: 'house_arena', x: a1 + 70, w: 340, tier: 3, floors: [40, 90, 140], wallTop: 190, peak: 70 },
  ];
  backdropHouses.forEach(doorWreath);

  const ground: [number, number][] = [];
  let gx = 0;
  for (const [p1, p2] of pits) {
    ground.push([gx, p1]);
    gx = p2;
  }
  ground.push([gx, width]);

  return {
    id: 'suburbs',
    index: 1,
    name: 'The Suburbs',
    width,
    height: 400,
    groundY: G,
    ground,
    houses,
    backdropHouses,
    platforms: platforms.map((p) => ({ ...p, x1: Math.round(p.x1), x2: Math.round(p.x2) })),
    props,
    elves,
    pickups,
    checkpoints,
    start: { x: 80, y: G - 20 },
    arena: { x1: a1, x2: width, triggerX: a1 + 70, bossX: a1 + 400 },
    boss: 'beacon',
    bossName: 'BEACON',
    bossIntro: "It's Beacon, the searchlight-nosed reindeer!\nWatch out for his bright light and baby reindeer!",
    skyline: 'skyline',
    ice: [],
    slides: [],
    buildings: [],
    mobs: [],
    next: 'townsquare',
  };
}
