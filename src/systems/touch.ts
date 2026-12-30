import { sfx } from './sfx';

/**
 * On-screen phone controls: a DOM overlay (thumb stick plus buttons) drawn over the canvas,
 * so it can use the letterbox margins and the safe areas around notches.
 * `?touch=1` / `?touch=0` force it on or off.
 */
const param = new URLSearchParams(location.search).get('touch');
export const IS_TOUCH =
  param === '1' ||
  (param !== '0' &&
    navigator.maxTouchPoints > 0 &&
    (matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)));

export const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const IS_STANDALONE =
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

type Button = 'jump' | 'punch' | 'fire' | 'switch' | 'pause' | 'mute';

/** Live state read by Controls each frame. Presses are queued so a tap between frames still counts. */
export const touch = {
  /** Stick deflection, each axis in -1..1 (y down). */
  x: 0,
  y: 0,
  held: new Set<Button>(),
  queued: new Set<Button>(),
  consume(b: Button): boolean {
    return this.queued.delete(b);
  },
};

let overlay: HTMLDivElement | null = null;
let wantFullscreen = false;

const STICK_DEAD = 0.25;

function makeStick(parent: HTMLElement): void {
  const base = document.createElement('div');
  base.className = 'tc-stick';
  const knob = document.createElement('div');
  knob.className = 'tc-knob';
  base.appendChild(knob);
  parent.appendChild(base);
  let id: number | null = null;
  const move = (e: PointerEvent) => {
    const r = base.getBoundingClientRect();
    const rad = r.width / 2;
    let dx = (e.clientX - (r.left + rad)) / rad;
    let dy = (e.clientY - (r.top + rad)) / rad;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    touch.x = Math.abs(dx) < STICK_DEAD ? 0 : dx;
    touch.y = Math.abs(dy) < STICK_DEAD ? 0 : dy;
    knob.style.transform = `translate(${dx * 45}%, ${dy * 45}%)`;
  };
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null;
    touch.x = touch.y = 0;
    knob.style.transform = '';
  };
  base.addEventListener('pointerdown', (e) => {
    id = e.pointerId;
    base.setPointerCapture(id);
    move(e);
  });
  base.addEventListener('pointermove', (e) => e.pointerId === id && move(e));
  base.addEventListener('pointerup', end);
  base.addEventListener('pointercancel', end);
}

function makeButton(parent: HTMLElement, name: Button, text: string): void {
  const el = document.createElement('div');
  el.className = `tc-btn tc-${name}`;
  el.textContent = text;
  parent.appendChild(el);
  const ids = new Set<number>();
  el.addEventListener('pointerdown', (e) => {
    ids.add(e.pointerId);
    el.setPointerCapture(e.pointerId);
    touch.held.add(name);
    touch.queued.add(name);
    el.classList.add('down');
  });
  const up = (e: PointerEvent) => {
    ids.delete(e.pointerId);
    if (ids.size) return;
    touch.held.delete(name);
    el.classList.remove('down');
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}

/** Show the on-screen controls while a level is being played (no-op on non-touch devices). */
export function showTouchControls(on: boolean): void {
  if (!overlay) return;
  overlay.style.display = on ? '' : 'none';
  touch.x = touch.y = 0;
  touch.held.clear();
  touch.queued.clear();
  overlay.querySelectorAll('.down').forEach((el) => el.classList.remove('down'));
  overlay.querySelectorAll<HTMLElement>('.tc-knob').forEach((el) => (el.style.transform = ''));
}

/** Ask for fullscreen + landscape on the next tap (a menu choice is a pointerdown, which can't request it). */
export function requestLandscape(): void {
  if (IS_TOUCH && !document.fullscreenElement && 'requestFullscreen' in document.documentElement) wantFullscreen = true;
}

export function initTouch(): void {
  // Let Web Audio play with the iPhone ring/silent switch set to silent (Safari 16.4+).
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';

  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  // A touch pointerdown doesn't count as a user gesture; pointerup does, so audio and fullscreen start here.
  document.addEventListener('pointerup', () => {
    sfx.unlock();
    if (!wantFullscreen) return;
    wantFullscreen = false;
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => undefined);
  });

  if (!IS_TOUCH) return;
  document.body.classList.add('touch');
  overlay = document.createElement('div');
  overlay.id = 'touch-controls';
  const left = document.createElement('div');
  left.className = 'tc-left';
  makeStick(left);
  const right = document.createElement('div');
  right.className = 'tc-right';
  makeButton(right, 'switch', 'SWITCH');
  makeButton(right, 'fire', 'FIRE');
  makeButton(right, 'punch', 'PUNCH');
  makeButton(right, 'jump', 'JUMP');
  const top = document.createElement('div');
  top.className = 'tc-top';
  makeButton(top, 'pause', '❚❚');
  makeButton(top, 'mute', '♪');
  overlay.append(left, right, top);
  document.body.appendChild(overlay);
  showTouchControls(false);

  // Pause the level when the phone is turned upright.
  matchMedia('(orientation: portrait)').addEventListener('change', (e) => {
    if (e.matches && overlay?.style.display !== 'none') touch.queued.add('pause');
  });
}
