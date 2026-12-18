/* The sound of the film, drawn under the player, with every cue on it.

   A boundary you can see and drag is the difference between fixing a timing in
   two seconds and guessing at it with a 0.1 second button. The waveform is
   drawn from the decoded sound track: one bar per slice, the cue blocks over
   it, a handle at each end of the line being worked on.

   Nothing here talks to the network. It draws, and it reports what she did. */

const LANE_H = 22;   // the strip at the top that holds one bar per line

const COLOURS = {
  back: '#0d0d12',
  waveLow: '#3f3b57',
  waveTop: '#8b74f0',
  cue: 'rgba(185,167,255,0.34)',
  cueEdge: 'rgba(185,167,255,0.75)',
  active: 'rgba(139,116,240,0.8)',
  activeEdge: '#b9a7ff',
  play: '#edebf2',
  handle: '#b9a7ff',
};

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/* One number per bucket: the loudest sample in it. */
export function peaksFromMono(mono, buckets = 2400) {
  const n = Math.max(1, Math.min(buckets, mono.length));
  const out = new Float32Array(n);
  const size = mono.length / n;
  for (let i = 0; i < n; i++) {
    const from = Math.floor(i * size);
    const to = Math.min(mono.length, Math.floor((i + 1) * size));
    let peak = 0;
    for (let j = from; j < to; j += 3) {
      const v = mono[j] < 0 ? -mono[j] : mono[j];
      if (v > peak) peak = v;
    }
    out[i] = peak;
  }
  let top = 0;
  for (let i = 0; i < n; i++) if (out[i] > top) top = out[i];
  if (top > 0) for (let i = 0; i < n; i++) out[i] = out[i] / top;
  return out;
}

export class Waveform {
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.handlers = handlers || {};
    this.peaks = null;
    this.duration = 0;
    this.cues = [];
    this.active = -1;
    this.playhead = 0;
    this.view = { from: 0, to: 0 };   // milliseconds on screen
    this.drag = null;
    this.dirty = true;
    this.raf = 0;

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('pointerleave', (e) => { if (!this.drag) this.hover = 0; });

