export const GAME_W = 1920;
export const GAME_H = 1080;
/** Camera zoom: the world view stays 480x270 units. */
export const ZOOM = 4;
/** Art textures are drawn at ART pixels per world unit; sprites are scaled by 1/ART. */
export const ART = 8;
/** Code-drawn houses only need to match the 4 screen px per world unit at 1080p. */
export const HOUSE_RES = 4;
/** Menus and HUD are laid out on a 960x540 grid. */
export const UI_ZOOM = 2;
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
  monkey: { duration: 8000, scale: 2, speedMult: 1.2, damageMult: 3, ramMinSpeed: 60, ramCooldown: 400, ramHurtMult: 0.25 },
  meter: { max: 100, perValue: 4 },
  candle: { damage: 15, speed: 380, cooldown: 280 },
  grenade: { damage: 25, radius: 28 },
  quota: 0.8,
  minor: { health: 10, meterFill: 0.15 },
  prop: {
    small: { value: 1, hp: 10 },
    medium: { value: 3, hp: 10 },
    large: { value: 8, hp: 40 },
  },
  elf: { minHealth: 30, maxHealth: 60, contact: 5, swipe: 10, speed: 32 },
  beacon: { health: 360, contact: 12, charge: 20, beam: 14, chargeSpeed: 250, flySpeed: 130, flyMs: 3200 },
  reindeer: { health: 20, contact: 10, speed: 150, flySpeed: 90, lifeMs: 8000 },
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
