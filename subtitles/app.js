/* The subtitling workspace.
   A video and an .srt open from her own device, the lines run down one side,
   the film plays on the other, and the Arabic is written in place. Nothing is
   uploaded; the project is kept in this browser under the subtitle file name. */

import { parseSubs, toSRT, toVTT, toTXT, msToTc, cpsOf, readyCues, baseName } from './lib/srt.js';
import * as store from './lib/store.js';
import * as shared from '/assets/tm-store.js';
import { termRegex, termMap, highlight, escapeHtml } from '../cat/lib/glossary.js';
import { transcribeFile, cannotRun, modelFor, sizeInfo, SIZES, decodeAudio, audioIfReady } from './lib/whisper.js';
import { Waveform, peaksFromMono } from './lib/waveform.js';
import { snapCues } from './lib/timing.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const state = {
  key: '',
  name: '',
  videoName: '',
  cues: [],
  orig: null,
  active: -1,
  loop: false,
  overlay: true,
  url: '',
  playhead: 0,
  file: null,       // the video File, kept so the sound track can be read
  pair: shared.getPair(),
  auto: null,       // the running transcription, if any
  timingFrom: 'file',   // 'file' | 'auto' | 'edited'
  lock: false,          // the file's own timings, protected from a stray click
  size: 'base',         // which speech model
  wave: null,           // the waveform under the player
  sound: null,          // the decoded sound track, once it is ready
};

const rows = new Map(); // index -> { row, area, tc, flag, state }

const srcDir = () => shared.dirOf(state.pair.src);
const tgtDir = () => shared.dirOf(state.pair.tgt);
const srcName = () => shared.langName(state.pair.src);
const tgtName = () => shared.langName(state.pair.tgt);
let gRe = termRegex(shared.terms(state.pair.key));
let gMap = termMap(shared.terms(state.pair.key));

function refreshGloss() {
  const list = shared.terms(state.pair.key);
  gRe = termRegex(list);
  gMap = termMap(list);
}

/* Switching the pair keeps the words she has written and changes only which
   memory and which terms are offered. */
function choosePair(src, tgt, opts) {
  if (src === state.pair.src && tgt === state.pair.tgt) { syncPairBar(); return; }
  const written = state.cues.filter((c) => (c.tgt || '').trim()).length;
  if (written && (!opts || !opts.quiet)) {
    const ok = window.confirm('Switch this project to ' + shared.langName(src) + ' to ' + shared.langName(tgt)
      + '? The ' + written + ' line' + (written === 1 ? '' : 's') + ' already written stay as they are, and the memory and terms change to the new pair.');
    if (!ok) { syncPairBar(); return; }
  }
  shared.setPair(src, tgt);
  state.pair = shared.getPair();
  refreshGloss();
  syncPairBar();
  if (state.cues.length) { render(); paint(); paintOverlay(); }
  toast('Now working ' + srcName() + ' to ' + tgtName() + '.');
}

function syncPairBar() {
  const s = $('pair-src');
  const t = $('pair-tgt');
  if (!s || !t) return;
  s.innerHTML = shared.LANGS.map((l) => '<option value="' + l.code + '"' + (l.code === state.pair.src ? ' selected' : '') + '>' + l.name + '</option>').join('');
  t.innerHTML = shared.LANGS.map((l) => '<option value="' + l.code + '"' + (l.code === state.pair.tgt ? ' selected' : '') + '>' + l.name + '</option>').join('');
  const note = $('pair-note');
  if (note) {
    const n = shared.entries(state.pair.key).length;
    note.textContent = n + ' segment' + (n === 1 ? '' : 's') + ' in the shared memory for this pair. A sentence you confirm here or in the CAT workspace comes back in both.';
  }
}

/* ---------- the project ---------- */

function projectRecord() {
  return {
    key: state.key,
    name: state.name,
    videoName: state.videoName,
    pair: { src: state.pair.src, tgt: state.pair.tgt },
    timingFrom: state.timingFrom,
    lock: state.lock,
    cues: state.cues.map((c) => ({ start: c.start, end: c.end, src: c.src, tgt: c.tgt || '' })),
    at: Date.now(),
  };
}

function save(now) {
  if (!state.key) return;
  store.putProject(projectRecord());
  flashSaved();
}

let savedTimer = 0;
function flashSaved() {
  const s = $('saved');
  if (!s) return;
  s.textContent = 'Saving';
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => { s.textContent = 'Saved'; }, 700);
}

function openProject(key) {
  const p = store.getProject(key);
  if (!p || !p.cues || !p.cues.length) return false;
  state.key = key;
  state.name = p.name || baseName(key);
  state.videoName = p.videoName || '';
  state.cues = p.cues.map((c) => ({ start: +c.start || 0, end: +c.end || 0, src: c.src || '', tgt: c.tgt || '' }));
  state.orig = state.cues.map((c) => ({ start: c.start, end: c.end }));
  state.timingFrom = p.timingFrom || 'file';
  state.lock = !!p.lock;
  state.active = -1;
  state.playhead = p.playhead || 0;
  if (p.pair && p.pair.src && p.pair.tgt) {
    shared.setPair(p.pair.src, p.pair.tgt);
    state.pair = shared.getPair();
    refreshGloss();
  }
  syncPairBar();
  showWorkspace();
  render();
  paint();
  $('file-name').value = state.name;
  if (state.videoName) {
    $('vdrop').querySelector('b').textContent = 'Open ' + state.videoName + ' again.';
    $('vdrop').querySelector('p').textContent = 'A browser cannot keep a video file. Pick the same film again and your translation is where you left it.';
    $('vdrop-btn').textContent = 'Open the video';
  }
  return true;
}

