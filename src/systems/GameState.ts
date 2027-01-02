export type PowerId = 'menorah' | 'grenade' | 'hammer';

export interface SaveData {
  unlockedLevel: number;
  powers: PowerId[];
  maxHealthBonus: number;
  meterBonus: number;
  minorsCollected: string[];
  cleared: string[];
  monkeyIntroSeen: boolean;
}

const KEY = 'war-on-christmas-save-v1';

const fresh = (): SaveData => ({
  unlockedLevel: 1,
  powers: [],
  maxHealthBonus: 0,
  meterBonus: 0,
  minorsCollected: [],
  cleared: [],
  monkeyIntroSeen: false,
});

class GameStateImpl {
  save: SaveData = fresh();

  load(): void {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.save = { ...fresh(), ...(JSON.parse(raw) as Partial<SaveData>) };
    } catch {
      this.save = fresh();
    }
  }

  persist(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.save));
    } catch {
      /* storage unavailable */
    }
  }

  hasSave(): boolean {
    return localStorage.getItem(KEY) !== null;
  }

  reset(): void {
    this.save = fresh();
    localStorage.removeItem(KEY);
  }

  hasPower(p: PowerId): boolean {
    return this.save.powers.includes(p);
  }

  grantPower(p: PowerId): void {
    if (!this.hasPower(p)) {
      this.save.powers.push(p);
      this.persist();
    }
  }

  collectMinor(id: string, kind: 'health' | 'meter', healthAmt: number, meterAmt: number): void {
    if (this.save.minorsCollected.includes(id)) return;
    this.save.minorsCollected.push(id);
    if (kind === 'health') this.save.maxHealthBonus += healthAmt;
    else this.save.meterBonus += meterAmt;
    this.persist();
  }

  markCleared(levelId: string, levelIndex: number): void {
    if (!this.save.cleared.includes(levelId)) this.save.cleared.push(levelId);
    this.save.unlockedLevel = Math.max(this.save.unlockedLevel, levelIndex + 1);
    this.persist();
  }
}

export const GameState = new GameStateImpl();
