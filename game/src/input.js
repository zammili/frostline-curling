// Keyboard and pointer state: the mouse aims, Space or the left button fills the weight meter
// and then sweeps, A/D pick the curl, Enter moves the match on. This file only reports intents.

export class InputController {
  constructor(canvas, renderer, handlers) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.handlers = handlers;
    this.spaceDown = false;
    this.mouseDown = false;
    this.pointer = { x: 700, y: 402, inside: false };

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mouseup', (e) => this.onMouseUp(e));
    canvas.addEventListener('mouseleave', () => { this.pointer.inside = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get held() {
    return this.spaceDown || this.mouseDown;
  }

  onKeyDown(e) {
    if (e.repeat) return;
    const key = e.key;
    if (key === ' ' || key === 'Spacebar') {
      e.preventDefault();
      this.spaceDown = true;
      this.handlers.holdStart?.();
    } else if (key === 'Enter') {
      e.preventDefault();
      this.handlers.confirm?.();
    } else if (key === 'a' || key === 'A' || key === 'ArrowLeft') {
      this.handlers.curl?.(-1);
    } else if (key === 'd' || key === 'D' || key === 'ArrowRight') {
      this.handlers.curl?.(1);
    } else if (key === 'r' || key === 'R') {
      this.handlers.restart?.();
    }
  }

  onKeyUp(e) {
    if (e.key === ' ' || e.key === 'Spacebar') {
      this.spaceDown = false;
      this.handlers.holdEnd?.();
    }
  }

  onMouseMove(e) {
    const p = this.renderer.pointerFromEvent(e);
    this.pointer = { x: p.x, y: p.y, inside: true };
    this.handlers.aim?.(p.x, p.y);
  }

  onMouseDown(e) {
    if (e.button !== 0) return;
    this.mouseDown = true;
    this.handlers.holdStart?.();
  }

  onMouseUp(e) {
    if (e.button !== 0) return;
    if (!this.mouseDown) return;
    this.mouseDown = false;
    this.handlers.holdEnd?.();
  }
}
