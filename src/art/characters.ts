import Phaser from 'phaser';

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
  a.create({ key: 'p_die', frames: [0, 1, 2, 3].map((i) => ({ key: `p_die${i}` })), frameRate: 5, repeat: 0 });
  for (let v = 0; v < 3; v++) {
    a.create({ key: `elf${v}_walk`, frames: [0, 1, 2, 3].map((i) => ({ key: `elf${v}_walk${i}` })), frameRate: 7, repeat: -1 });
  }
  a.create({ key: 'dancer_walk', frames: [0, 1, 2, 3].map((i) => ({ key: `dancer_walk${i}` })), frameRate: 6, repeat: -1 });
  a.create({ key: 'deer_run', frames: [{ key: 'deer_0' }, { key: 'deer_1' }], frameRate: 10, repeat: -1 });
  a.create({ key: 'beacon_run', frames: [{ key: 'beacon_run0' }, { key: 'beacon_run1' }], frameRate: 10, repeat: -1 });
  a.create({ key: 'deer_fly', frames: [{ key: 'deer_f0' }, { key: 'deer_f1' }], frameRate: 6, repeat: -1 });
  a.create({ key: 'beacon_die', frames: [0, 1, 2, 3].map((i) => ({ key: `beacon_die${i}` })), frameRate: 2.5, repeat: 0 });
  a.create({ key: 'beacon_fly', frames: [{ key: 'beacon_fly0' }, { key: 'beacon_fly1' }], frameRate: 5, repeat: -1 });
}
