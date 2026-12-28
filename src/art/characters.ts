import Phaser from 'phaser';
import { COLORS } from '../config';
import { makeTex, Painter } from './draw';

type Arm = 'down' | 'swing' | 'punch' | 'up';
interface Pose {
  back: [number, number];
  front: [number, number];
  arm: Arm;
  bob: number;
}

interface HumanPalette {
  hood: string;
  hoodDark: string;
  hair: string;
  skin: string;
  skinDark: string;
  legs: string;
  legsDark: string;
  boots: string;
  trim: string;
  monkey: boolean;
}

const ATHEIST: HumanPalette = {
  hood: COLORS.hoodie,
  hoodDark: COLORS.hoodieDark,
  hair: COLORS.hair,
  skin: COLORS.skin,
  skinDark: '#c98f55',
  legs: COLORS.jeans,
  legsDark: COLORS.jeansDark,
  boots: COLORS.boots,
  trim: '#d8d8d8',
  monkey: false,
};

const MONKEY: HumanPalette = {
  hood: '#7a4a26',
  hoodDark: '#4f2e15',
  hair: '#4f2e15',
  skin: '#e0ae74',
  skinDark: '#b07c45',
  legs: '#6a3e1f',
  legsDark: '#4f2e15',
  boots: COLORS.boots,
  trim: '#8a8f98',
  monkey: true,
};

const POSES: Record<string, Pose> = {
  idle0: { back: [0, 0], front: [0, 0], arm: 'down', bob: 0 },
  idle1: { back: [0, 0], front: [0, 0], arm: 'down', bob: 1 },
  run0: { back: [-2, 0], front: [2, 0], arm: 'swing', bob: 0 },
  run1: { back: [-1, 1], front: [0, 0], arm: 'down', bob: 1 },
  run2: { back: [2, 0], front: [-2, 0], arm: 'down', bob: 0 },
  run3: { back: [0, 0], front: [1, 1], arm: 'swing', bob: 1 },
  jump: { back: [-1, 2], front: [1, 2], arm: 'swing', bob: 0 },
  fall: { back: [-1, 0], front: [1, 1], arm: 'up', bob: 0 },
  punch: { back: [-2, 0], front: [2, 0], arm: 'punch', bob: 0 },
  stomp: { back: [0, 0], front: [0, 0], arm: 'up', bob: 0 },
  hurt: { back: [-1, 1], front: [1, 0], arm: 'up', bob: 1 },
};

function drawHuman(g: Painter, c: HumanPalette, pose: Pose): void {
  const { p } = g;
  const b = pose.bob;
  // legs
  const [bdx, bl] = pose.back;
  const [fdx, fl] = pose.front;
  p(5 + bdx, 16, 3, 5 - bl, c.legsDark);
  p(4 + bdx, 21 - bl, 4, 3, c.boots);
  p(8 + fdx, 16, 3, 5 - fl, c.legs);
  p(8 + fdx, 21 - fl, 4, 3, c.boots);
  p(11 + fdx, 22 - fl, 1, 1, '#333');
  // hood + head
  p(4, 3 + b, 2, 6, c.hoodDark);
  p(6, 3 + b, 5, 5, c.skin);
  p(11, 5 + b, 1, 1, c.skin);
  p(5, 1 + b, 6, 2, c.hair);
  p(5, 3 + b, 1, 3, c.hair);
  p(10, 2 + b, 1, 1, c.hair);
  p(9, 4 + b, 1, 2, '#141414');
  p(8, 7 + b, 2, 1, c.skinDark);
  if (c.monkey) {
    p(5, 3 + b, 1, 2, c.skin);
    p(4, 4 + b, 1, 2, c.skinDark);
    p(7, 3 + b, 4, 1, c.hair);
    p(9, 6 + b, 3, 2, c.skinDark);
    p(10, 6 + b, 1, 1, '#141414');
  }
  // torso
  p(6, 8 + b, 5, 1, c.hoodDark);
  p(4, 9 + b, 8, 7, c.hood);
  p(4, 9 + b, 1, 7, c.hoodDark);
  if (c.monkey) {
    p(6, 10 + b, 5, 5, c.skin);
    p(4, 9 + b, 2, 3, c.trim);
  } else {
    p(6, 13 + b, 5, 2, c.hoodDark);
    p(8, 9 + b, 1, 2, c.trim);
    p(10, 9 + b, 1, 2, c.trim);
  }
  // arm
  const aw = c.monkey ? 4 : 3;
  switch (pose.arm) {
    case 'down':
      p(8, 10 + b, aw, 5, c.hoodDark);
      p(8, 15 + b, aw, 2, c.skin);
      break;
    case 'swing':
      p(5, 10 + b, aw, 5, c.hoodDark);
      p(5, 15 + b, aw, 2, c.skin);
      break;
    case 'punch':
      p(9, 10 + b, 5, aw, c.hoodDark);
      p(13, 9 + b, 3, aw + 1, c.skin);
      p(15, 10 + b, 1, 1, c.skinDark);
      break;
    case 'up':
      p(10, 2 + b, aw, 8, c.hoodDark);
      p(10, 0 + b, aw, 2, c.skin);
      p(3, 4 + b, 2, 6, c.hoodDark);
      break;
  }
}

