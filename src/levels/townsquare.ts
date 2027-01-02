import type { PropKind } from '../art/props';
import type {
  BuildingDef, CheckpointDef, ElfDef, LevelDef, MobDef, PickupDef, PlatformDef, PlatformKind, PropDef, SlideDef,
} from './suburbs';

const G = 368;

/** Mission 2: a side-view main street of shops, cafes, a bandstand, a skating rink, a playground and the civic tree. */
export function buildTownSquare(): LevelDef {
  const buildings: BuildingDef[] = [];
  const platforms: PlatformDef[] = [];
  const props: PropDef[] = [];
  const elves: ElfDef[] = [];
  const mobs: MobDef[] = [];
  const pickups: PickupDef[] = [];
  const checkpoints: CheckpointDef[] = [{ x: 80, y: G }];
  const pits: [number, number][] = [];
  const ice: [number, number][] = [];
  const slides: SlideDef[] = [];
  let pid = 0;
  let eid = 0;
  let seed = 300;
  const prop = (kind: PropKind, x: number, y: number, reveals?: string, scale?: number) =>
    props.push({ id: `t${pid++}`, kind, x: Math.round(x), y, reveals, scale });
  const plat = (x1: number, x2: number, y: number, kind: PlatformKind) => {
    const p = { x1: Math.round(x1), x2: Math.round(x2), y: Math.round(y), kind };
    platforms.push(p);
    return p;
  };
  const elf = (x: number, y: number, minX: number, maxX: number) => {
    const scales = [1, 1.2, 0.9, 1.4, 1.1, 1.3];
    elves.push({ x, y, minX, maxX, scale: scales[eid % scales.length], variant: eid % 3 });
    eid++;
  };
  const fairy = (x: number, y: number, range: number) => mobs.push({ type: 'fairy', x, y, minX: x - range, maxX: x + range, scale: 1 });
  const tree = (x: number, minX: number, maxX: number, scale = 1) => mobs.push({ type: 'tree', x, y: G, minX, maxX, scale });

  type Style = NonNullable<BuildingDef['style']>;
  /** A village storefront: awning over the display window, a balcony ledge, a walkable roof line with a decorative roof above. */
  const store = (kind: 'shop' | 'cafe' | 'diner', x: number, w: number, h: number, sign: string, style: Style) => {
    const floors = h > 120 ? [44, 92] : [44];
    buildings.push({ key: `bld_${buildings.length}`, kind, x, w, h, floors, sign, seed: seed++, style, ledge: floors[floors.length - 1] + 30 });
    const awning = plat(x + w * 0.08, x + w * 0.62, G - 34, 'awning');
    const ledge = plat(x + w * 0.45, x + w - 4, G - floors[floors.length - 1] - 30, 'stone');
    const roof = plat(x - 4, x + w + 4, G - h, 'stone');
    prop('shopwin', x + w * 0.8, G);
    prop('garland', x + w * 0.35, awning.y);
    prop('garland', x + w * 0.72, ledge.y);
    // garlands hung under the eaves and over the door
    const n = Math.max(2, Math.floor((w - 8) / 46));
    for (let i = 0; i < n; i++) prop('garland', x + 4 + ((w - 8) * (i + 0.5)) / n, roof.y + 18);
    prop('garland', x + w * 0.66 + 6, G - 22);
    prop('lights', x + w * 0.25, roof.y);
    prop('wreath', x + w * 0.75, roof.y);
    return { awning, ledge, roof };
  };

  // opening sidewalk
  prop('banner', 150, G);
  prop('garland', 220, G);
  prop('candles', 260, G);

  let x = 300;
  // block 1: shops
  store('shop', x, 170, 118, 'Claus & Effect Toys', 'gable');
  elf(x + 200, G, x + 175, x + 245);
  x += 260;
  const s2 = store('cafe', x, 160, 110, 'Fa La La Latte', 'side');
  elf(s2.awning.x1 + 20, s2.awning.y, s2.awning.x1 + 4, s2.awning.x2 - 4);
  prop('banner', x + 190, G);
  fairy(x + 200, G - 90, 60);
  x += 250;
  const s3 = store('shop', x, 200, 150, 'Yule Love It Gifts', 'mansard');
  elf(s3.roof.x1 + 30, s3.roof.y, s3.roof.x1 + 6, s3.roof.x2 - 6);
  const perch = plat(x + 86, x + 114, s3.roof.y - 46, 'stone');
  pickups.push({ id: 'minor_th1', type: 'health', x: x + 100, y: perch.y - 14 });
  prop('inflatable', x + 240, G);
  tree(x + 250, x + 215, x + 300);
  x += 320;

  // gap 1
  pits.push([x, x + 70]);
  plat(x + 20, x + 50, G - 46, 'wood');
  x += 70 + 60;
  checkpoints.push({ x: x - 30, y: G });

  // block 2: diner, cafe, bandstand
  const d1 = store('diner', x, 210, 122, "Season's Eatings", 'dutch');
  elf(x + 30, G, x + 10, x + 120);
  elf(d1.ledge.x1 + 10, d1.ledge.y, d1.ledge.x1 + 4, d1.ledge.x2 - 4);
  prop('santa', x + 250, G);
  x += 300;
  // bandstand: stage, roof and a high ledge with the muhindi
  buildings.push({ key: `bld_${buildings.length}`, kind: 'bandstand', x, w: 200, h: 110, floors: [24], seed: seed++ });
  const stage = plat(x, x + 200, G - 24, 'wood');
  const bandRoof = plat(x + 10, x + 190, G - 96, 'wood');
  plat(x - 40, x + 6, G - 58, 'wood');
  prop('candles', x + 40, stage.y);
  prop('bush', x + 160, stage.y);
  prop('garland', x + 100, bandRoof.y);
  const crown = plat(x + 84, x + 116, bandRoof.y - 44, 'wood');
  pickups.push({ id: 'muhindi', type: 'muhindi', x: x + 100, y: crown.y - 14 });
  elf(x + 100, stage.y, x + 20, x + 180);
  fairy(x + 100, G - 150, 80);
  x += 260;
  const c2 = store('cafe', x, 160, 112, 'Dough the Halls', 'gable');
  tree(x + 80, x + 10, x + 150, 1.1);
  prop('inflatable', x + 200, G, 'minor_th2');
  pickups.push({ id: 'minor_th2', type: 'health', x: x + 200, y: G - 12, hidden: true });
  elf(c2.roof.x1 + 40, c2.roof.y, c2.roof.x1 + 6, c2.roof.x2 - 6);
  x += 260;
  checkpoints.push({ x: x - 20, y: G });

  // skating rink: slippery ice with jumps above it
  const rink1 = x + 20;
  const rink2 = rink1 + 360;
  ice.push([rink1, rink2]);
  buildings.push({ key: `bld_${buildings.length}`, kind: 'rink', x: rink1, w: rink2 - rink1, h: 84, floors: [], sign: 'SKATING RINK', seed: seed++ });
  prop('lights', rink1 + 4, G);
  plat(rink1 + 70, rink1 + 130, G - 50, 'ice');
  plat(rink1 + 170, rink1 + 230, G - 90, 'ice');
  plat(rink1 + 270, rink1 + 330, G - 50, 'ice');
  prop('snowman', rink1 + 200, G);
  prop('wreath', rink1 + 200, G - 90);
  pickups.push({ id: 'minor_tm1', type: 'meter', x: rink1 + 200, y: G - 150 });
  plat(rink1 + 188, rink1 + 212, G - 132, 'ice');
  fairy(rink1 + 100, G - 110, 70);
  fairy(rink1 + 280, G - 120, 70);
  elf(rink1 + 120, G, rink1 + 20, rink1 + 340);
  x = rink2 + 40;
  prop('inflatable', x, G);
  prop('banner', x + 40, G);
  x += 80;

  // playground: steps up a climbing frame, a slide back down
  buildings.push({ key: `bld_${buildings.length}`, kind: 'playground', x, w: 220, h: 100, floors: [], seed: seed++ });
  plat(x + 10, x + 50, G - 30, 'metal');
  plat(x + 50, x + 100, G - 62, 'metal');
  const top = plat(x + 90, x + 150, G - 96, 'metal');
  // matches the slide drawn by the playground facade
  slides.push({ x0: x + 150, y0: G - 96, cx: x + 190, cy: G - 70, x1: x + 216, y1: G - 4 });
  prop('candles', x + 120, top.y);
  prop('nativity', x + 260, G);
  tree(x + 70, x + 20, x + 200, 1.25);
  fairy(x + 120, G - 160, 90);
  const bar = plat(x + 105, x + 135, top.y - 48, 'metal');
  pickups.push({ id: 'minor_tm2', type: 'meter', x: x + 120, y: bar.y - 14 });
  x += 320;
  checkpoints.push({ x: x - 30, y: G });

  // civic tree plaza: the giant tree between two stone planters you can climb
  prop('bush', x + 10, G);
  plat(x + 30, x + 80, G - 40, 'stone');
  plat(x + 60, x + 110, G - 84, 'stone');
  prop('civictree', x + 160, G);
  plat(x + 210, x + 260, G - 84, 'stone');
  plat(x + 240, x + 290, G - 40, 'stone');
  prop('nativity', x + 330, G);
  elf(x + 85, G - 84, x + 64, x + 106);
  elf(x + 235, G - 84, x + 214, x + 256);
  tree(x + 320, x + 300, x + 380, 1.4);
  fairy(x + 160, G - 200, 100);
  x += 420;
  const s4 = store('shop', x, 180, 132, 'Silent Night Records', 'side');
  elf(s4.awning.x1 + 20, s4.awning.y, s4.awning.x1 + 4, s4.awning.x2 - 4);
  x += 240;

  checkpoints.push({ x: x + 30, y: G });
  const a1 = x + 90;
  const width = a1 + 480;
  // Maria's concert stage: risers and lighting trusses
  plat(a1 + 70, a1 + 150, G - 44, 'wood');
  plat(a1 + 330, a1 + 410, G - 44, 'wood');
  plat(a1 + 200, a1 + 280, G - 92, 'metal');
  plat(a1 + 100, a1 + 170, G - 140, 'metal');
  plat(a1 + 310, a1 + 380, G - 140, 'metal');
  buildings.push({ key: 'bld_arena', kind: 'hall', x: a1 + 50, w: 380, h: 170, floors: [60, 120], sign: 'TOWN HALL', seed: seed++ });

  const ground: [number, number][] = [];
  let gx = 0;
  for (const [p1, p2] of pits) {
    ground.push([gx, p1]);
    gx = p2;
  }
  ground.push([gx, width]);

  return {
    id: 'townsquare',
    index: 2,
    name: 'Town Square',
    width,
    height: 400,
    groundY: G,
    ground,
    houses: [],
    backdropHouses: [],
    platforms,
    props,
    elves,
    pickups,
    checkpoints,
    start: { x: 80, y: G - 20 },
    arena: { x1: a1, x2: width, triggerX: a1 + 70, bossX: a1 + 400 },
    boss: 'maria',
    next: 'mall',
    bossName: 'MARIA CANDY',
    bossIntro: "It's everyone's favorite holiday diva: Maria Candy!\nIf her power-notes don't get you, her stage dives just might!",
    skyline: 'skyline_town',
    ice,
    slides,
    buildings,
    mobs,
  };
}
