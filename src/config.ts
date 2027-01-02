import { IS_TOUCH } from './systems/touch';

/** True when WebGL is a CPU renderer (SwiftShader, llvmpipe), which cannot fill a 1080p canvas at 60 FPS. */
function softwareGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    return /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch {
    return true;
  }
}

/**
 * Render scale: 2 draws a 1920x1080 canvas, 1 draws 960x540 (same view, softer art).
 * Picked once at startup from the screen size and GPU (phones and tablets get 1); `?hd=1` / `?hd=0` force it.
 */
export const RES: 1 | 2 = (() => {
  const hd = new URLSearchParams(location.search).get('hd');
  if (hd === '1' || hd === '0') return hd === '1' ? 2 : 1;
  const px = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1);
  return px > 1100 && !IS_TOUCH && !softwareGL() ? 2 : 1;
})();

export const GAME_W = 960 * RES;
export const GAME_H = 540 * RES;
/** Camera zoom: the world view stays 480x270 units. */
export const ZOOM = 2 * RES;
/** Art textures are drawn at ART pixels per world unit; sprites are scaled by 1/ART. */
export const ART = 8;
/** Code-drawn houses and tiles only need to match the 4 screen px per world unit at full resolution. */
export const SCENERY_RES = 4;
/** Menus and HUD are laid out on a 960x540 grid. */
export const UI_ZOOM = RES;
/** Fredoka is narrower than the old pixel font, so text sizes are scaled up. */
export const FONT_SCALE = 1.4;
export const FONT = '"Fredoka", "Arial Rounded MT Bold", sans-serif';

export const TUNING = {
  gravity: 900,
  player: {
    health: 100,
    speed: 140,
    accel: 1600,
    airAccel: 1100,
    jumpVel: 335,
    punch: 10,
    stomp: 20,
    fallStompMult: 0.5,
    fallStompMinVy: 60,
    stompVel: 460,
    punchCooldown: 240,
    iframes: 1000,
    coyoteMs: 90,
    jumpBufferMs: 120,
  },
  monkey: { duration: 8000, scale: 2, speedMult: 1.2, damageMult: 3, ramMinSpeed: 60, ramCooldown: 400 },
  meter: { max: 100, perValue: 4 },
  fairy: { health: 20, contact: 6, speed: 40, dive: 210 },
  wtree: { health: 60, contact: 10, speed: 22, swipe: 14 },
  santa: { health: 380, contact: 10, slam: 16, present: 10, boom: 12, sleighPresent: 10 },
  maria: { health: 420, contact: 12, serenade: 16, mic: 12, icicle: 10, slam: 22 },
  candle: { damage: 15, speed: 380, cooldown: 280 },
  /** Ranged weapons do this fraction of their damage to bosses. */
  rangedBossMult: 0.5,
  grenade: { damage: 25, radius: 28, speed: 230, lift: 150, cooldown: 520 },
  quota: 0.8,
  minor: { health: 10, meterFill: 0.15 },
  prop: {
    small: { value: 1, hp: 10 },
    medium: { value: 3, hp: 10 },
    large: { value: 8, hp: 40 },
    /** The civic tree: stomps and grenades only chip it, so it takes a sustained beating. */
    huge: { value: 25, hp: 120 },
  },
  elf: { minHealth: 30, maxHealth: 60, contact: 5, swipe: 10, speed: 32, cane: 8, caneSpeed: 150, caneRange: 170, caneCooldown: 2400 },
  beacon: { stompImmuneMs: 1600, health: 360, contact: 12, charge: 20, beam: 14, chargeSpeed: 250, flySpeed: 130, flyMs: 3200 },
  reindeer: { health: 20, contact: 10, speed: 150, flySpeed: 90, lifeMs: 8000 },
  worker: { health: 35, contact: 6, bill: 8, billSpeed: 170, range: 190, cooldown: 2200, speed: 28 },
  perfume: { health: 25, contact: 5, cloud: 6, tickMs: 350, range: 50, cooldown: 2600 },
  phone: { health: 20, contact: 10, hopSpeed: 95, hopVel: 230 },
  cop: { health: 80, contact: 8, charge: 18, speed: 30, range: 200, chargeSpeed: 230 },
  hawker: { health: 40, contact: 4, grab: 6, range: 110, leash: 90, speed: 70, holdMs: 900, cooldown: 2500 },
  hammer: { damage: 25, speed: 320, range: 220, returnSpeed: 380, spin: 0.03 },
  escalator: { belt: 50, walk: 90 },
  elevator: { speed: 55, stopMs: 1500, doorMs: 250 },
  stampede: { damage: 15, speed: 190, everyMs: 20000, warnMs: 2200, count: 9 },
};

export const COLORS = {
  hoodie: '#8a8f98',
  hoodieDark: '#5c616a',
  jeans: '#3b5ba5',
  jeansDark: '#2a4178',
  boots: '#141414',
  skin: '#f1c27d',
  hair: '#4a2e1a',
};