function drawElf(g: Painter, frame: 'walk0' | 'walk1' | 'windup' | 'swipe', variant: number): void {
  const { p } = g;
  const outfit = ['#2f9e44', '#1c7c54', '#c92a2a'][variant % 3];
  const outfitDark = ['#1f6e30', '#125c3c', '#8f1d1d'][variant % 3];
  const hat = variant % 3 === 2 ? '#2f9e44' : '#d62828';
  const step = frame === 'walk1' ? 1 : 0;
  // hat
  p(1, 1, 2, 2, '#ffffff');
  p(3, 2, 2, 1, hat);
  p(4, 3, 5, 2, hat);
  p(3, 5, 7, 1, '#f1f3f5');
  // face
  p(4, 6, 5, 3, '#f5c99b');
  p(3, 6, 1, 2, '#f5c99b');
  p(2, 5, 1, 1, '#f5c99b');
  p(7, 7, 1, 1, '#111111');
  p(8, 8, 1, 1, '#e88a8a');
  // body
  p(3, 9, 6, 4, outfit);
  p(3, 9, 6, 1, outfitDark);
  p(3, 11, 6, 1, '#111111');
  p(6, 11, 1, 1, '#ffd43b');
  // legs
  p(4 - step, 13, 2, 2, '#ffffff');
  p(4 - step, 14, 2, 1, '#d62828');
  p(6 + step, 13, 2, 2, '#ffffff');
  p(6 + step, 13, 2, 1, '#d62828');
  p(3 - step, 15, 3, 1, outfitDark);
  p(6 + step, 15, 4, 1, outfitDark);
  p(9 + step, 14, 1, 1, outfitDark);
  // arm and candy cane
  if (frame === 'windup') {
    p(8, 6, 2, 4, outfitDark);
    for (let i = 0; i < 6; i++) p(9, i, 1, 1, i % 2 ? '#ffffff' : '#e03131');
    p(10, 0, 1, 1, '#e03131');
    p(11, 1, 1, 1, '#ffffff');
  } else if (frame === 'swipe') {
    p(8, 10, 2, 2, outfitDark);
    for (let i = 0; i < 5; i++) p(10 + i, 10, 1, 1, i % 2 ? '#ffffff' : '#e03131');
    p(15, 9, 1, 1, '#e03131');
  } else {
    p(6, 10, 2, 2, outfitDark);
    p(6, 12, 2, 1, '#f5c99b');
  }
}

function drawReindeer(g: Painter, frame: number): void {
  const { p } = g;
  const fur = '#8b5a2b';
  p(3, 5, 1, 2, '#ffffff');
  p(4, 5, 12, 5, fur);
  p(5, 9, 10, 1, '#c49a6c');
  p(14, 3, 3, 4, fur);
  p(15, 2, 4, 4, fur);
  p(19, 4, 1, 1, '#ff4040');
  p(17, 3, 1, 1, '#111111');
  p(15, 0, 1, 2, '#d8c08a');
  p(17, 0, 1, 2, '#d8c08a');
  p(14, 0, 1, 1, '#d8c08a');
  p(18, 0, 1, 1, '#d8c08a');
  if (frame >= 2) {
    // flying: legs tucked back and forward
    const o = frame === 3 ? 1 : 0;
    p(2, 10 + o, 4, 1, fur);
    p(3, 11, 3, 1, fur);
    p(15, 10 - o, 4, 1, fur);
    p(14, 11, 3, 1, fur);
    p(1, 12 - o, 1, 1, '#ffd43b');
    return;
  }
  const o = frame ? 1 : -1;
  p(5 + o, 10, 1, 4, fur);
  p(7 - o, 10, 1, 4, fur);
  p(13 + o, 10, 1, 4, fur);
  p(15 - o, 10, 1, 4, fur);
}

