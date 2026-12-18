import type { Action } from './types';

const KEY_MAP: Record<string, Action[]> = {
  ArrowLeft: ['left'],
  KeyA: ['left'],
  ArrowRight: ['right'],
  KeyD: ['right'],
  ArrowUp: ['up', 'jump'],
  KeyW: ['up', 'jump'],
  ArrowDown: ['down'],
  KeyS: ['down'],
  Space: ['jump'],
  KeyZ: ['jump'],
  KeyJ: ['attack'],
  KeyX: ['attack'],
  KeyK: ['dodge'],
  KeyC: ['dodge'],
  ShiftLeft: ['dodge'],
  ShiftRight: ['dodge'],
  KeyE: ['interact'],
  KeyF: ['interact'],
  KeyQ: ['skill'],
  KeyL: ['skill'],
  Escape: ['pause'],
  KeyP: ['pause'],
  Enter: ['confirm'],
};

const GAME_KEYS = new Set(Object.keys(KEY_MAP));

export class Input {
  private keysDown = new Set<string>();
  private held = new Set<Action>();
  private pressed = new Set<Action>();
  private released = new Set<Action>();
  private touchHeld = new Set<Action>();
  private touchPressed = new Set<Action>();
  private padHeld = new Set<Action>();
  private padPressed = new Set<Action>();
  private textFocused = false;

  constructor(target: Window = window) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
    document.addEventListener('focusin', this.onFocusIn);
    document.addEventListener('focusout', this.onFocusOut);
  }

  private onFocusIn = (e: FocusEvent) => {
    const el = e.target as HTMLElement | null;
    this.textFocused = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    if (this.textFocused) this.clearHeld();
  };

  private onFocusOut = () => {
    this.textFocused = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.textFocused && e.code !== 'Escape') return;
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      e.target instanceof HTMLButtonElement &&
      !e.target.closest('.is-playing > .pause-corner, .touch-controls')
    )
      return;
    const actions = KEY_MAP[e.code];
    if (!actions) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!this.keysDown.has(e.code)) {
      this.keysDown.add(e.code);
      for (const action of actions) this.pressed.add(action);
    }
    this.rebuildKeyboardHeld();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (!KEY_MAP[e.code]) return;
    this.keysDown.delete(e.code);
    this.rebuildKeyboardHeld();
  };

  private onBlur = () => {
    this.keysDown.clear();
    this.clearHeld();
  };

  private clearHeld() {
    this.held.clear();
    this.released.clear();
  }

  private rebuildKeyboardHeld() {
    const next = new Set<Action>();
    for (const code of this.keysDown) {
      for (const action of KEY_MAP[code] ?? []) next.add(action);
    }
    for (const action of this.held) {
      if (!next.has(action)) this.released.add(action);
    }
    this.held = next;
  }

  pulseKey(code: string): void {
    for (const action of KEY_MAP[code] ?? []) this.pressed.add(action);
  }

  holdKey(code: string, down: boolean): void {
    if (down && !this.keysDown.has(code)) this.pulseKey(code);
    if (down) this.keysDown.add(code);
    else this.keysDown.delete(code);
    this.rebuildKeyboardHeld();
  }

  setVirtual(action: Action, down: boolean): void {
    if (down) {
      if (!this.touchHeld.has(action)) this.touchPressed.add(action);
      this.touchHeld.add(action);
    } else {
      this.touchHeld.delete(action);
      this.released.add(action);
    }
  }

  releaseAllVirtual(): void {
    this.touchHeld.clear();
    this.touchPressed.clear();
  }

  pollGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pad = Array.from(navigator.getGamepads()).find((p): p is Gamepad => !!p && p.connected);
    const next = new Set<Action>();
    if (!pad) {
      this.padHeld.clear();
      this.padPressed.clear();
      return;
    }

    const b = pad.buttons.map((btn) => btn.pressed);
    if ((pad.axes[0] ?? 0) < -0.35 || b[14]) next.add('left');
    if ((pad.axes[0] ?? 0) > 0.35 || b[15]) next.add('right');
    if ((pad.axes[1] ?? 0) < -0.45 || b[12]) next.add('up');
    if ((pad.axes[1] ?? 0) > 0.45 || b[13]) next.add('down');
    if (b[0]) next.add('jump');
    if (b[2]) next.add('attack');
    if (b[1]) next.add('dodge');
    if (b[3]) next.add('interact');
    if (b[5] || b[7]) next.add('skill');
    if (b[9]) next.add('pause');
    if (b[0] || b[9]) next.add('confirm');

    for (const action of next) {
      if (!this.padHeld.has(action)) this.padPressed.add(action);
    }
    for (const action of this.padHeld) {
      if (!next.has(action)) this.released.add(action);
    }
    this.padHeld = next;
  }

  isDown(action: Action): boolean {
    return this.held.has(action) || this.touchHeld.has(action) || this.padHeld.has(action);
  }

  consume(action: Action): boolean {
    const hit = this.pressed.has(action) || this.touchPressed.has(action) || this.padPressed.has(action);
    if (!hit) return false;
    this.pressed.delete(action);
    this.touchPressed.delete(action);
    this.padPressed.delete(action);
    return true;
  }

  wasReleased(action: Action): boolean {
    return this.released.has(action);
  }

  /**
   * Called after all fixed simulation steps for the current animation frame.
   * Held state persists; one-shot presses are discarded so stale inputs never leak.
   */
  endFrame(): void {
    this.pressed.clear();
    this.touchPressed.clear();
    this.padPressed.clear();
    this.released.clear();
  }
}
