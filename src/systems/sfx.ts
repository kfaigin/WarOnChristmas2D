import deathUrl from '../assets/audio/death.mp3';
import screamUrl from '../assets/audio/beacon_scream.mp3';
import explosionUrl from '../assets/audio/beacon_explosion.mp3';

const crashUrls = Object.values(
  import.meta.glob('../assets/audio/crash*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const glassUrls = Object.values(
  import.meta.glob('../assets/audio/glass*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const candleUrls = Object.values(
  import.meta.glob('../assets/audio/candle*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const wreathUrls = Object.values(
  import.meta.glob('../assets/audio/wreath*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const elfDieUrls = Object.values(
  import.meta.glob('../assets/audio/elfdie*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
/** Decoration kinds with their own break sounds; everything else crashes. */
const breakPools: Record<string, string[]> = { lights: glassUrls, candles: candleUrls, wreath: wreathUrls };
const pick = (urls: string[]): string => urls[Math.floor(Math.random() * urls.length)];

let ctx: AudioContext | null = null;
let muted = false;

function audio(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

const samples = new Map<string, Promise<AudioBuffer | null>>();

/** Fetch and decode a sample once, ahead of time so it plays without delay. */
function preload(url: string): Promise<AudioBuffer | null> {
  const a = audio();
  if (!a) return Promise.resolve(null);
  if (!samples.has(url)) {
    samples.set(url, fetch(url).then((r) => r.arrayBuffer()).then((b) => a.decodeAudioData(b)).catch(() => null));
  }
  return samples.get(url)!;
}

function sample(url: string, vol: number): void {
  if (muted) return;
  void preload(url).then((buf) => {
    const a = audio();
    if (!a || !buf || muted) return;
    const src = a.createBufferSource();
    const gn = a.createGain();
    gn.gain.value = vol;
    src.buffer = buf;
    src.connect(gn).connect(a.destination);
    src.start();
  });
}

type Wave = OscillatorType;
function tone(freq: number, dur: number, type: Wave, vol: number, slide = 0, delay = 0): void {
  const a = audio();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const gn = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  gn.gain.setValueAtTime(vol, t);
  gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(gn).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number): void {
  const a = audio();
  if (!a || muted) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  const gn = a.createGain();
  gn.gain.value = vol;
  src.buffer = buf;
  src.connect(gn).connect(a.destination);
  src.start();
}

export const sfx = {
  unlock: () => [deathUrl, ...crashUrls, ...glassUrls, ...candleUrls, ...wreathUrls, ...elfDieUrls, screamUrl, explosionUrl].forEach((u) => void preload(u)),
  death: () => sample(deathUrl, 0.9),
  toggleMute: () => (muted = !muted),
  isMuted: () => muted,
  jump: () => tone(320, 0.12, 'square', 0.05, 240),
  punch: () => tone(140, 0.08, 'square', 0.06, -60),
  stomp: () => {
    tone(90, 0.2, 'triangle', 0.15, -50);
    noise(0.15, 0.08);
  },
  hit: () => tone(220, 0.07, 'sawtooth', 0.05, -120),
  breakProp: (kind: string) => sample(pick(breakPools[kind] ?? crashUrls), 0.6),
  hurt: () => tone(180, 0.25, 'sawtooth', 0.07, -120),
  pickup: () => {
    tone(660, 0.08, 'square', 0.05);
    tone(990, 0.12, 'square', 0.05, 0, 0.08);
  },
  power: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.05, 0, i * 0.09)),
  shoot: () => tone(700, 0.08, 'triangle', 0.05, -300),
  elfDie: () => sample(pick(elfDieUrls), 0.7),
  burst: () => {
    noise(0.25, 0.07);
    tone(1200, 0.2, 'triangle', 0.03, 800);
  },
  monkey: () => [196, 247, 294, 392].forEach((f, i) => tone(f, 0.12, 'sawtooth', 0.06, 0, i * 0.07)),
  checkpoint: () => [784, 988].forEach((f, i) => tone(f, 0.12, 'square', 0.05, 0, i * 0.1)),
  beaconScream: () => sample(screamUrl, 0.9),
  beaconExplode: () => sample(explosionUrl, 0.9),
  bossRoar: () => tone(110, 0.6, 'sawtooth', 0.08, -60),
  beam: () => tone(1500, 0.5, 'sine', 0.04, 400),
  clear: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'square', 0.05, 0, i * 0.12)),
};