type BeaconFrame = 'idle' | 'run0' | 'run1' | 'windup' | 'beam' | 'rear' | 'fly0' | 'fly1';
function drawBeacon(g: Painter, frame: BeaconFrame): void {
  const { p } = g;
  const fur = '#7a4a24';
  const furLight = '#9a6638';
  const antler = '#d8c08a';
  const headDy = frame === 'windup' ? 5 : frame === 'rear' ? -4 : 0;
  const bodyRot = frame === 'rear' ? -3 : 0;
  // tail
  p(5, 16 + bodyRot, 3, 3, '#ffffff');
  // body
  p(8, 16 + bodyRot, 28, 13, fur);
  p(8, 16 + bodyRot, 28, 2, furLight);
  p(10, 26 + bodyRot, 24, 3, '#c49a6c');
  // legs
  const legs = (offs: number[]) => {
    const xs = [10, 14, 30, 34];
    xs.forEach((x, i) => {
      const dy = frame === 'rear' && i >= 2 ? -4 : 0;
      p(x + offs[i], 29 + dy, 3, 9, fur);
      p(x + offs[i], 38 + dy, 3, 2, '#222222');
    });
  };
  if (frame === 'fly0' || frame === 'fly1') {
    // legs stretched fore and aft, like a flying reindeer
    const o = frame === 'fly1' ? 1 : 0;
    p(1, 28 + o, 10, 3, fur);
    p(0, 28 + o, 2, 3, '#222222');
    p(4, 31 - o, 8, 3, fur);
    p(2, 31 - o, 2, 3, '#222222');
    p(33, 26 - o, 10, 3, fur);
    p(43, 26 - o, 2, 3, '#222222');
    p(31, 29 + o, 9, 3, fur);
    p(40, 29 + o, 2, 3, '#222222');
    p(3 + o * 2, 36, 1, 1, '#ffd43b');
    p(7 - o * 2, 38, 1, 1, '#fff3bf');
  } else if (frame === 'run0') legs([-2, 2, -2, 2]);
  else if (frame === 'run1') legs([2, -2, 2, -2]);
  else legs([0, 0, 0, 0]);
  // neck/head
  p(31, 10 + headDy, 8, 10, fur);
  p(34, 6 + headDy, 11, 8, fur);
  p(41, 9 + headDy, 5, 5, furLight);
  p(38, 8 + headDy, 2, 2, '#111111');
  p(38, 8 + headDy, 1, 1, '#ffffff');
  p(33, 4 + headDy, 2, 3, furLight);
  // harness
  p(31, 16 + bodyRot, 8, 2, '#b00020');
  p(34, 18 + bodyRot, 2, 2, '#ffd43b');
  // antlers
  const a = (x: number, y: number, w: number, h: number) => p(x, y + headDy, w, h, antler);
  a(35, 0, 1, 6);
  a(33, 1, 2, 1);
  a(36, 2, 2, 1);
  a(39, 0, 1, 6);
  a(40, 1, 2, 1);
  a(37, 0, 1, 1);
  a(32, 0, 1, 1);
  // searchlight nose
  p(45, 8 + headDy, 3, 7, '#4b4f58');
  const lens = frame === 'beam' ? '#ffffff' : frame === 'windup' ? '#ffe066' : '#ffd43b';
  p(46, 9 + headDy, 2, 5, lens);
  if (frame === 'beam') p(47, 8 + headDy, 1, 7, '#fff9db');
}

export function generateCharacters(scene: Phaser.Scene): void {
  for (const [name, pose] of Object.entries(POSES)) {
    makeTex(scene, `p_${name}`, 16, 24, (g) => drawHuman(g, ATHEIST, pose));
    makeTex(scene, `m_${name}`, 16, 24, (g) => drawHuman(g, MONKEY, pose));
  }
  for (let v = 0; v < 3; v++) {
    for (const f of ['walk0', 'walk1', 'windup', 'swipe'] as const) {
      makeTex(scene, `elf${v}_${f}`, 16, 16, (g) => drawElf(g, f, v));
    }
  }
  makeTex(scene, 'deer_0', 20, 14, (g) => drawReindeer(g, 0));
  makeTex(scene, 'deer_1', 20, 14, (g) => drawReindeer(g, 1));
  makeTex(scene, 'deer_f0', 20, 14, (g) => drawReindeer(g, 2));
  makeTex(scene, 'deer_f1', 20, 14, (g) => drawReindeer(g, 3));
  for (const f of ['idle', 'run0', 'run1', 'windup', 'beam', 'rear', 'fly0', 'fly1'] as const) {
    makeTex(scene, `beacon_${f}`, 48, 40, (g) => drawBeacon(g, f));
  }
}

export function createAnimations(scene: Phaser.Scene): void {
  const a = scene.anims;
  for (const pre of ['p', 'm']) {
    a.create({ key: `${pre}_idle`, frames: [{ key: `${pre}_idle0` }, { key: `${pre}_idle1` }], frameRate: 2, repeat: -1 });
    a.create({
      key: `${pre}_run`,
      frames: [0, 1, 2, 3].map((i) => ({ key: `${pre}_run${i}` })),
      frameRate: 12,
      repeat: -1,
    });
  }
  for (let v = 0; v < 3; v++) {
    a.create({ key: `elf${v}_walk`, frames: [{ key: `elf${v}_walk0` }, { key: `elf${v}_walk1` }], frameRate: 6, repeat: -1 });
  }
  a.create({ key: 'deer_run', frames: [{ key: 'deer_0' }, { key: 'deer_1' }], frameRate: 10, repeat: -1 });
  a.create({ key: 'beacon_run', frames: [{ key: 'beacon_run0' }, { key: 'beacon_run1' }], frameRate: 10, repeat: -1 });
  a.create({ key: 'deer_fly', frames: [{ key: 'deer_f0' }, { key: 'deer_f1' }], frameRate: 6, repeat: -1 });
  a.create({ key: 'beacon_fly', frames: [{ key: 'beacon_fly0' }, { key: 'beacon_fly1' }], frameRate: 5, repeat: -1 });
}
