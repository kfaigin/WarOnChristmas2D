import deathUrl from '../assets/audio/death.mp3';
import screamUrl from '../assets/audio/beacon_scream.mp3';
import explosionUrl from '../assets/audio/beacon_explosion.mp3';
import bellsUrl from '../assets/audio/sleighbells.mp3';
/** The user's notification-bells screen-change sound. */
import screenChangeUrl from '../assets/audio/screenchange_bells.mp3';
/** The user's Hava Nagila clip for the menorah pickup screen. */
import havaNagilaUrl from '../assets/audio/havanagila.mp3';
import gateSlamUrl from '../assets/audio/gateslam.mp3';
import beaconIntroUrl from '../assets/audio/beacon_intro.mp3';
import mariaIntroUrl from '../assets/audio/maria_intro.mp3';
import venisonUrl from '../assets/audio/venison_effects.mp3';
import secularUrl from '../assets/audio/secular_celebration.mp3';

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
const hurtUrls = Object.values(
  import.meta.glob('../assets/audio/hurt*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const elfDieUrls = Object.values(
  import.meta.glob('../assets/audio/elfdie*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const mariaVoiceUrls = Object.values(
  import.meta.glob('../assets/audio/mariasing*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const mariaHighUrls = Object.values(
  import.meta.glob('../assets/audio/mariahigh*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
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
/** Decoded sample lengths in seconds, known once a sample has loaded. */
const durations = new Map<string, number>();

/** Fetch and decode a sample once, ahead of time so it plays without delay. */
function preload(url: string): Promise<AudioBuffer | null> {
  const a = audio();
  if (!a) return Promise.resolve(null);
  if (!samples.has(url)) {
    samples.set(url, fetch(url).then((r) => r.arrayBuffer()).then((b) => a.decodeAudioData(b)).then((buf) => {
      durations.set(url, buf.duration);
      return buf;
    }).catch(() => null));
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

interface Loop {
  src?: AudioBufferSourceNode;
  gain?: GainNode;
}
const loops = new Map<string, Loop>();

/** Start (with a short fade-in) or fade out a looping (or play-once) sample; repeated calls with the same state do nothing. */
function setLoop(url: string, on: boolean, vol: number, repeat = true): void {
  const cur = loops.get(url);
  if (on && !muted) {
    if (cur) return;
    const l: Loop = {};
    loops.set(url, l);
    void preload(url).then((buf) => {
      const a = audio();
      if (!a || !buf || loops.get(url) !== l) return;
      l.src = a.createBufferSource();
      l.src.buffer = buf;
      l.src.loop = repeat;
      if (!repeat) l.src.onended = () => loops.get(url) === l && loops.delete(url);
      l.gain = a.createGain();
      l.gain.gain.setValueAtTime(0, a.currentTime);
      l.gain.gain.linearRampToValueAtTime(vol, a.currentTime + 0.15);
      l.src.connect(l.gain).connect(a.destination);
      l.src.start();
    });
  } else if (cur) {
    loops.delete(url);
    const a = audio();
    if (!a || !cur.src || !cur.gain) return;
    const t = a.currentTime;
    cur.gain.gain.cancelScheduledValues(t);
    cur.gain.gain.setValueAtTime(cur.gain.gain.value, t);
    cur.gain.gain.linearRampToValueAtTime(0, t + 0.3);
    cur.src.stop(t + 0.32);
  }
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

let muzakTimer = 0;

export const sfx = {
  unlock: () => [deathUrl, ...crashUrls, ...glassUrls, ...candleUrls, ...wreathUrls, ...elfDieUrls, ...hurtUrls, ...mariaVoiceUrls, ...mariaHighUrls, screamUrl, explosionUrl, bellsUrl, screenChangeUrl, havaNagilaUrl, gateSlamUrl, beaconIntroUrl, mariaIntroUrl, venisonUrl, secularUrl].forEach((u) => void preload(u)),
  death: () => sample(deathUrl, 0.9),
  gateSlam: () => sample(gateSlamUrl, 0.9),
  /** Boss entrance clips: play once, faded out early if the fight ends first. */
  beaconIntro: (on: boolean) => setLoop(beaconIntroUrl, on, 0.5, false),
  mariaIntro: (on: boolean) => setLoop(mariaIntroUrl, on, 0.9, false),
  /** Boss-kill victory clips. Return their length in seconds. */
  beaconVictory: (): number => {
    sample(venisonUrl, 0.9);
    return durations.get(venisonUrl) ?? 3.1;
  },
  mariaVictory: (): number => {
    sample(secularUrl, 0.9);
    return durations.get(secularUrl) ?? 8.3;
  },
  toggleMute: () => {
    muted = !muted;
    if (muted) [...loops.keys()].forEach((u) => setLoop(u, false, 0));
    return muted;
  },
  isMuted: () => muted,
  jump: () => tone(320, 0.12, 'square', 0.05, 240),
  /** Slide-whistle swoop down the playground slide. */
  slide: () => tone(1100, 0.5, 'sine', 0.06, -750),
  punch: () => tone(140, 0.08, 'square', 0.06, -60),
  stomp: () => {
    tone(90, 0.2, 'triangle', 0.15, -50);
    noise(0.15, 0.08);
  },
  hit: () => tone(220, 0.07, 'sawtooth', 0.05, -120),
  breakProp: (kind: string) => sample(pick(breakPools[kind] ?? crashUrls), 0.6),
  hurt: () => sample(pick(hurtUrls), 0.7),
  pickup: () => sample(screenChangeUrl, 0.7),
  /** Hava Nagila, once, while the menorah screen is up; fades out when it closes. */
  menorahSong: (on: boolean) => setLoop(havaNagilaUrl, on, 0.55, false),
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
  /** Sleigh bells loop while `on` (Beacon in the air). */
  bells: (on: boolean) => setLoop(bellsUrl, on, 0.5),
  bossRoar: () => tone(110, 0.6, 'sawtooth', 0.08, -60),
  beam: () => tone(1500, 0.5, 'sine', 0.04, 400),
  grenade: () => {
    tone(90, 0.35, 'sawtooth', 0.09, -50);
    tone(180, 0.12, 'square', 0.05, -150, 0.02);
  },
  fairySwoop: () => tone(1200, 0.25, 'sine', 0.04, -700),
  fairyDie: () => [1568, 1319, 1047, 784].forEach((f, i) => tone(f, 0.08, 'triangle', 0.04, 0, i * 0.05)),
  treeGrowl: () => tone(80, 0.4, 'sawtooth', 0.06, -20),
  treeDie: () => {
    tone(70, 0.5, 'sawtooth', 0.08, -40);
    [1800, 2200, 1600].forEach((f, i) => tone(f, 0.05, 'triangle', 0.03, 0, 0.1 + i * 0.06));
  },
  /** Placeholder diva voice: a wobbling vowel, no melody. */
  mariaSing: (dur = 0.6) => {
    tone(440, dur, 'sawtooth', 0.035, 30);
    tone(660, dur, 'triangle', 0.03, 40);
  },
  /** One of the user's shout-sung clips, at random, for Maria's serenade. Returns its length in seconds. */
  mariaVoice: (): number => {
    const url = pick(mariaVoiceUrls);
    sample(url, 0.8);
    return durations.get(url) ?? 2.9;
  },
  /** One of the user's high-note clips, at random, as Maria summons her icicles. */
  mariaHighNote: () => sample(pick(mariaHighUrls), 0.8),
  mariaHigh: () => tone(1760, 0.7, 'sine', 0.05, 300),
  micThrow: () => tone(500, 0.3, 'triangle', 0.04, 500),
  icicle: () => tone(2400, 0.12, 'triangle', 0.04, -1200),
  slam: () => tone(60, 0.5, 'square', 0.09, -30),
  mariaScream: () => tone(900, 1.2, 'sawtooth', 0.06, -600),
  hoho: () => [0, 0.32, 0.64].forEach((d) => tone(150, 0.26, 'sawtooth', 0.06, -40, d)),
  santaDown: () => tone(220, 1.2, 'sawtooth', 0.07, -160),
  santaIntro: (on: boolean) => {
    if (on) [0, 0.32, 0.64].forEach((d) => tone(150, 0.26, 'sawtooth', 0.06, -40, d));
  },
  /** Placeholder victory: sleigh bells and a jingle; returns its length in seconds. */
  santaVictory: (): number => {
    setLoop(bellsUrl, true, 0.5);
    [523, 523, 523, 0, 523, 523, 523, 0, 523, 659, 392, 440, 523].forEach((f, i) => f && tone(f, 0.25, 'square', 0.04, 0, i * 0.22));
    window.setTimeout(() => setLoop(bellsUrl, false, 0.5), 3200);
    return 3.2;
  },
  ding: () => [1319, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.05, 0, i * 0.25)),
  /** Elevator muzak: a soft bossa-ish Jingle Bells loop while riding. */
  muzak: (on: boolean) => {
    if (muzakTimer) clearInterval(muzakTimer);
    muzakTimer = 0;
    if (!on || muted) return;
    const tune = [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659, 0, 0, 0, 698, 698, 698, 698, 698, 659, 659, 659, 659, 587, 587, 659, 587, 0, 784, 0];
    let i = 0;
    const step = () => {
      const f = tune[i++ % tune.length];
      if (f) {
        tone(f, 0.22, 'sine', 0.03);
        tone(f / 2, 0.22, 'triangle', 0.015);
      }
    };
    step();
    muzakTimer = window.setInterval(step, 190);
  },
  phoneHop: () => [1760, 1568].forEach((f, i) => tone(f, 0.06, 'square', 0.025, 0, i * 0.07)),
  segway: () => tone(180, 0.6, 'sawtooth', 0.04, 260),
  billThrow: () => tone(900, 0.12, 'triangle', 0.03, -400),
  spray: () => noise(0.35, 0.05),
  hammerThrow: () => tone(300, 0.25, 'sawtooth', 0.04, 200),
  hammerCatch: () => tone(600, 0.08, 'square', 0.04, 200),
  stampede: () => {
    noise(1.2, 0.08);
    tone(70, 1.2, 'sawtooth', 0.06, -20);
  },
  clear: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'square', 0.05, 0, i * 0.12)),
};
