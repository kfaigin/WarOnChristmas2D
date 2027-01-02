import { buildSuburbs, LevelDef } from './suburbs';
import { buildTownSquare } from './townsquare';
import { buildMall } from './mall';

/** Neighborhoods in play order; `index` is 1-based and matches the save's unlockedLevel. */
export const LEVEL_IDS = ['suburbs', 'townsquare', 'mall'] as const;

const BUILDERS: Record<string, () => LevelDef> = { suburbs: buildSuburbs, townsquare: buildTownSquare, mall: buildMall };

export function buildLevel(id: string): LevelDef {
  return (BUILDERS[id] ?? buildSuburbs)();
}

export const LEVEL_NAMES: Record<string, string> = { suburbs: 'THE SUBURBS', townsquare: 'TOWN SQUARE', mall: 'THE MALL' };

/** The furthest neighborhood the save has unlocked. */
export function furthestLevel(unlocked: number): string {
  return LEVEL_IDS[Math.min(LEVEL_IDS.length, Math.max(1, unlocked)) - 1];
}