function newProject(fileName, cues, opts) {
  let key = fileName || 'subtitles.srt';
  const existing = store.getProject(key);
  if (existing) {
    const same = existing.cues.length === cues.length && existing.cues[0] && existing.cues[0].src === cues[0].src;
    if (same) {
      state.cues = existing.cues.map((c, i) => ({ start: cues[i].start, end: cues[i].end, src: cues[i].src, tgt: c.tgt || '' }));
      state.key = key;
      state.name = existing.name || baseName(key);
      state.videoName = existing.videoName || '';
      state.orig = cues.map((c) => ({ start: c.start, end: c.end }));
      state.timingFrom = (opts && opts.timingFrom) || existing.timingFrom || 'file';
      state.lock = opts && opts.timingFrom ? false : !!existing.lock;
      state.active = -1;
      state.playhead = existing.playhead || 0;
      showWorkspace();
      render();
      paint();
      $('file-name').value = state.name;
      if (state.videoName) {
        $('vdrop').querySelector('b').textContent = 'Open ' + state.videoName + ' again.';
        $('vdrop').querySelector('p').textContent = 'A browser cannot keep a video file. Pick the same film again and your translation is where you left it.';
        $('vdrop-btn').textContent = 'Open the video';
      }
      toast('Opened ' + state.name + ' with the translation you had already made.');
      return;
    }
    let n = 2;
    while (store.getProject(baseName(key) + ' (' + n + ').srt')) n++;
    key = baseName(key) + ' (' + n + ').srt';
  }
  state.key = key;
  state.name = baseName(key);
  state.cues = cues.map((c) => ({ start: c.start, end: c.end, src: c.src, tgt: '' }));
  state.orig = cues.map((c) => ({ start: c.start, end: c.end }));
  state.timingFrom = (opts && opts.timingFrom) || 'file';
  state.lock = !!(opts && opts.lock);
  state.active = -1;
  state.playhead = 0;
  showWorkspace();
  render();
  paint();
  paintTiming();
  $('file-name').value = state.name;
  save(true);
}

function showWorkspace() {
  $('empty').hidden = true;
  $('shell').hidden = false;
  measureBar();
  updateTime();
}

/* ---------- where the times came from ---------- */

function timingLabel() {
  if (state.timingFrom === 'auto') return 'Times: from the sound track';
  if (state.timingFrom === 'edited') return 'Times: edited by hand';
  return 'Times: from the file';
}

function paintTiming() {
  const label = timingLabel();
  const a = $('timing-src');
  if (a) {
    a.textContent = label;
    a.dataset.kind = state.timingFrom;
    a.title = state.lock
      ? 'The timings are locked, so only the words can change.'
      : 'Where the times came from. Open Timing to lock them or snap them to the speech.';
  }
  const b = $('timing-src-2');
  if (b) { b.textContent = label; b.dataset.kind = state.timingFrom; }
  const lock = $('lock-timing');
  if (lock) lock.checked = !!state.lock;
  const wrap = $('wave-wrap');
  if (wrap) wrap.hidden = !(state.cues.length || state.sound);
}

/* The film's sound track, decoded once, shared by the wave and the model. */
async function ensureSound() {
  if (!state.file) return null;
  if (state.sound) return state.sound;
  const ready = audioIfReady(state.file);
  if (ready) { state.sound = ready; drawWave(); return ready; }
  try {
    const sound = await decodeAudio(state.file);
    state.sound = sound;
    drawWave();
    return sound;
  } catch (err) {
    const hint = $('wave-hint');
    if (hint) hint.textContent = 'The sound track of this file could not be read here, so there is no wave to draw. The lines and their timings still work.';
    return null;
  }
}

function drawWave() {
  if (!state.wave || !state.sound) return;
  const peaks = peaksFromMono(state.sound.mono, 2400);
  state.wave.setData(peaks, Math.round(state.sound.duration * 1000));
  state.wave.setCues(state.cues, state.active);
  const hint = $('wave-hint');
  if (hint) {
    hint.textContent = state.cues.length
      ? 'Click the wave to jump there. Select a line and drag either edge to move its in or out point.'
      : 'The film is open. Make the subtitles and the lines land on this wave, or open a file to see its timings on it.';
  }
  paintTiming();
}

function syncWave() {
  if (state.wave) state.wave.setCues(state.cues, state.active);
}

function initWave() {
  const canvas = $('wave');
  if (!canvas) return;
  state.wave = new Waveform(canvas, {
    onPick: (i) => { if (i >= 0) { setActive(i); syncWave(); } },
    onSeek: (ms) => { if (state.url) seekTo(Math.max(0, Math.round(ms))); },
    onDrag: (i, which, ms) => {
      if (state.lock) return;
      const c = state.cues[i];
      if (!c) return;
      if (which === 'in') c.start = Math.min(ms, c.end - 300);
      else c.end = Math.max(ms, c.start + 300);
      state.timingFrom = 'edited';
      touch(i, { quiet: true });
    },
    onDrop: () => { paintTiming(); save(); },
  });
}

/* ---------- the list ---------- */

function render() {
  const list = $('cues');
  rows.clear();
  const html = state.cues.map((c, i) => {
    return '<div class="cue" data-i="' + i + '" data-active="0" data-done="0">' +
      '<div class="cue-top">' +
        '<button class="cue-n" type="button" data-act="go" title="Go to this line">' + (i + 1) + '</button>' +
        '<button class="cue-play" type="button" data-act="play" aria-label="Play this line" title="Play this line"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.6 10 6 3 10.4z"/></svg></button>' +
        '<span class="cue-tc"><b data-tc="in">' + msToTc(c.start) + '</b> → <span data-tc="out">' + msToTc(c.end) + '</span></span>' +
        '<span class="cue-flag" data-flag hidden></span>' +
        '<span class="cue-state" data-state>Open</span>' +
      '</div>' +
      '<div class="cue-timing">' +
        '<span class="tim-group"><span class="tim-label">In</span>' +
          '<button class="nudge" type="button" data-act="in-100" aria-label="Move the in point 0.1 seconds earlier">−0.1</button>' +
          '<span class="tim-val" data-tc="in">' + msToTc(c.start) + '</span>' +
          '<button class="nudge" type="button" data-act="in+100" aria-label="Move the in point 0.1 seconds later">+0.1</button>' +
          '<button class="nudge" type="button" data-act="in-set" title="Set the in point to the playhead">set</button>' +
        '</span>' +
        '<span class="tim-group"><span class="tim-label">Out</span>' +
          '<button class="nudge" type="button" data-act="out-100" aria-label="Move the out point 0.1 seconds earlier">−0.1</button>' +
          '<span class="tim-val" data-tc="out">' + msToTc(c.end) + '</span>' +
          '<button class="nudge" type="button" data-act="out+100" aria-label="Move the out point 0.1 seconds later">+0.1</button>' +
          '<button class="nudge" type="button" data-act="out-set" title="Set the out point to the playhead">set</button>' +
        '</span>' +
      '</div>' +
      '<div class="cue-body">' +
        '<div class="cue-src" lang="' + esc(state.pair.src) + '" dir="' + srcDir() + '"><p>' + esc(c.src) + '</p><div class="cue-tm" data-tm="' + i + '"></div></div>' +
        '<div class="cue-tgt"><textarea data-i="' + i + '" dir="' + tgtDir() + '" lang="' + esc(state.pair.tgt) + '" spellcheck="false" placeholder="' + esc(tgtName()) + '"></textarea></div>' +
      '</div>' +
    '</div>';
  }).join('');
  list.innerHTML = html;

  list.querySelectorAll('.cue').forEach((row) => {
    const i = +row.dataset.i;
    const area = row.querySelector('textarea');
    area.value = state.cues[i].tgt || '';
    rows.set(i, {
      row,
      area,
      in: row.querySelector('.cue-tc [data-tc="in"]'),
      out: row.querySelector('.cue-tc [data-tc="out"]'),
      timIn: row.querySelector('.cue-timing [data-tc="in"]'),
      timOut: row.querySelector('.cue-timing [data-tc="out"]'),
      flag: row.querySelector('[data-flag]'),
      state: row.querySelector('[data-state]'),
      tm: row.querySelector('[data-tm]'),
    });
    autosize(area);
    markRow(i);
  });
  if (state.active >= 0) paintMemory(state.active);
  syncWave();
  paintTiming();
}

