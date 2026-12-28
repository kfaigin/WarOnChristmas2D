import Phaser from 'phaser';

type KeyName =
  | 'A' | 'D' | 'W' | 'S' | 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'SPACE'
  | 'J' | 'K' | 'Q' | 'ESC' | 'P' | 'M' | 'ENTER';

const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

/** Unified keyboard / mouse / gamepad input, sampled once per frame. */
export class Controls {
  left = false;
  right = false;
  down = false;
  jumpHeld = false;
  jumpPressed = false;
  punchPressed = false;
  fireHeld = false;
  firePressed = false;
  switchPressed = false;
  pausePressed = false;
  mutePressed = false;
  /** Unit aim vector in the side-view plane, or null to use facing. */
  aim: Phaser.Math.Vector2 | null = null;

  private keys: Record<KeyName, Phaser.Input.Keyboard.Key>;
  private prevPad: boolean[] = [];
  private mouseAim = false;
  private queuedPunch = false;
  private queuedFire = false;
  private queuedPause = false;

  constructor(private scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = kb.addKeys('A,D,W,S,LEFT,RIGHT,UP,DOWN,SPACE,J,K,Q,ESC,P,M,ENTER') as Record<
      KeyName,
      Phaser.Input.Keyboard.Key
    >;
    kb.on('keydown-ESC', () => (this.queuedPause = true));
    kb.on('keydown-P', () => (this.queuedPause = true));
    scene.input.mouse?.disableContextMenu();
    scene.input.on('pointermove', () => (this.mouseAim = true));
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.mouseAim = true;
      if (p.rightButtonDown()) this.queuedFire = true;
      else this.queuedPunch = true;
    });
  }

  private pad(): Phaser.Input.Gamepad.Gamepad | undefined {
    const gp = this.scene.input.gamepad;
    return gp && gp.total > 0 ? gp.getPad(0) ?? gp.pad1 : undefined;
  }

  update(origin: { x: number; y: number }): void {
    const k = this.keys;
    const J = Phaser.Input.Keyboard.JustDown;
    const pad = this.pad();
    const btn = (i: number) => !!pad && !!pad.buttons[i] && pad.buttons[i].pressed;
    const now: boolean[] = pad ? pad.buttons.map((b) => b.pressed) : [];
    const padJust = (i: number) => !!now[i] && !this.prevPad[i];
    const lx = pad ? pad.leftStick.x : 0;
    const ly = pad ? pad.leftStick.y : 0;

    this.left = k.A.isDown || k.LEFT.isDown || lx < -0.35 || btn(PAD.LEFT);
    this.right = k.D.isDown || k.RIGHT.isDown || lx > 0.35 || btn(PAD.RIGHT);
    this.down = k.S.isDown || k.DOWN.isDown || ly > 0.6 || btn(PAD.DOWN);
    this.jumpHeld = k.W.isDown || k.UP.isDown || k.SPACE.isDown || btn(PAD.A);
    this.jumpPressed = J(k.W) || J(k.UP) || J(k.SPACE) || padJust(PAD.A);
    this.punchPressed = J(k.J) || padJust(PAD.X) || padJust(PAD.B) || this.queuedPunch;
    const pointer = this.scene.input.activePointer;
    this.fireHeld = k.K.isDown || btn(PAD.RT) || btn(PAD.RB) || (pointer.isDown && pointer.rightButtonDown());
    this.firePressed = J(k.K) || padJust(PAD.RT) || padJust(PAD.RB) || this.queuedFire;
    this.switchPressed = J(k.Q) || padJust(PAD.Y);
    this.pausePressed = J(k.ESC) || J(k.P) || padJust(PAD.START) || this.queuedPause;
    this.mutePressed = J(k.M);
    this.queuedPunch = false;
    this.queuedFire = false;
    this.queuedPause = false;

    this.aim = null;
    if (pad && Math.hypot(pad.rightStick.x, pad.rightStick.y) > 0.4) {
      this.aim = new Phaser.Math.Vector2(pad.rightStick.x, pad.rightStick.y).normalize();
      this.mouseAim = false;
    } else if (this.mouseAim) {
      const cam = this.scene.cameras.main;
      const wp = cam.getWorldPoint(pointer.x, pointer.y);
      const v = new Phaser.Math.Vector2(wp.x - origin.x, wp.y - origin.y);
      if (v.lengthSq() > 16) this.aim = v.normalize();
    }
    this.prevPad = now;
  }
}
