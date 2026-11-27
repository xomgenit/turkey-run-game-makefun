// input.js — keyboard and mouse input for Gobble Dash.
//
// The turkey can be steered three ways, all live at once:
//   - arrow keys / WASD for direct movement,
//   - holding the mouse button to run toward the cursor,
//   - Space or a quick mouse tap for the flutter-dash.
// This module only records what the player is asking for; the game loop
// decides what the turkey actually does with it.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false, seen: false };
    this.dashQueued = false;
    this.confirmQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.lastTapAt = 0;
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (event) => {
      const code = event.code;
      if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();
      if (event.repeat) return;
      this.keys.add(code);
      if (code === 'Space') this.dashQueued = true;
      if (code === 'Enter') this.confirmQueued = true;
      if (code === 'KeyP' || code === 'Escape') this.pauseQueued = true;
      if (code === 'KeyM') this.muteQueued = true;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointer.down = false;
    });

    const track = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.pointer.x = (event.clientX - rect.left) * scaleX;
      this.pointer.y = (event.clientY - rect.top) * scaleY;
      this.pointer.seen = true;
    };
    this.canvas.addEventListener('pointermove', track);
    this.canvas.addEventListener('pointerdown', (event) => {
      track(event);
      this.pointer.down = true;
      this.confirmQueued = true;
      // A quick second tap is a flutter-dash, for mouse-only players.
      const now = performance.now();
      if (now - this.lastTapAt < 320) this.dashQueued = true;
      this.lastTapAt = now;
    });
    window.addEventListener('pointerup', () => {
      this.pointer.down = false;
    });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // Unit movement vector from the keyboard, or null when no key is held.
  keyVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  // Each queued press is consumed exactly once by the game loop.
  takeDash() {
    const v = this.dashQueued;
    this.dashQueued = false;
    return v;
  }

  takeConfirm() {
    const v = this.confirmQueued;
    this.confirmQueued = false;
    return v;
  }

  takePause() {
    const v = this.pauseQueued;
    this.pauseQueued = false;
    return v;
  }

  takeMute() {
    const v = this.muteQueued;
    this.muteQueued = false;
    return v;
  }
}