function autosize(area) {
  area.style.height = 'auto';
  area.style.height = Math.max(74, area.scrollHeight + 2) + 'px';
}

function markRow(i) {
  const r = rows.get(i);
  if (!r) return;
  const c = state.cues[i];
  const done = !!(c.tgt && c.tgt.trim());
  r.row.dataset.done = done ? '1' : '0';
  r.row.dataset.active = state.active === i ? '1' : '0';
  r.state.textContent = done ? 'Done' : 'Open';
  const cps = cpsOf(c.tgt, c.end - c.start);
  if (done && cps > 20) {
    r.flag.hidden = false;
    r.flag.textContent = cps.toFixed(0) + ' cps';
    r.flag.title = 'Fast to read: ' + cps.toFixed(1) + ' characters a second. Around 20 is the comfortable ceiling.';
    r.flag.classList.remove('cue-flag--calm');
  } else if (done && cps > 17) {
    r.flag.hidden = false;
    r.flag.textContent = cps.toFixed(0) + ' cps';
    r.flag.title = 'A little quick: ' + cps.toFixed(1) + ' characters a second.';
    r.flag.classList.add('cue-flag--calm');
  } else {
    r.flag.hidden = true;
  }
}

function paint() {
  const total = state.cues.length;
  const done = state.cues.filter((c) => c.tgt && c.tgt.trim()).length;
  $('count').innerHTML = '<b>' + done + '</b> / ' + total + ' translated';
  $('prog').style.width = total ? (done / total) * 100 + '%' : '0';
  document.title = (state.name ? state.name + ' — ' : '') + 'Subtitling — Menna Ismail Abdelmoneam Elfiky';
}

/* ---------- the shared memory, per line ---------- */

let tmMatches = [];
let tmTerms = [];
const remembered = new Map();   // index -> "src|tgt" last written to the memory

function shorten(text, n) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}

/* The lines above and below stay quiet; the one she is on shows what the
   memory already has, from this page or from the CAT workspace. */
function paintMemory(i) {
  const r = rows.get(i);
  if (!r || !r.tm) return;
  const c = state.cues[i];
  if (!c) { r.tm.innerHTML = ''; return; }
  tmMatches = [];
  tmTerms = [];
  const out = [];

  const found = shared.lookupIn(state.pair.key, c.src, { min: 0.66, max: 2 });
  for (const m of found) {
    const at = tmMatches.length;
    tmMatches.push(m.entry);
    out.push('<button class="tm-chip" type="button" data-tm-insert="' + at + '" title="' + esc(m.entry.src) + '">'
      + '<b>' + Math.round(m.score * 100) + '%</b><span>' + esc(shorten(m.entry.tgt, 64)) + '</span></button>');
  }

  const { hits } = highlight(c.src, gRe, gMap);
  for (const t of hits.slice(0, 3)) {
    const at = tmTerms.length;
    tmTerms.push(t);
    out.push('<button class="tm-chip tm-chip--term" type="button" data-tm-term="' + at + '" title="' + esc(t.note || t.from) + '">'
      + esc(t.from) + ' <i>&rarr;</i> <span dir="' + tgtDir() + '">' + esc(t.to) + '</span></button>');
  }

  r.tm.innerHTML = out.length
    ? '<span class="cue-tm-label">' + (found.length ? 'Memory' : 'Terms') + '</span>' + out.join('')
    : '';
}

function remember(i) {
  const c = state.cues[i];
  if (!c) return;
  const src = (c.src || '').trim();
  const tgt = (c.tgt || '').trim();
  if (!src || !tgt) return;
  const stamp = src + '|' + tgt;
  if (remembered.get(i) === stamp) return;
  remembered.set(i, stamp);
  shared.addSegment({ src, tgt, key: state.pair.key });
  syncPairBar();
}

function setCueText(i, text) {
  const r = rows.get(i);
  if (!r) return;
  r.area.value = text;
  state.cues[i].tgt = text;
  autosize(r.area);
  markRow(i);
  paint();
  paintOverlay();
  save();
  r.area.focus();
  const n = r.area.value.length;
  try { r.area.setSelectionRange(n, n); } catch (e) { /* not fatal */ }
}

function setActive(i, opts) {
  if (state.active === i) return;
  const prev = state.active;
  state.active = i;
  if (prev >= 0) { markRow(prev); const pr = rows.get(prev); if (pr && pr.tm) pr.tm.innerHTML = ''; }
  if (i >= 0) markRow(i);
  paintMemory(i);
  paintOverlay();
  if (i >= 0 && (!opts || opts.scroll !== false)) follow(i);
}