    if (typeof ResizeObserver === 'function') {
      this.ro = new ResizeObserver(() => { this.dirty = true; this.draw(); });
      this.ro.observe(canvas);
    }
    this.frame();
  }

  setData(peaks, durationMs) {
    this.peaks = peaks;
    this.duration = Math.max(1, durationMs || 0);
    if (!this.view.to) this.view = { from: 0, to: this.duration };
    this.dirty = true;
    this.draw();
  }

  setCues(cues, active) {
    this.cues = cues || [];
    this.active = typeof active === 'number' ? active : this.active;
    this.dirty = true;
    this.draw();
  }

  setActive(i) {
    this.active = i;
    this.dirty = true;
  }

  setPlayhead(ms, follow) {
    this.playhead = Math.max(0, ms || 0);
    if (follow && this.view.to - this.view.from < this.duration - 10) {
      const span = this.view.to - this.view.from;
      if (this.playhead < this.view.from || this.playhead > this.view.to - span * 0.08) {
        this.view = this.clampView(this.playhead - span * 0.35);
      }
    }
    this.dirty = true;
  }

  /* Whole film, or a window around the playhead. */
  zoom(factor) {
    const span = this.view.to - this.view.from;
    const next = Math.max(2000, Math.min(this.duration, span * factor));
    const centre = this.playhead || (this.view.from + span / 2);
    this.view = this.clampView(centre - next / 2, next);
    this.dirty = true;
    this.draw();
  }

  whole() {
    this.view = { from: 0, to: this.duration };
    this.dirty = true;
    this.draw();
  }

  clampView(from, spanWanted) {
    const span = Math.min(this.duration, Math.max(2000, spanWanted || (this.view.to - this.view.from)));
    const f = Math.max(0, Math.min(this.duration - span, from));
    return { from: f, to: f + span };
  }

  xOf(ms, w) {
    const span = this.view.to - this.view.from || 1;
    return ((ms - this.view.from) / span) * w;
  }

  msOf(x, w) {
    const span = this.view.to - this.view.from || 1;
    return this.view.from + (x / w) * span;
  }

  /* which cue handle is under the pointer, if any */
  hit(x, y, w, h) {
    const span = this.view.to - this.view.from || 1;
    const near = Math.max(6, (w / span) * 70);
    const lane = y <= LANE_H + 2;
    for (let i = this.cues.length - 1; i >= 0; i--) {
      const c = this.cues[i];
      const sx = this.xOf(c.start, w);
      const ex = this.xOf(c.end, w);
      if (Math.abs(x - sx) <= near && (lane || i === this.active)) return { i, which: 'in' };
      if (Math.abs(x - ex) <= near && (lane || i === this.active)) return { i, which: 'out' };
      if (lane && x > sx + near && x < ex - near) return { i, which: 'cue' };
    }
    return null;
  }

  onPointerDown(e) {
    if (!this.peaks) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    const hit = this.hit(x, y, w, h);
    this.canvas.setPointerCapture(e.pointerId);
    if (hit && hit.which !== 'cue') {
      this.drag = { i: hit.i, which: hit.which, id: e.pointerId };
      if (this.handlers.onPick) this.handlers.onPick(hit.i);
    } else if (hit && hit.which === 'cue') {
      if (this.handlers.onPick) this.handlers.onPick(hit.i);
      if (this.handlers.onSeek) this.handlers.onSeek(this.cues[hit.i].start);
    } else if (this.handlers.onSeek) {
      this.handlers.onSeek(this.msOf(x, w));
    }
  }

  onPointerMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (!this.drag) {
      const hit = this.hit(x, e.clientY - rect.top, rect.width, rect.height);
      this.canvas.style.cursor = hit ? (hit.which === 'cue' ? 'pointer' : 'ew-resize') : 'default';
      return;
    }
    const ms = Math.max(0, Math.min(this.duration, this.msOf(x, rect.width)));
    if (this.handlers.onDrag) this.handlers.onDrag(this.drag.i, this.drag.which, Math.round(ms));
    this.dirty = true;
  }

  onPointerUp(e) {
    if (!this.drag) return;
    const i = this.drag.i;
    this.drag = null;
    try { this.canvas.releasePointerCapture(e.pointerId); } catch (err) { /* fine */ }
    if (this.handlers.onDrop) this.handlers.onDrop(i);
  }

  frame() {
    if (this.dirty) { this.dirty = false; this.draw(); }
    this.raf = requestAnimationFrame(() => this.frame());
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.ro) this.ro.disconnect();
  }

  draw() {
    const c = this.canvas;
    const ctx = this.ctx;
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = COLOURS.back;
    ctx.fillRect(0, 0, w, h);

    if (!this.peaks || !this.duration) {
      ctx.fillStyle = 'rgba(237,235,242,0.4)';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Open the film and its sound track is drawn here.', w / 2, h / 2 + 4);
      return;
    }

    const span = this.view.to - this.view.from || 1;
    const waveTop = LANE_H + 6;
    const mid = waveTop + (h - waveTop) / 2;
    const half = Math.max(4, (h - waveTop) / 2 - 2);

    // the wave itself, sampled from the peaks for whatever is on screen
    const n = this.peaks.length;
    for (let x = 0; x < w; x++) {
      const at = this.view.from + (x / w) * span;
      const i0 = Math.floor((at / this.duration) * n);
      const i1 = Math.max(i0 + 1, Math.floor(((at + span / w) / this.duration) * n));
      let peak = 0;
      for (let i = i0; i < i1 && i < n; i++) if (this.peaks[i] > peak) peak = this.peaks[i];
      if (peak <= 0) continue;
      const height = Math.max(1, peak * half);
      ctx.fillStyle = peak > 0.55 ? COLOURS.waveTop : COLOURS.waveLow;
      ctx.fillRect(x, mid - height, 1, height * 2);
    }

    // the cue lane: one bar per line, so the timing reads at a glance
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(0, 0, w, LANE_H);
    for (let i = 0; i < this.cues.length; i++) {
      const cue = this.cues[i];
      if (cue.end < this.view.from || cue.start > this.view.to) continue;
      const x0 = Math.max(0, this.xOf(cue.start, w));
      const x1 = Math.min(w, this.xOf(cue.end, w));
      const barW = Math.max(2, x1 - x0);
      const on = i === this.active;
      ctx.fillStyle = on ? COLOURS.active : COLOURS.cue;
      roundRect(ctx, x0, 4, barW, LANE_H - 9, 2);
      ctx.fill();
      ctx.fillStyle = on ? COLOURS.activeEdge : COLOURS.cueEdge;
      ctx.fillRect(x0, 4, 1, LANE_H - 9);
      ctx.fillRect(Math.max(0, x0 + barW - 1), 4, 1, LANE_H - 9);
      if (on) {
        ctx.fillStyle = COLOURS.handle;
        ctx.fillRect(x0 - 1, 2, 3, LANE_H - 4);
        ctx.fillRect(x0 + barW - 2, 2, 3, LANE_H - 4);
        ctx.beginPath();
        ctx.moveTo(x0 + 3, 6);
        ctx.lineTo(x0 + 7, 9.5);
        ctx.lineTo(x0 + 3, 13);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x0 + barW - 3, 6);
        ctx.lineTo(x0 + barW - 7, 9.5);
        ctx.lineTo(x0 + barW - 3, 13);
        ctx.fill();
      }
    }

    // the playhead
    if (this.playhead >= this.view.from && this.playhead <= this.view.to) {
      const x = this.xOf(this.playhead, w);
      ctx.fillStyle = COLOURS.play;
      ctx.fillRect(x, 0, 1.5, h);
      ctx.beginPath();
      ctx.moveTo(x - 4, 0);
      ctx.lineTo(x + 4, 0);
      ctx.lineTo(x, 6);
      ctx.fill();
    }

    // the window, when zoomed
    if (span < this.duration - 10) {
      ctx.fillStyle = 'rgba(237,235,242,0.45)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(Math.round(this.view.from / 1000) + 's – ' + Math.round(this.view.to / 1000) + 's of '
        + Math.round(this.duration / 1000) + 's', 6, h - 5);
    }
  }
}
