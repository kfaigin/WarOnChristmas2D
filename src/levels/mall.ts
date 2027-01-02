import type { PropKind } from '../art/props';
import type {
  BlockDef, CheckpointDef, ElevatorDef, EscalatorDef, LevelDef, MobDef, MobType, PickupDef, PlatformDef, PropDef, StoreDef, WetDef,
} from './suburbs';

/** Floor surfaces, ground floor first. Each storey is 72 high under an 8-thick slab. */
export const MALL_FLOORS = [368, 288, 208];
const [F1, F2, F3] = MALL_FLOORS;
const CEIL = 136;
const SLAB = 8;
const W = 3900;

/**
 * Mission 3: a three-storey indoor mall in cross-section. Floors are solid; escalators and elevators are the only way
 * between them. A food court in the middle lets out on the 2nd floor, and the Meet Santa display at the far end is the arena.
 */
export function buildMall(): LevelDef {
  const blocks: BlockDef[] = [{ x1: 0, x2: W, y1: 116, y2: CEIL, kind: 'ceiling' }];
  const props: PropDef[] = [];
  const mobs: MobDef[] = [];
  const stores: StoreDef[] = [];
  const platforms: PlatformDef[] = [];
  const pickups: PickupDef[] = [];
  const wet: WetDef[] = [];
  let pid = 0;
  let seed = 700;

  const slab = (x1: number, x2: number, y: number) => blocks.push({ x1, x2, y1: y, y2: y + SLAB, kind: 'slab' });
  /** A wall filling one storey, from the slab above down to floor y. */
  const wall = (x1: number, x2: number, y: number) => blocks.push({ x1, x2, y1: y - 72, y2: y, kind: 'wall' });
  const prop = (kind: PropKind, x: number, y: number, reveals?: string, scale?: number) =>
    props.push({ id: `m${pid++}`, kind, x: Math.round(x), y: Math.round(y), reveals, scale });
  const HANG: Partial<Record<PropKind, number>> = { ornament: 22, snowflake: 22, salebanner: 48 };
  /** Hung from the slab above floor y. */
  const hang = (kind: PropKind, x: number, floor: number) => prop(kind, x, floor - 72 + (HANG[kind] ?? 22));
  const mob = (type: MobType, x: number, y: number, minX: number, maxX: number) => mobs.push({ type, x, y, minX, maxX, scale: 1 });
  const store = (name: string, kind: StoreDef['kind'], x: number, y: number, w: number) => {
    const door = Math.round(w * (seed % 2 ? 0.3 : 0.7));
    const s: StoreDef = { key: `store_${stores.length}`, x, y, w, h: 72, name, kind, seed: seed++, door };
    stores.push(s);
    if (kind !== 'closed' && kind !== 'backroom') {
      prop('displaytree', x + (door < w / 2 ? w * 0.75 : w * 0.25), y);
      hang('salebanner', x + w / 2, y);
    }
    return s;
  };
  const wetFloor = (x1: number, x2: number, y: number) => {
    wet.push({ x1, x2, y });
    prop('wetsign', x1 - 6, y);
  };

  // ---------- structure ----------
  slab(0, 1400, F2);
  slab(0, 1400, F3);
  slab(1980, 3408, F2);
  slab(2000, 3408, F3);
  wall(800, 808, F1); // ground floor closed for renovation: the way on is upstairs
  wall(1392, 1400, F3);
  wall(1400, 1404, F2);
  wall(1976, 1980, F2);
  wall(2000, 2004, F3);
  wall(2000, 2008, F1);
  wall(3400, 3408, F2);
  wall(3400, 3408, F3);

  const escalators: EscalatorDef[] = [
    { xb: 300, yb: F1, xt: 400, yt: F2, up: true },
    { xb: 300, yb: F2, xt: 200, yt: F3, up: false },
    { xb: 1500, yb: F1, xt: 1400, yt: F2, up: false },
    { xb: 1880, yb: F1, xt: 1980, yt: F2, up: true },
    { xb: 2250, yb: F2, xt: 2150, yt: F3, up: false },
    { xb: 2550, yb: F1, xt: 2450, yt: F2, up: false },
    { xb: 2700, yb: F1, xt: 2800, yt: F2, up: true },
    { xb: 3250, yb: F1, xt: 3150, yt: F2, up: false },
  ];
  const elevators: ElevatorDef[] = [
    { x: 1000, floors: MALL_FLOORS, phase: 0 },
    { x: 2950, floors: MALL_FLOORS, phase: 2 },
  ];

  // ---------- west wing ----------
  store('Banana Republican', 'clothing', 20, F1, 150);
  store('Toys "R" Used', 'toys', 470, F1, 150);
  store('Pardon Our Dust', 'closed', 680, F1, 120);
  store('Vinyl Countdown', 'music', 1040, F1, 140);
  store('Kay-Ching Jewelers', 'jewelry', 1220, F1, 150);
  store('Forever 51', 'clothing', 30, F2, 140);
  store('Suit Yourself', 'swim', 440, F2, 140);
  store('Bed Bath & Beyoncé', 'house', 640, F2, 160);
  store('Barnes & Ignoble', 'books', 1060, F2, 160);
  store('Thong Kong', 'swim', 10, F3, 170);
  store('Build-A-Bored', 'toys', 300, F3, 150);
  store('Bling Dynasty', 'jewelry', 540, F3, 140);
  store('Sam Goodbye Records', 'music', 740, F3, 160);
  store('Pottery Barnacle', 'house', 1100, F3, 160);

  for (const x of [240, 420, 880, 1380]) hang('ornament', x, F1);
  for (const x of [380, 960, 1200]) hang('snowflake', x, F2);
  for (const x of [230, 460, 960, 1300]) hang(x % 3 ? 'ornament' : 'snowflake', x, F3);
  prop('giftwrap', 180, F1);
  prop('giftwrap', 900, F2);
  prop('giftwrap', 1300, F3);
  wetFloor(570, 640, F1);

  mob('hawker', 200, F1, 80, 280);
  mob('worker', 560, F1, 420, 780);
  mob('phone', 1150, F1, 830, 1380);
  mob('phone', 250, F2, 60, 380);
  mob('perfume', 560, F2, 480, 640);
  mob('worker', 900, F2, 700, 1380);
  mob('perfume', 420, F3, 300, 520);
  mob('phone', 900, F3, 700, 1380);

  // The Hammer and Sickle is stashed in Thong Kong's stock room: in sight from the start, reached by going up and doubling back.
  pickups.push({ id: 'hammer', type: 'hammer', x: 60, y: F3 - 12 });
  pickups.push({ id: 'mall_h1', type: 'health', x: 1250, y: F1 - 14 });

  // ---------- food court ----------
  const court: StoreDef = { key: 'store_court', x: 1400, y: F1, w: 600, h: F1 - CEIL, name: 'FOOD COURT', kind: 'court', seed: seed++, door: 0 };
  stores.push(court);
  const stalls: [string, number][] = [['Panda Distress', 1420], ['Orange Julius Caesar', 1545], ['Auntie Anne-gry Pretzels', 1680], ['Sbarro-ed Time', 1815]];
  for (const [name, x] of stalls) stores.push({ key: `store_${stores.length}`, x, y: F1, w: 118, h: 58, name, kind: 'food', seed: seed++, door: 59 });
  for (const [x1, x2] of [[1530, 1562], [1620, 1652], [1720, 1752], [1810, 1842]]) platforms.push({ x1, x2, y: F1 - 14, kind: 'wood' });
  for (const [x1, x2] of [[1516, 1576], [1706, 1766]]) platforms.push({ x1, x2, y: F1 - 34, kind: 'awning' });
  prop('bigsnowman', 1690, F1, 'mall_m1');
  pickups.push({ id: 'mall_m1', type: 'meter', x: 1690, y: F1 - 14, hidden: true });
  for (const x of [1480, 1600, 1800, 1900]) prop(x % 200 ? 'snowflake' : 'ornament', x, F1 - 66);
  prop('giftwrap', 1600, F1);
  wetFloor(1660, 1700, F1);
  mob('perfume', 1460, F1, 1420, 1510);
  mob('worker', 1760, F1, 1520, 1860);
  mob('phone', 1600, F1, 1520, 1860);

  // ---------- east wing ----------
  const lane1 = [
    store('The Gap Year', 'clothing', 2030, F1, 150),
    store('Tome Depot', 'books', 2220, F1, 150),
    store('Foot Lacker', 'clothing', 3000, F1, 150),
  ];
  const lane2 = [
    store('Toys "R" Used', 'toys', 2010, F2, 140),
    store('Sam Goodbye Records', 'music', 2290, F2, 150),
    store('Hot Topical', 'clothing', 2560, F2, 140),
    store("Claire's Bears", 'jewelry', 2840, F2, 140),
    store('Suit Yourself', 'swim', 3120, F2, 150),
  ];
  const lane3 = [
    store("Victoria's Secret Santa", 'clothing', 2250, F3, 170),
    store('Crate & Parrot', 'house', 2500, F3, 160),
    store('Hallmarked Down', 'books', 3150, F3, 160),
  ];

  prop('fountain', 2640, F1, 'mall_m2');
  pickups.push({ id: 'mall_m2', type: 'meter', x: 2640, y: F1 - 12, hidden: true });
  for (const x of [2400, 2660, 3300]) hang('ornament', x, F1);
  for (const x of [2480, 2720, 3060]) hang('snowflake', x, F2);
  for (const x of [2140, 2440, 2700, 2900, 3340]) hang(x % 3 ? 'ornament' : 'snowflake', x, F3);
  prop('giftwrap', 2880, F1);
  prop('giftwrap', 3340, F2);
  prop('giftwrap', 2800, F3);
  wetFloor(2760, 2840, F2);
  pickups.push({ id: 'mall_h2', type: 'health', x: 2070, y: F3 - 14 });

  mob('hawker', 2350, F1, 2060, 2500);
  mob('cop', 2850, F1, 2320, 3380);
  mob('perfume', 3150, F1, 3040, 3300);
  mob('phone', 2300, F2, 2100, 2440);
  mob('hawker', 2620, F2, 2420, 2900);
  mob('worker', 3100, F2, 2920, 3380);
  mob('worker', 2450, F3, 2200, 2800);
  mob('phone', 2700, F3, 2500, 2900);
  mob('perfume', 3100, F3, 3010, 3200);

  // ---------- Meet Santa ----------
  stores.push({ key: 'store_santa', x: 3408, y: F1, w: W - 3408, h: F1 - CEIL, name: 'MEET SANTA', kind: 'santa', seed: seed++, door: 0 });

  // North Pole arena: candy-cane ledges to dodge shockwaves and presents
  for (const [x1, x2, y] of [[3475, 3560, F1 - 32], [3610, 3700, F1 - 62], [3750, 3835, F1 - 32]]) platforms.push({ x1, x2, y, kind: 'candy' });

  const checkpoints: CheckpointDef[] = [{ x: 80, y: F1 }, { x: 1450, y: F1 }, { x: 2070, y: F2 }, { x: 3320, y: F1 }];

  return {
    id: 'mall',
    index: 3,
    name: 'The Mall',
    width: W,
    height: 386,
    groundY: F1,
    ground: [[0, W]],
    houses: [],
    backdropHouses: [],
    platforms,
    props,
    elves: [],
    pickups,
    checkpoints,
    start: { x: 50, y: F1 - 20 },
    arena: { x1: 3420, x2: W - 10, triggerX: 3470, bossX: 3760 },
    boss: 'santa',
    bossName: 'SANTA CLAUS',
    bossIntro:
      "He's making a list and checking it twice, and you're on it!\nDodge his sack slams, exploding presents and sleigh, plus every elf and sugarplum fairy he calls in.",
    skyline: 'skyline_town',
    ice: [],
    slides: [],
    buildings: [],
    mobs,
    camTop: 116,
    blocks,
    escalators,
    elevators,
    stores,
    wet,
    stampede: [
      { y: F1, x1: 2010, x2: 3400, doors: lane1.map((s) => s.x + s.door) },
      { y: F2, x1: 1990, x2: 3400, doors: lane2.map((s) => s.x + s.door), wall: true },
      { y: F3, x1: 2010, x2: 3400, doors: lane3.map((s) => s.x + s.door), wall: true },
    ],
    groundTex: ['tile_mallfloor', 'tile_mallbase'],
    checkpointTex: ['checkpoint_map_off', 'checkpoint_map_on'],
  };
}