function follow(i) {
  const r = rows.get(i);
  if (!r) return;
  const typing = document.activeElement && document.activeElement.tagName === 'TEXTAREA';
  const box = r.row.getBoundingClientRect();
  const pad = 90;
  const offscreen = box.top < pad || box.bottom > window.innerHeight - 40;
  if (!offscreen) return;
  if (typing && document.activeElement === r.area) return;
  r.row.scrollIntoView({ block: 'center', behavior: typing ? 'auto' : 'smooth' });
}

/* ---------- the film ---------- */

function loadVideo(file) {
  if (!file) return;
  const isVideo = /^video\//.test(file.type) || /\.(mp4|m4v|webm|mov|mkv|ogv)$/i.test(file.name);
  if (!isVideo) { toast('That is not a video file.'); return; }
  if (state.url) URL.revokeObjectURL(state.url);
  state.url = URL.createObjectURL(file);
  state.file = file;
  state.videoName = file.name;
  const v = $('video');
  $('vdrop').hidden = true;
  $('overlay').classList.toggle('is-on', state.overlay);
  v.src = state.url;
  v.load();
  v.addEventListener('error', () => {
    $('vdrop').hidden = false;
    $('vdrop').querySelector('b').textContent = 'This browser cannot play that file.';
    $('vdrop').querySelector('p').textContent = 'An .mp4 with H.264 plays everywhere. An .mkv often will not play here even when VLC plays it. The subtitle work still works without the video.';
    $('vdrop-btn').textContent = 'Try another file';
    toast('This browser cannot play ' + file.name + '. The subtitle lines still work.');
  }, { once: true });
  v.addEventListener('loadedmetadata', () => {
    const want = state.playhead ? state.playhead : 0;
    if (want > 0 && want < v.duration * 1000) v.currentTime = want / 1000;
    onTime(v.currentTime * 1000);
    updateTime();
  }, { once: true });
  save();
  updateTime();
  ensureSound();
}

function updateTime() {
  const v = $('video');
  const t = v && isFinite(v.currentTime) ? v.currentTime * 1000 : 0;
  const d = v && isFinite(v.duration) ? v.duration * 1000 : 0;
  $('stage-time').textContent = shortTc(t) + ' / ' + shortTc(d);
  const playing = !!(v && !v.paused);
  $('tog-play').setAttribute('aria-pressed', playing ? 'true' : 'false');
  $('tog-play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  if (!$('seek').matches(':active')) $('seek').value = d ? Math.round((t / d) * 1000) : 0;
  $('cue-now').textContent = state.cues.length ? 'line ' + (state.active >= 0 ? state.active + 1 : '–') + ' / ' + state.cues.length : '';
}

function shortTc(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n) => String(n).padStart(2, '0');
  return p(Math.floor(s / 60)) + ':' + p(s % 60);
}

function indexAt(ms) {
  const c = state.cues;
  let lo = 0, hi = c.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (c[mid].start <= ms) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (found >= 0 && ms < c[found].end) return found;
  return -1;
}

let lastPlayheadSave = 0;
function onTime(ms) {
  const i = indexAt(ms);
  if (i !== state.active) setActive(i);
  if (state.loop && state.active >= 0) {
    const c = state.cues[state.active];
    if (ms >= c.end - 25) {
      $('video').currentTime = c.start / 1000 + 0.005;
    }
  }
  if (state.wave) state.wave.setPlayhead(ms, !(state.wave.drag));
  const now = Date.now();
  if (now - lastPlayheadSave > 2000) {
    lastPlayheadSave = now;
    state.playhead = ms;
    if (state.key) store.putProject(projectRecord());
  }
}

function paintOverlay() {
  const o = $('overlay');
  const span = o.querySelector('span');
  const i = state.active;
  if (!state.overlay || i < 0 || !state.url) { o.classList.remove('is-on'); return; }
  const c = state.cues[i];
  const ar = (c.tgt || '').trim();
  o.classList.add('is-on');
  if (ar) {
    o.classList.remove('is-en');
    o.classList.toggle('is-ltr', tgtDir() === 'ltr');
    span.textContent = ar;
    span.lang = state.pair.tgt;
    span.dir = tgtDir();
  } else {
    o.classList.add('is-en');
    o.classList.toggle('is-ltr', srcDir() === 'ltr');
    span.textContent = c.src || '';
    span.lang = state.pair.src;
    span.dir = srcDir();
  }
}

function tick() {
  const v = $('video');
  if (v && !v.paused && !v.ended) { onTime(v.currentTime * 1000); updateTime(); }
  requestAnimationFrame(tick);
}

function seekTo(ms) {
  const v = $('video');
  if (!v || !state.url) return;
  v.currentTime = Math.max(0, ms / 1000 + 0.004);
  onTime(ms);
  updateTime();
}

function goToCue(i, focus) {
  const c = state.cues[i];
  if (!c) return;
  if (state.url) seekTo(c.start); else setActive(i);
  setActive(i, { scroll: true });
  if (focus) {
    const r = rows.get(i);
    if (r) { r.area.focus(); const n = r.area.value.length; r.area.setSelectionRange(n, n); }
  }
}

/* ---------- timing edits ---------- */

function touch(i, opts) {
  const r = rows.get(i);
  const c = state.cues[i];
  if (!c) return;
  if (r) {
    r.in.textContent = msToTc(c.start);
    r.out.textContent = msToTc(c.end);
    r.timIn.textContent = msToTc(c.start);
    r.timOut.textContent = msToTc(c.end);
    markRow(i);
  }
  if (!opts || !opts.quiet) { paint(); paintTiming(); }
  if (state.wave) { state.wave.setCues(state.cues, state.active); state.wave.setPlayhead(state.wave.playhead); }
  save();
}

/* A file that came with its own timings should not lose them to a slip of the
   finger. Everything that moves a time asks here first. */
function timingLocked(what) {
  if (!state.lock) return false;
  toast('The timings are locked, so ' + what + ' did not move. Open Timing and untick Lock to change them.');
  return true;
}

function nudge(i, which, delta) {
  const c = state.cues[i];
  if (!c) return;
  if (timingLocked('that line')) return;
  if (which === 'in') c.start = Math.max(0, c.start + delta);
  else c.end = Math.max(c.start + 200, c.end + delta);
  state.timingFrom = 'edited';
  touch(i);
}

