/* The subtitling workspace.
   A video and an .srt open from her own device, the lines run down one side,
   the film plays on the other, and the Arabic is written in place. Nothing is
   uploaded; the project is kept in this browser under the subtitle file name. */

import { parseSubs, toSRT, toVTT, toTXT, msToTc, cpsOf, readyCues, baseName } from './lib/srt.js';
import * as store from './lib/store.js';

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
};

const rows = new Map(); // index -> { row, area, tc, flag, state }

/* ---------- the project ---------- */

function projectRecord() {
  return {
    key: state.key,
    name: state.name,
    videoName: state.videoName,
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
  state.active = -1;
  state.playhead = p.playhead || 0;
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

function newProject(fileName, cues) {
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
  state.active = -1;
  state.playhead = 0;
  showWorkspace();
  render();
  paint();
  $('file-name').value = state.name;
  save(true);
}

function showWorkspace() {
  $('empty').hidden = true;
  $('shell').hidden = false;
  measureBar();
  updateTime();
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
        '<div class="cue-src"><p>' + esc(c.src) + '</p></div>' +
        '<div class="cue-tgt"><textarea data-i="' + i + '" dir="rtl" lang="ar" spellcheck="false" placeholder="اكتبي الترجمة هنا"></textarea></div>' +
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
    });
    autosize(area);
    markRow(i);
  });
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

function setActive(i, opts) {
  if (state.active === i) return;
  const prev = state.active;
  state.active = i;
  if (prev >= 0) markRow(prev);
  if (i >= 0) markRow(i);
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
  if (ar) { o.classList.remove('is-en'); span.textContent = ar; }
  else { o.classList.add('is-en'); span.textContent = c.src || ''; }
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

function touch(i) {
  const r = rows.get(i);
  const c = state.cues[i];
  if (!r) return;
  r.in.textContent = msToTc(c.start);
  r.out.textContent = msToTc(c.end);
  r.timIn.textContent = msToTc(c.start);
  r.timOut.textContent = msToTc(c.end);
  markRow(i);
  paint();
  save();
}

function nudge(i, which, delta) {
  const c = state.cues[i];
  if (!c) return;
  if (which === 'in') c.start = Math.max(0, c.start + delta);
  else c.end = Math.max(c.start + 200, c.end + delta);
  touch(i);
}

function setPoint(i, which) {
  const v = $('video');
  if (!v || !state.url) { toast('Open the video first, then the playhead can set the point.'); return; }
  const ms = Math.round(v.currentTime * 1000);
  const c = state.cues[i];
  if (which === 'in') { c.start = Math.min(ms, c.end - 200); c.start = Math.max(0, c.start); }
  else { c.end = Math.max(ms, c.start + 200); }
  touch(i);
}

function shiftAll(sec) {
  const d = Math.round(sec * 1000);
  if (!d) return;
  state.cues.forEach((c) => {
    c.start = Math.max(0, c.start + d);
    c.end = Math.max(c.start + 200, c.end + d);
  });
  state.cues.forEach((c, i) => {
    const r = rows.get(i);
    if (r) { r.in.textContent = msToTc(c.start); r.out.textContent = msToTc(c.end); r.timIn.textContent = msToTc(c.start); r.timOut.textContent = msToTc(c.end); }
  });
  save();
  toast('Every line moved ' + (sec > 0 ? 'later' : 'earlier') + ' by ' + Math.abs(sec) + ' s.');
}

function resetTiming() {
  if (!state.orig) return;
  state.cues.forEach((c, i) => { c.start = state.orig[i].start; c.end = state.orig[i].end; });
  state.cues.forEach((c, i) => {
    const r = rows.get(i);
    if (r) { r.in.textContent = msToTc(c.start); r.out.textContent = msToTc(c.end); r.timIn.textContent = msToTc(c.start); r.timOut.textContent = msToTc(c.end); }
  });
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
  newProject(fileName, parsed.cues);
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
  if (!ready.length) { $('export-status').textContent = 'No line has Arabic yet.'; return; }
  const base = baseName(state.key || state.name);
  if (mode === 'ar') download(base + '.ar.srt', toSRT(ready, false), 'application/x-subrip');
  else if (mode === 'bi') download(base + '.bi.srt', toSRT(ready, true), 'application/x-subrip');
  else if (mode === 'vtt') download(base + '.ar.vtt', toVTT(ready), 'text/vtt');
  else download(base + '-sample.txt', toTXT(ready, { name: state.name, videoName: state.videoName }), 'text/plain');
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

  $('file-name').addEventListener('input', (e) => { state.name = e.target.value; save(); paint(); });

  $('btn-subs').addEventListener('click', () => openDlg('dlg-subs'));
  $('btn-video').addEventListener('click', () => $('video-pick').click());
  $('btn-timing').addEventListener('click', () => openDlg('dlg-timing'));
  $('btn-projects').addEventListener('click', () => { renderProjects(); openDlg('dlg-projects'); });
  $('btn-projects2').addEventListener('click', () => { renderProjects(); openDlg('dlg-projects'); });
  $('btn-export').addEventListener('click', () => {
    const ready = readyCues(state.cues);
    $('export-count').textContent = ready.length + ' of ' + state.cues.length + ' lines have Arabic. The export carries those ' + ready.length + ', numbered from 1, in the timings from the original file.';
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

  const data = store.loadAll();
  if (data.last && store.getProject(data.last)) {
    if (!openProject(data.last)) { $('shell').hidden = true; $('empty').hidden = false; }
  } else {
    $('shell').hidden = true;
    $('empty').hidden = false;
  }
  measureBar();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