function setPoint(i, which) {
  if (timingLocked('that point')) return;
  const v = $('video');
  if (!v || !state.url) { toast('Open the video first, then the playhead can set the point.'); return; }
  const ms = Math.round(v.currentTime * 1000);
  const c = state.cues[i];
  if (which === 'in') { c.start = Math.min(ms, c.end - 200); c.start = Math.max(0, c.start); }
  else { c.end = Math.max(ms, c.start + 200); }
  state.timingFrom = 'edited';
  touch(i);
}

function shiftAll(sec) {
  const d = Math.round(sec * 1000);
  if (!d) return;
  if (timingLocked('the file')) return;
  state.cues.forEach((c) => {
    c.start = Math.max(0, c.start + d);
    c.end = Math.max(c.start + 200, c.end + d);
  });
  state.cues.forEach((c, i) => {
    const r = rows.get(i);
    if (r) { r.in.textContent = msToTc(c.start); r.out.textContent = msToTc(c.end); r.timIn.textContent = msToTc(c.start); r.timOut.textContent = msToTc(c.end); }
  });
  state.timingFrom = 'edited';
  paintTiming();
  syncWave();
  save();
  toast('Every line moved ' + (sec > 0 ? 'later' : 'earlier') + ' by ' + Math.abs(sec) + ' s.');
}

function resetTiming() {
  if (!state.orig) return;
  if (timingLocked('the file')) return;
  state.cues.forEach((c, i) => { c.start = state.orig[i].start; c.end = state.orig[i].end; });
  state.cues.forEach((c, i) => {
    const r = rows.get(i);
    if (r) { r.in.textContent = msToTc(c.start); r.out.textContent = msToTc(c.end); r.timIn.textContent = msToTc(c.start); r.timOut.textContent = msToTc(c.end); }
  });
  state.timingFrom = 'file';
  paintTiming();
  syncWave();
  save();
  toast('Back to the timings in the original file.');
}

/* ---------- typing ---------- */

function nextOpen(from) {
  for (let k = from + 1; k < state.cues.length; k++) if (!(state.cues[k].tgt || '').trim()) return k;
  for (let k = 0; k < from; k++) if (!(state.cues[k].tgt || '').trim()) return k;
  return -1;
}

function onListClick(e) {
  const actEl = e.target.closest('[data-act]');
  const row = e.target.closest('.cue');
  if (!row) return;
  const i = +row.dataset.i;
  const chip = e.target.closest('[data-tm-insert]');
  if (chip) {
    const m = tmMatches[+chip.dataset.tmInsert];
    if (m) setCueText(i, m.tgt);
    return;
  }
  const term = e.target.closest('[data-tm-term]');
  if (term) {
    const t = tmTerms[+term.dataset.tmTerm];
    if (t) {
      const cur = (state.cues[i].tgt || '').trim();
      setCueText(i, cur ? cur + ' ' + t.to : t.to);
    }
    return;
  }
  if (actEl) {
    const act = actEl.dataset.act;
    if (act === 'go') goToCue(i, true);
    else if (act === 'play') { goToCue(i, false); play(); }
    else if (act === 'in-100') nudge(i, 'in', -100);
    else if (act === 'in+100') nudge(i, 'in', 100);
    else if (act === 'out-100') nudge(i, 'out', -100);
    else if (act === 'out+100') nudge(i, 'out', 100);
    else if (act === 'in-set') setPoint(i, 'in');
    else if (act === 'out-set') setPoint(i, 'out');
    return;
  }
  if (e.target.closest('textarea')) return;
  goToCue(i, true);
}

function onListInput(e) {
  const area = e.target;
  if (area.tagName !== 'TEXTAREA') return;
  const i = +area.dataset.i;
  state.cues[i].tgt = area.value;
  autosize(area);
  markRow(i);
  paint();
  paintOverlay();
  save();
}

function onListKey(e) {
  const area = e.target;
  if (area.tagName !== 'TEXTAREA') return;
  const i = +area.dataset.i;
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    remember(i);
    save(true);
    const n = nextOpen(i);
    if (n < 0) { toast('Every line has Arabic. The file is ready to export.'); return; }
    goToCue(n, true);
  } else if (e.key === 'Tab') {
    e.preventDefault();
    const n = i + (e.shiftKey ? -1 : 1);
    if (n >= 0 && n < state.cues.length) goToCue(n, true);
  } else if (e.key === 'Escape') {
    area.blur();
  }
}

/* ---------- playback ---------- */

function play() {
  const v = $('video');
  if (!v || !state.url) { toast('Open the video first and the film plays here.'); return; }
  v.play().catch(() => toast('The browser would not start the video. Press play on the player.'));
  updateTime();
}

function togglePlay() {
  const v = $('video');
  if (!v || !state.url) { toast('Open the video first and the film plays here.'); return; }
  if (v.paused) play(); else { v.pause(); updateTime(); }
}

/* ---------- files in ---------- */

function readFile(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result || ''));
    fr.onerror = () => rej(fr.error);
    fr.readAsText(file, 'utf-8');
  });
}

async function openSubsFile(file) {
  if (!file) return;
  const text = await readFile(file);
  openSubsText(text, file.name);
}

function openSubsText(text, name) {
  const parsed = parseSubs(text);
  if (!parsed.cues.length) {
    toast('No timed lines found in that file. An .srt looks like: 1, then 00:00:01,000 --> 00:00:03,000, then the line.');
    return;
  }
  const fileName = name || 'pasted-subtitles.srt';
  newProject(fileName, parsed.cues, { timingFrom: 'file' });
  closeDialogs();
  const top = $('shell').getBoundingClientRect().top + window.scrollY - 64;
  if (top > 0) window.scrollTo({ top, behavior: 'smooth' });
  toast(parsed.cues.length + ' lines opened' + (parsed.vtt ? ' from a WebVTT file' : '') + '.');
}

function dropped(files) {
  let got = false;
  Array.from(files || []).forEach((f) => {
    if (/\.(srt|vtt|sub)$/i.test(f.name) || /^text\//.test(f.type)) { openSubsFile(f); got = true; }
    else if (/\.(mp4|m4v|webm|mov|mkv|ogv)$/i.test(f.name) || /^video\//.test(f.type)) { loadVideo(f); got = true; }
  });
  if (!got) toast('Drop a video, or an .srt / .vtt file.');
}

/* ---------- out ---------- */

function download(name, text, mime) {
  const blob = new Blob([text], { type: mime + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
}

function doExport() {
  const mode = (document.querySelector('input[name="exp"]:checked') || {}).value || 'ar';
  const ready = readyCues(state.cues);
  if (!ready.length) { $('export-status').textContent = 'No line has ' + tgtName() + ' yet.'; return; }
  // everything that goes into the file also goes into the shared memory
  state.cues.forEach((c, i) => remember(i));
  const base = baseName(state.key || state.name);
  const tag = state.pair.tgt;
  if (mode === 'ar') download(base + '.' + tag + '.srt', toSRT(ready, false), 'application/x-subrip');
  else if (mode === 'bi') download(base + '.bi.srt', toSRT(ready, true), 'application/x-subrip');
  else if (mode === 'vtt') download(base + '.' + tag + '.vtt', toVTT(ready), 'text/vtt');
  else download(base + '-sample.txt', toTXT(ready, { name: state.name, videoName: state.videoName, src: state.pair.src, tgt: state.pair.tgt }), 'text/plain');
  $('export-status').textContent = ready.length + ' lines written. The file is in your downloads.';
  toast('Exported ' + ready.length + ' lines.');
}

/* ---------- projects ---------- */

function renderProjects() {
  const list = $('projects-list');
  const items = store.listProjects();
  $('projects-empty').hidden = items.length > 0;
  list.innerHTML = items.map((p) => {
    const when = p.at ? new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
    const pct = p.count ? Math.round((p.done / p.count) * 100) : 0;
    return '<li data-key="' + esc(p.key) + '">' +
      '<div><p class="rl-title">' + esc(p.name) + '</p>' +
      '<p class="rl-sub">' + p.done + ' / ' + p.count + ' translated' + (when ? ' · ' + when : '') + (p.videoName ? ' · ' + esc(p.videoName) : '') + '</p>' +
      '<div class="bar-mini"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="rl-actions"><button class="sub-btn" type="button" data-open="' + esc(p.key) + '">Open</button>' +
      '<button class="sub-btn sub-btn--quiet" type="button" data-del="' + esc(p.key) + '">Delete</button></div></li>';
  }).join('');
}

function openDlg(id) {
  const d = $(id);
  if (!d) return;
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
}

function closeDialogs() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
}

/* ---------- subtitles made from the film ---------- */

const otherLang = (code) => (shared.LANGS.find((l) => l.code !== code) || shared.LANGS[0]).code;

function openAuto() {
  const why = cannotRun();
  const info = sizeInfo(state.size);
  const mEl = $('auto-model');
  if (mEl) {
    mEl.textContent = 'The sound track here is ' + (state.pair.src === 'en' ? 'English' : shared.langName(state.pair.src))
      + '. The model is ' + info.model.split('/').pop().replace(/_/g, ' ') + ', about ' + info.mb + ' MB.';
  }
  const bEl = $('auto-size-base');
  const tEl = $('auto-size-tiny');
  if (bEl) bEl.textContent = SIZES.base.note;
  if (tEl) tEl.textContent = SIZES.tiny.note;
  const radios = document.querySelectorAll('input[name="auto-size"]');
  radios.forEach((r) => { r.checked = r.value === state.size; });
  paintEstimate();
  const warn = $('auto-warn');
  if (warn) {
    warn.textContent = why || '';
    warn.hidden = !why;
  }
  const fileLine = $('auto-file');
  if (fileLine) {
    fileLine.textContent = state.file
      ? 'The film open here: ' + state.file.name + '. Its sound track is read on this device.'
      : 'No film open yet. Press Video first, or choose the file below.';
  }
  const go = $('auto-go');
  if (go) go.disabled = !!why || !state.file;
  const status = $('auto-status');
  if (status) status.textContent = '';
  const bar = $('auto-bar');
  if (bar) bar.style.width = '0%';
  openDlg('dlg-auto');
}

/* How long it will take, from what this browser actually managed last time. */
const RATE = { base: 0.7, tiny: 0.43 };   // seconds of work per second of film
let measured = null;

function paintEstimate() {
  const el = $('auto-estimate');
  if (!el) return;
  const v = $('video');
  const seconds = state.sound ? state.sound.duration : (v && isFinite(v.duration) ? v.duration : 0);
  const info = sizeInfo(state.size);
  const rate = measured && measured.size === state.size ? measured.rate : RATE[state.size] || 0.7;
  if (!seconds) {
    el.textContent = 'Open the film and this says how long it will take. As a rule it is about '
      + (rate < 0.6 ? 'half' : 'three quarters of') + ' the length of the film, plus the model download the first time.';
    return;
  }
  const mins = Math.max(1, Math.round((seconds * rate) / 60));
  const length = seconds < 90 ? Math.round(seconds) + ' seconds' : Math.round(seconds / 60) + ' minutes';
  const wait = seconds < 90 ? Math.max(5, Math.round(seconds * rate)) + ' seconds' : mins + ' minute' + (mins === 1 ? '' : 's');
  el.textContent = 'This film is ' + length + ' long, so expect about ' + wait
    + ' of listening on a laptop, plus the ' + info.mb + ' MB model the first time. A phone is slower, and a film over about two hours may run out of memory.';
}

async function runAuto() {
  if (state.auto) return;
  if (!state.file) { $('auto-status').textContent = 'Open the video first, then make the subtitles.'; return; }
  state.auto = { stop: false };
  const go = $('auto-go');
  const stopBtn = $('auto-stop');
  const closeBtn = $('auto-close');
  go.disabled = true;
  stopBtn.hidden = false;
  closeBtn.disabled = true;

  const set = (p) => {
    $('auto-bar').style.width = Math.max(2, Math.round((p.pct || 0) * 100)) + '%';
    $('auto-status').textContent = p.label || '';
  };
  set({ pct: 0.02, label: 'Getting the speech model ready. The first time, this is the long part.' });

  try {
    set({ pct: 0.03, label: 'Reading the sound track of the film.' });
    const sound = await ensureSound();
    if (!sound) throw new Error('the sound track of this film could not be read in this browser');
    const res = await transcribeFile({
      file: state.file,
      lang: state.pair.src,
      size: state.size,
      audio: sound,
      onProgress: set,
      shouldStop: () => !state.auto || state.auto.stop,
    });
    if (res.stopped) {
      set({ pct: 0, label: 'Stopped. Nothing was changed.' });
      return;
    }
    if (!res.cues.length) {
      set({ pct: 1, label: 'The model heard no speech it could write down. A film with music only, or a very quiet track, comes back empty. Nothing was changed.' });
      return;
    }
    if (res.seconds && res.audioSeconds) measured = { size: state.size, rate: res.seconds / res.audioSeconds };
    const name = baseName(state.videoName || 'film') + ' (from the video).srt';
    newProject(name, res.cues.map((c) => ({ start: c.start, end: c.end, src: c.src })), { timingFrom: 'auto' });
    drawWave();
    paintTiming();
    closeDialogs();
    const timing = res.usedWords
      ? 'Every line is cut where the words are, then moved onto the nearest silence.'
      : 'This browser could not time single words, so the lines are timed by phrase: a little coarser.';
    toast(res.cues.length + ' lines in ' + Math.round(res.seconds) + ' s. ' + timing
      + ' It is still a first pass: listen, and drag any edge on the wave.');
  } catch (err) {
    const why = err && err.message ? err.message : 'unknown error';
    set({ pct: 0, label: 'The subtitles could not be made: ' + why + ' The rest of the page still works: you can open an .srt, or translate by hand.' });
  } finally {
    state.auto = null;
    go.disabled = false;
    stopBtn.hidden = true;
    closeBtn.disabled = false;
  }
}

/* ---------- moving every line onto the speech ---------- */

async function snapAll() {
  const status = $('snap-status');
  if (!state.cues.length) { if (status) status.textContent = 'Open some lines first.'; return; }
  if (timingLocked('the file')) return;
  if (status) status.textContent = 'Reading the sound track.';
  const sound = await ensureSound();
  if (!sound) {
    if (status) status.textContent = 'The film has to be open for this: the silence it moves to is in its sound track.';
    return;
  }
  const before = state.cues.map((c) => ({ start: c.start, end: c.end }));
  const after = snapCues(state.cues, sound.energy, sound.hopMs);
  let moved = 0;
  let biggest = 0;
  for (let i = 0; i < state.cues.length && i < after.length; i++) {
    const d = Math.abs(after[i].start - before[i].start) + Math.abs(after[i].end - before[i].end);
    if (d > 20) moved++;
    biggest = Math.max(biggest, Math.abs(after[i].start - before[i].start), Math.abs(after[i].end - before[i].end));
  }
  state.cues = after.map((c, i) => ({ ...state.cues[i], start: c.start, end: c.end }));
  state.timingFrom = 'edited';
  render();
  paintTiming();
  save();
  if (status) {
    status.textContent = moved
      ? moved + ' line' + (moved === 1 ? '' : 's') + ' moved, by up to ' + (biggest / 1000).toFixed(2) + ' s.'
      : 'Every line already sits on a silence. Nothing moved.';
  }
}

/* ---------- wiring ---------- */

function measureBar() {
  const b = $('bar');
  if (b) document.documentElement.style.setProperty('--barh', b.offsetHeight + 'px');
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('is-on'), 3200);
}

function boot() {
  $('cues').addEventListener('click', onListClick);
  $('cues').addEventListener('input', onListInput);
  $('cues').addEventListener('keydown', onListKey);
  $('cues').addEventListener('focusin', (e) => {
    if (e.target.tagName === 'TEXTAREA') {
      const i = +e.target.dataset.i;
      if (i !== state.active) setActive(i, { scroll: false });
    }
  });
  $('cues').addEventListener('focusout', (e) => {
    if (e.target.tagName === 'TEXTAREA') remember(+e.target.dataset.i);
  });

  $('file-name').addEventListener('input', (e) => { state.name = e.target.value; save(); paint(); });

  $('pair-src').addEventListener('change', (e) => {
    const src = e.target.value;
    choosePair(src, src === state.pair.tgt ? otherLang(src) : state.pair.tgt);
  });
  $('pair-tgt').addEventListener('change', (e) => {
    const tgt = e.target.value;
    choosePair(tgt === state.pair.src ? otherLang(tgt) : state.pair.src, tgt);
  });

  initWave();
  $('btn-auto').addEventListener('click', openAuto);
  if ($('btn-auto2')) $('btn-auto2').addEventListener('click', openAuto);
  $('auto-go').addEventListener('click', runAuto);
  $('auto-stop').addEventListener('click', () => {
    if (state.auto) { state.auto.stop = true; $('auto-status').textContent = 'Stopping after this part…'; }
  });
  $('auto-pick').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) { loadVideo(f); openAuto(); }
    e.target.value = '';
  });
  $('auto-open-file').addEventListener('click', () => $('auto-pick').click());

  $('btn-subs').addEventListener('click', () => openDlg('dlg-subs'));
  $('btn-video').addEventListener('click', () => $('video-pick').click());
  $('btn-timing').addEventListener('click', () => openDlg('dlg-timing'));
  $('btn-projects').addEventListener('click', () => { renderProjects(); openDlg('dlg-projects'); });
  $('btn-projects2').addEventListener('click', () => { renderProjects(); openDlg('dlg-projects'); });
  $('btn-export').addEventListener('click', () => {
    const ready = readyCues(state.cues);
    const l1 = $('exp-ar-label');
    if (l1) l1.textContent = tgtName() + ' only, .srt';
    const l2 = $('exp-vtt-label');
    if (l2) l2.textContent = tgtName() + ' only, .vtt';
    const l3 = $('exp-bi-label');
    if (l3) l3.textContent = 'Bilingual, .srt';
    $('export-count').textContent = ready.length + ' of ' + state.cues.length + ' lines have ' + tgtName()
      + '. The export carries those ' + ready.length + ', numbered from 1, in their own timings.';
    $('export-status').textContent = '';
    openDlg('dlg-export');
  });
  $('btn-next').addEventListener('click', () => {
    const n = nextOpen(state.active >= 0 ? state.active : -1);
    if (n < 0) { toast('Every line has Arabic.'); return; }
    goToCue(n, true);
  });
  $('btn-paste').addEventListener('click', () => openDlg('dlg-subs'));
  $('export-go').addEventListener('click', doExport);

  $('tog-play').addEventListener('click', togglePlay);
  $('video').addEventListener('click', togglePlay);
  $('video').addEventListener('timeupdate', updateTime);
  $('video').addEventListener('play', updateTime);
  $('video').addEventListener('pause', () => { updateTime(); save(); });
  $('seek').addEventListener('input', (e) => {
    const v = $('video');
    if (!v || !isFinite(v.duration)) return;
    v.currentTime = (e.target.value / 1000) * v.duration;
    onTime(v.currentTime * 1000);
    updateTime();
  });
  $('vol').addEventListener('input', (e) => { $('video').volume = Math.max(0, Math.min(1, e.target.value / 100)); });
  $('tog-full').addEventListener('click', () => {
    const box = $('vwrap');
    const fail = () => toast('This browser will not go full screen here.');
    if (document.fullscreenElement) document.exitFullscreen().catch(fail);
    else if (box.requestFullscreen) box.requestFullscreen().catch(fail);
    else fail();
  });
  $('tog-loop').addEventListener('click', (e) => {
    state.loop = !state.loop;
    e.currentTarget.setAttribute('aria-pressed', state.loop ? 'true' : 'false');
    toast(state.loop ? 'This line repeats until you turn looping off.' : 'Looping off.');
  });
  $('tog-overlay').addEventListener('click', (e) => {
    state.overlay = !state.overlay;
    e.currentTarget.setAttribute('aria-pressed', state.overlay ? 'true' : 'false');
    paintOverlay();
  });

  $('video-pick').addEventListener('change', (e) => { loadVideo(e.target.files[0]); e.target.value = ''; });
  $('subs-pick').addEventListener('change', (e) => { openSubsFile(e.target.files[0]); e.target.value = ''; });
  $('video-in').addEventListener('change', (e) => { loadVideo(e.target.files[0]); e.target.value = ''; });
  $('subs-in').addEventListener('change', (e) => { openSubsFile(e.target.files[0]); e.target.value = ''; });
  $('subs-file').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) $('subs-status').textContent = f.name + ' ready. Press Open.';
  });
  $('subs-go').addEventListener('click', async () => {
    const f = $('subs-file').files[0];
    const pasted = $('subs-paste').value.trim();
    if (f) await openSubsFile(f);
    else if (pasted) openSubsText(pasted, 'pasted-subtitles.srt');
    else $('subs-status').textContent = 'Choose a file or paste the text first.';
  });
  $('vdrop-btn').addEventListener('click', (e) => { e.stopPropagation(); $('video-pick').click(); });
  $('vdrop').addEventListener('click', () => $('video-pick').click());

  $('wave-in').addEventListener('click', () => { if (state.wave) state.wave.zoom(0.5); });
  $('wave-out').addEventListener('click', () => { if (state.wave) state.wave.zoom(2); });
  $('wave-all').addEventListener('click', () => { if (state.wave) state.wave.whole(); });
  document.querySelectorAll('input[name="auto-size"]').forEach((r) => {
    r.addEventListener('change', () => { state.size = r.value; openAuto(); });
  });
  $('snap-go').addEventListener('click', snapAll);
  $('lock-timing').addEventListener('change', (e) => {
    state.lock = e.target.checked;
    paintTiming();
    save();
    toast(state.lock ? 'The timings are locked. Only the words can change now.' : 'The timings can be moved again.');
  });
  $('shift-later').addEventListener('click', () => shiftAll(Math.abs(parseFloat($('shift-val').value) || 0)));
  $('shift-earlier').addEventListener('click', () => shiftAll(-Math.abs(parseFloat($('shift-val').value) || 0)));
  $('shift-reset').addEventListener('click', resetTiming);

  $('projects-list').addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    const del = e.target.closest('[data-del]');
    if (open) {
      const key = open.dataset.open;
      closeDialogs();
      if (!openProject(key)) toast('That project could not be opened.');
    } else if (del) {
      const key = del.dataset.del;
      if (confirm('Delete "' + key + '" from this device? The translation goes with it.')) {
        store.deleteProject(key);
        if (state.key === key) { state.key = ''; state.cues = []; $('shell').hidden = true; $('empty').hidden = false; }
        renderProjects();
      }
    }
  });

  $('proj-backup').addEventListener('click', () => {
    download('subtitles-backup-' + stamp() + '.json', store.backup(), 'application/json');
  });
  $('proj-restore').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const n = store.restore(await readFile(f));
      renderProjects();
      toast('Restored ' + n + ' projects.');
    } catch (err) { toast('That file is not a backup of this page.'); }
    e.target.value = '';
  });
  $('proj-subs').addEventListener('click', () => { closeDialogs(); openDlg('dlg-subs'); });

  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeDialogs));
  document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  }));

  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable);
    if (typing) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'Escape') closeDialogs();
  });

  let dragDepth = 0;
  document.addEventListener('dragenter', (e) => { if (e.dataTransfer && e.dataTransfer.types.includes('Files')) { dragDepth++; document.body.classList.add('is-dragging'); } });
  document.addEventListener('dragover', (e) => { if (e.dataTransfer && e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  document.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) document.body.classList.remove('is-dragging'); });
  document.addEventListener('drop', (e) => {
    if (!e.dataTransfer) return;
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove('is-dragging');
    dropped(e.dataTransfer.files);
  });

  window.addEventListener('resize', measureBar);
  requestAnimationFrame(tick);

  shared.subscribe((what) => {
    if (what !== 'elsewhere' && what !== 'restore') return;
    refreshGloss();
    syncPairBar();
    if (state.active >= 0) paintMemory(state.active);
  });

  const data = store.loadAll();
  if (data.last && store.getProject(data.last)) {
    if (!openProject(data.last)) { $('shell').hidden = true; $('empty').hidden = false; }
  } else {
    $('shell').hidden = true;
    $('empty').hidden = false;
  }
  syncPairBar();
  measureBar();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
