/* CAT tools: the document, the segments, the memory, the terms, the export.
   Everything lives in this browser; nothing leaves it. */

import { paragraphsFromText, segmentsFromParagraphs, segmentsFromText, readDocx } from './lib/import.js';
import { exactMatch, normKey } from './lib/tm.js';
import { termRegex, termMap, highlight, escapeHtml } from './lib/glossary.js';
import { buildDocx, buildTxt } from './lib/docx.js';
import * as shared from '/assets/tm-store.js';

const K_DOCS = 'mi-cat-docs-v1';
const CHUNK = 60;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------------- storage ---------------- */

let storageOK = true;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) { return fallback; }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    storageOK = true;
    return true;
  } catch (e) {
    storageOK = false;
    flash('This browser would not store any more. Export the document, then delete a memory or a document you no longer need.');
    return false;
  }
}

/* ---------------- state ---------------- */

let db = readJSON(K_DOCS, null);
if (!db || !Array.isArray(db.list)) db = { activeId: null, list: [] };

/* The language pair, the memory and the term list all come from the shared
   store, so the subtitling workspace sees exactly what is written here. */
let pair = shared.getPair();
let tm = shared.entries(pair.key);
let gloss = shared.terms(pair.key);
let tmIndex = shared.indexOf(pair.key);
let gRe = termRegex(gloss);
let gMap = termMap(gloss);
let rendered = 0;
let saveTimer = null;
let matchTimer = null;
const matchStore = new Map();
let activeRow = -1;

const srcDir = () => shared.dirOf(pair.src);
const tgtDir = () => shared.dirOf(pair.tgt);
const srcName = () => shared.langName(pair.src);
const tgtName = () => shared.langName(pair.tgt);

/* Reload everything that depends on the pair. */
function refreshPair() {
  pair = shared.getPair();
  tm = shared.entries(pair.key);
  gloss = shared.terms(pair.key);
  tmIndex = shared.indexOf(pair.key);
  gRe = termRegex(gloss);
  gMap = termMap(gloss);
  syncPairBar();
}

/* Switching the pair with a document open keeps the words she has written and
   only changes which memory and which terms are in play. */
function choosePair(src, tgt, opts) {
  if (src === pair.src && tgt === pair.tgt) return;
  if (!opts || !opts.quiet) {
    const d = doc();
    const written = d ? d.segments.filter((s) => s.tgt && s.tgt.trim()).length : 0;
    if (written) {
      const ok = window.confirm('Switch this document to ' + shared.langName(src) + ' to ' + shared.langName(tgt)
        + '? The ' + written + ' segment' + (written === 1 ? '' : 's') + ' already written stay as they are, and the memory and terms change to the new pair.');
      if (!ok) { syncPairBar(); return; }
    }
  }
  shared.setPair(src, tgt);
  refreshPair();
  if (d_pairOfDoc()) d_pairOfDoc().pair = { src: pair.src, tgt: pair.tgt };
  saveNow();
  renderAll();
  flash('Now working ' + srcName() + ' to ' + tgtName() + '.');
}

function d_pairOfDoc() {
  const d = doc();
  return d || null;
}

const doc = () => db.list.find((d) => d.id === db.activeId) || null;
const segs = () => { const d = doc(); return d ? d.segments : []; };

function newDoc(name, segments) {
  const now = new Date().toISOString();
  return {
    id: uid(), name: name || 'Untitled document', createdAt: now, updatedAt: now,
    idx: 0, pair: { src: pair.src, tgt: pair.tgt },
    segments: segments.map((s) => ({ id: uid(), src: s.src, tgt: '', heading: !!s.heading, done: false }))
  };
}

function saveNow() {
  const d = doc();
  if (d) d.updatedAt = new Date().toISOString();
  const ok = writeJSON(K_DOCS, db);
  setSaved(ok ? 'Saved' : 'Not saved');
}

function save() {
  setSaved('Saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 350);
}

function setSaved(text) {
  const el = $('#saved');
  if (el) el.textContent = text;
}

/* ---------------- small helpers ---------------- */

function flash(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(flash.t);
  flash.t = setTimeout(() => t.classList.remove('is-on'), 3200);
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (e) { return ''; }
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const safeName = (s) => String(s || 'translation').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 70) || 'translation';

/* ---------------- progress ---------------- */

function progress() {
  const list = segs();
  const done = list.filter((s) => s.done).length;
  const total = list.length;
  $('#count').innerHTML = `<b>${done}</b> / ${total} confirmed`;
  $('#prog').style.width = total ? `${Math.round((done / total) * 100)}%` : '0%';
  return { done, total };
}

/* ---------------- rows ---------------- */

function termChips(hits, i) {
  const chips = (hits || []).map((t) =>
    `<button class="term" type="button" data-from="${escapeHtml(t.from)}" title="${escapeHtml(t.note || t.from)}">${escapeHtml(t.from)}<span class="sep">→</span><span class="tgt" lang="${escapeHtml(pair.tgt)}" dir="${tgtDir()}">${escapeHtml(t.to)}</span></button>`
  ).join('');
  const edit = i == null ? '' : `<button class="mini src-btn" type="button" data-edit="${i}" aria-label="Edit the source of segment ${i + 1}" title="Edit the source">Edit source</button>`;
  return `<div class="seg-terms">${chips}${edit}</div>`;
}

function rowHtml(seg, i) {
  const { html, hits } = highlight(seg.src, gRe, gMap);
  const ex = exactMatch(tmIndex, seg.src);
  return `<article class="seg" data-i="${i}" data-done="${seg.done ? 1 : 0}"${seg.heading ? ' data-heading="1"' : ''}>
  <div class="seg-n">${String(i + 1).padStart(2, '0')}</div>
  <div class="seg-src" lang="${escapeHtml(pair.src)}" dir="${srcDir()}">
    <p>${html}</p>
    ${termChips(hits, i)}
  </div>
  <div class="seg-tgt">
    <textarea dir="${tgtDir()}" lang="${escapeHtml(pair.tgt)}" rows="2" spellcheck="false" aria-label="${escapeHtml(tgtName())} for segment ${i + 1}" placeholder="${escapeHtml(tgtName())}">${escapeHtml(seg.tgt)}</textarea>
    <div class="seg-meta">
      <span class="seg-state">${seg.done ? 'Confirmed' : (seg.tgt.trim() ? 'Draft' : 'Open')}</span>
      ${ex ? `<button class="tm-score tm-score--fuzzy" type="button" data-matches="${i}">TM 100%</button>` : ''}
      <span class="seg-spacer"></span>
      <button class="mini" type="button" data-act="next">Next</button>
      <button class="mini mini--ok" type="button" data-act="ok">Confirm</button>
    </div>
    <div class="seg-tm" data-tm="${i}"></div>
  </div>
</article>`;
}

function grow(ta) {
  if (!ta) return;
  ta.style.height = 'auto';
  const h = Math.max(86, ta.scrollHeight + 2);
  ta.style.height = `${Math.min(h, 440)}px`;
}

function growAll() {
  $$('.seg-tgt textarea').forEach(grow);
}

function appendChunk() {
  const list = segs();
  const box = $('#segs');
  const to = Math.min(list.length, rendered + CHUNK);
  let html = '';
  for (let i = rendered; i < to; i++) html += rowHtml(list[i], i);
  box.insertAdjacentHTML('beforeend', html);
  rendered = to;
  for (const ta of $$('.seg-tgt textarea', box).slice(-CHUNK)) grow(ta);
}

function renderAll() {
  const d = doc();
  $('#cat-shell').hidden = !d;
  $('#empty').hidden = !!d;
  if (!d) return;
  $('#doc-name').value = d.name;
  $('#segs').innerHTML = '';
  rendered = 0;
  appendChunk();
  progress();
  setSaved('Saved');
  growAll();
  if (d.idx > 0) {
    ensureRendered(d.idx);
    scrollToRow(d.idx, false);
  }
}

function ensureRendered(i) {
  const list = segs();
  while (rendered <= i && rendered < list.length) appendChunk();
}

function row(i) { return $(`.seg[data-i="${i}"]`); }

function scrollToRow(i, focus) {
  const el = row(i);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 150;
  window.scrollTo({ top: y, behavior: 'smooth' });
  const ta = el.querySelector('textarea');
  if (focus && ta) {
    ta.focus({ preventScroll: true });
    const end = ta.value.length;
    try { ta.setSelectionRange(end, end); } catch (e) { /* not fatal */ }
  }
}

function setActive(i, focus) {
  const prev = $('.seg.is-active');
  if (prev) prev.classList.remove('is-active');
  ensureRendered(i);
  const el = row(i);
  if (!el) return;
  el.classList.add('is-active');
  activeRow = i;
  const d = doc();
  if (d && d.idx !== i) { d.idx = i; save(); }
  if (focus) scrollToRow(i, true);
}

function nextUnfinished(from, dir = 1) {
  const list = segs();
  const n = list.length;
  for (let k = 1; k <= n; k++) {
    const i = ((from + dir * k) % n + n) % n;
    if (!list[i].done) return i;
  }
  return -1;
}

function repaintRow(i) {
  const el = row(i);
  const seg = segs()[i];
  if (!el || !seg) return;
  const wasActive = el.classList.contains('is-active');
  el.outerHTML = rowHtml(seg, i);
  const now = row(i);
  if (now) {
    grow(now.querySelector('textarea'));
    if (wasActive) now.classList.add('is-active');
  }
  renderMatches(i);
}

function editSource(i) {
  const cell = $(`.seg[data-i="${i}"] .seg-src`);
  const seg = segs()[i];
  if (!cell || !seg) return;
  cell.innerHTML = `<textarea class="src-edit" dir="${srcDir()}" lang="${escapeHtml(pair.src)}" spellcheck="false" aria-label="Source text of segment ${i + 1}">${escapeHtml(seg.src)}</textarea>
    <div class="seg-meta"><span class="seg-state">Editing the source</span><span class="seg-spacer"></span>
      <button class="mini" type="button" data-cancel="${i}">Cancel</button>
      <button class="mini mini--ok" type="button" data-save="${i}">Save</button></div>`;
  const ta = cell.querySelector('textarea');
  grow(ta);
  ta.focus();
  const end = ta.value.length;
  try { ta.setSelectionRange(end, end); } catch (e) { /* not fatal */ }
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveSource(i); }
    if (e.key === 'Escape') { e.preventDefault(); repaintRow(i); }
  });
}

function saveSource(i) {
  const cell = $(`.seg[data-i="${i}"] .seg-src`);
  const seg = segs()[i];
  if (!cell || !seg) return;
  const ta = cell.querySelector('textarea');
  const text = ta.value.replace(/[ \t]+/g, ' ').replace(/\s+$/, '').trim();
  if (!text) { flash('A segment cannot be empty. Delete it with the document instead.'); ta.focus(); return; }
  if (text !== seg.src) {
    seg.src = text;
    save();
  }
  repaintRow(i);
}

function paintRow(i) {
  const list = segs();
  const seg = list[i];
  const el = row(i);
  if (!el || !seg) return;
  el.dataset.done = seg.done ? '1' : '0';
  el.querySelector('.seg-state').textContent = seg.done ? 'Confirmed' : (seg.tgt.trim() ? 'Draft' : 'Open');
}

/* ---------------- memory suggestions in a row ---------------- */

function renderMatches(i) {
  const list = segs();
  const seg = list[i];
  const box = $(`.seg-tm[data-tm="${i}"]`);
  if (!box || !seg) return;
  const q = seg.tgt.trim();
  const src = seg.src.trim();
  if (!src) { box.innerHTML = ''; matchStore.delete(i); return; }
  let matches = lookupIn(src, { min: 0.7, max: q ? 2 : 3 });
  if (q) {
    // once she has started writing, the ones she has not used are less useful
    matches = matches.filter((m) => normKey(m.entry.tgt) !== normKey(q));
  }
  if (!matches.length) { box.innerHTML = ''; matchStore.delete(i); return; }
  box.innerHTML = matches.map((m) => {
    const pct = Math.round(m.score * 100);
    return `<div class="tm-card">
      <div class="tm-head">
        <span class="tm-score${m.kind === 'fuzzy' ? ' tm-score--fuzzy' : ''}">${pct}%</span>
        <span class="tm-label">${m.kind === 'exact' ? 'exact match' : 'memory'}</span>
        <button class="mini mini--ok" type="button" data-insert="${i}" data-tm-id="${escapeHtml(m.entry.id || '')}">Insert</button>
      </div>
      <p class="tm-src" lang="${escapeHtml(pair.src)}" dir="${srcDir()}">${escapeHtml(m.entry.src)}</p>
      <p class="tm-tgt" lang="${escapeHtml(pair.tgt)}" dir="${tgtDir()}">${escapeHtml(m.entry.tgt)}</p>
    </div>`;
  }).join('');
  matchStore.set(i, matches.map((m) => ({ id: m.entry.id, tgt: m.entry.tgt })));
}

function scheduleMatches(i) {
  clearTimeout(matchTimer);
  matchTimer = setTimeout(() => renderMatches(i), 220);
}

function lookupIn(src, opts) {
  return shared.lookupIn(pair.key, src, opts);
}

/* ---------------- memory: adding and deleting ---------------- */

function tmAdd(seg, docId) {
  const entry = shared.addSegment({ src: seg.src, tgt: seg.tgt, key: pair.key, doc: docId });
  if (!entry) return;
  tm = shared.entries(pair.key);
  tmIndex = shared.indexOf(pair.key);
}

function tmDelete(id) {
  if (!shared.removeEntry(pair.key, id)) return;
  tm = shared.entries(pair.key);
  tmIndex = shared.indexOf(pair.key);
}

/* ---------------- confirming ---------------- */

function confirmRow(i, move = true) {
  const list = segs();
  const seg = list[i];
  if (!seg) return;
  if (!seg.tgt.trim()) {
    flash('Write the Arabic first, then confirm.');
    const el = row(i);
    if (el) el.querySelector('textarea').focus();
    return;
  }
  seg.done = true;
  tmAdd(seg, db.activeId);
  paintRow(i);
  progress();
  save();
  if (move) goNext(i);
}

function goNext(i) {
  const list = segs();
  if (i + 1 >= list.length) {
    flash('That is the last segment.');
    setActive(i, false);
    return;
  }
  let target = i + 1;
  if (list[target].done) {
    const alt = nextUnfinished(i, 1);
    if (alt !== -1) target = alt;
  }
  ensureRendered(target);
  setActive(target, true);
}

function insertInto(i, text) {
  const el = row(i);
  if (!el) return;
  const ta = el.querySelector('textarea');
  const list = segs();
  const seg = list[i];
  ta.value = text;
  seg.tgt = text;
  grow(ta);
  seg.done = false;
  paintRow(i);
  progress();
  save();
  ta.focus();
  renderMatches(i);
}

/* ---------------- events: the segment list ---------------- */

const segsBox = $('#segs');

segsBox.addEventListener('focusin', (e) => {
  const art = e.target.closest('.seg');
  if (!art) return;
  const i = Number(art.dataset.i);
  setActive(i, false);
  if (e.target.tagName === 'TEXTAREA') renderMatches(i);
});

segsBox.addEventListener('input', (e) => {
  const art = e.target.closest('.seg');
  if (!art || e.target.tagName !== 'TEXTAREA') return;
  const i = Number(art.dataset.i);
  const list = segs();
  const seg = list[i];
  seg.tgt = e.target.value;
  grow(e.target);
  if (!seg.tgt.trim() && seg.done) seg.done = false;
  paintRow(i);
  progress();
  save();
  scheduleMatches(i);
});

segsBox.addEventListener('keydown', (e) => {
  const art = e.target.closest('.seg');
  if (!art || e.target.tagName !== 'TEXTAREA') return;
  const i = Number(art.dataset.i);
  const list = segs();

  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    confirmRow(i, false);
    return;
  }
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!list[i].tgt.trim()) { goNext(i); return; }
    confirmRow(i, true);
    return;
  }
  if (e.key === 'Tab') {
    e.preventDefault();
    const dir = e.shiftKey ? -1 : 1;
    const next = nextUnfinished(i, dir);
    const to = next === -1 ? Math.max(0, Math.min(list.length - 1, i + dir)) : next;
    ensureRendered(to);
    setActive(to, true);
  }
});

segsBox.addEventListener('click', (e) => {
  const showMatches = e.target.closest('[data-matches]');
  if (showMatches) {
    const i = Number(showMatches.dataset.matches);
    renderMatches(i);
    setActive(i, false);
    return;
  }
  const insert = e.target.closest('[data-insert]');
  if (insert) {
    const i = Number(insert.dataset.insert);
    const matches = matchStore.get(i) || [];
    const hit = matches.find((m) => String(m.id) === insert.dataset.tmId) || matches[0];
    if (hit) insertInto(i, hit.tgt);
    return;
  }
  const term = e.target.closest('.term, mark.hit');
  if (term) {
    const art = term.closest('.seg');
    const i = Number(art.dataset.i);
    const from = term.dataset.from || term.dataset.term || '';
    const t = gloss.find((g) => String(g.from).toLowerCase() === from.toLowerCase());
    if (t && t.to) {
      const el = row(i);
      const ta = el.querySelector('textarea');
      const cur = ta.value;
      const sep = cur && !/\s$/.test(cur) ? ' ' : '';
      ta.value = cur + sep + t.to;
      segs()[i].tgt = ta.value;
      paintRow(i);
      progress();
      save();
      ta.focus();
      renderMatches(i);
    }
    return;
  }
  const edit = e.target.closest('[data-edit]');
  if (edit) { editSource(Number(edit.dataset.edit)); return; }
  const save = e.target.closest('[data-save]');
  if (save) { saveSource(Number(save.dataset.save)); return; }
  const cancel = e.target.closest('[data-cancel]');
  if (cancel) { repaintRow(Number(cancel.dataset.cancel)); return; }
  const act = e.target.closest('[data-act]');
  if (act) {
    const i = Number(act.closest('.seg').dataset.i);
    if (act.dataset.act === 'ok') confirmRow(i, true);
    if (act.dataset.act === 'next') goNext(i);
  }
});

window.addEventListener('resize', () => {
  clearTimeout(grow.t);
  grow.t = setTimeout(growAll, 180);
});

/* keep the list growing as she scrolls */
if ('IntersectionObserver' in window) {
  const sentinel = document.createElement('div');
  sentinel.id = 'seg-sentinel';
  $('#segs').after(sentinel);
  new IntersectionObserver((rows) => {
    if (rows.some((r) => r.isIntersecting) && rendered < segs().length) appendChunk();
  }, { rootMargin: '600px' }).observe(sentinel);
}

/* ---------------- the bar ---------------- */

$('#doc-name').addEventListener('input', (e) => {
  const d = doc();
  if (!d) return;
  d.name = e.target.value;
  save();
});

$('#next-open').addEventListener('click', () => {
  const list = segs();
  if (!list.length) return;
  const from = activeRow >= 0 ? activeRow : -1;
  const next = nextUnfinished(from, 1);
  if (next === -1) { flash('Every segment is confirmed.'); return; }
  setActive(next, true);
});

/* ---------------- dialogs ---------------- */

const openDlg = (sel) => { const d = $(sel); if (d && !d.open) d.showModal(); };
const closeDlg = (d) => { if (d && d.open) d.close(); };
$$('dialog.cat-dlg [data-close]').forEach((b) => b.addEventListener('click', () => closeDlg(b.closest('dialog'))));
$$('dialog.cat-dlg').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) closeDlg(d); }));

/* import */
let pendingFile = null;

$('#file-in').addEventListener('change', (e) => {
  const f = e.target.files[0] || null;
  pendingFile = f;
  const status = $('#import-status');
  if (!f) { status.textContent = ''; return; }
  if (!$('#import-name').value.trim()) $('#import-name').value = f.name.replace(/\.[a-z0-9]+$/i, '');
  status.textContent = `${f.name} is ready (${Math.max(1, Math.round(f.size / 1024))} KB).`;
});

function importStatus(msg) { $('#import-status').textContent = msg; }

async function doImport() {
  const split = $('#split-sent').checked;
  const paste = $('#paste-in').value.trim();
  const name = $('#import-name').value.trim();
  let segments = [];
  try {
    if (pendingFile) {
      const buf = await pendingFile.arrayBuffer();
      if (/\.docx$/i.test(pendingFile.name)) {
        segments = segmentsFromParagraphs(await readDocx(buf), { sentences: split });
      } else {
        segments = segmentsFromText(new TextDecoder().decode(buf), { sentences: split });
      }
    } else if (paste) {
      segments = segmentsFromText(paste, { sentences: split });
    }
  } catch (err) {
    importStatus('That file could not be opened. A .docx or a plain .txt works; if it still fails, paste the text instead.');
    return;
  }
  if (!segments.length) {
    importStatus('There is no text to translate in that yet.');
    return;
  }
  const d = newDoc(name || (pendingFile ? pendingFile.name.replace(/\.[a-z0-9]+$/i, '') : 'Untitled document'), segments);
  db.list.unshift(d);
  db.activeId = d.id;
  saveNow();
  renderAll();
  closeDlg($('#dlg-import'));
  pendingFile = null;
  $('#file-in').value = '';
  $('#paste-in').value = '';
  $('#import-name').value = '';
  importStatus('');
  flash(`Added ${segments.length} segment${segments.length === 1 ? '' : 's'}.`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('#do-import').addEventListener('click', doImport);
$('#open-import').addEventListener('click', () => openDlg('#dlg-import'));
$('#empty-import').addEventListener('click', () => openDlg('#dlg-import'));
$('#docs-import').addEventListener('click', () => { closeDlg($('#dlg-docs')); openDlg('#dlg-import'); });

/* documents */
function renderDocs() {
  const ul = $('#docs-list');
  $('#docs-empty').hidden = db.list.length > 0;
  ul.innerHTML = db.list.map((d) => {
    const total = d.segments.length;
    const done = d.segments.filter((s) => s.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return `<li><div class="rl-main">
      <p class="rl-title">${escapeHtml(d.name || 'Untitled document')}</p>
      <p class="rl-sub">${done} / ${total} confirmed &middot; ${pct}% &middot; ${fmtDate(d.updatedAt)}</p>
      <div class="bar-mini"><i style="width:${pct}%"></i></div>
    </div><div class="rl-actions">
      <button class="mini mini--ok" type="button" data-open="${d.id}">Open</button>
      <button class="mini" type="button" data-del="${d.id}">Delete</button>
    </div></li>`;
  }).join('');
}

$('#open-docs').addEventListener('click', () => { renderDocs(); openDlg('#dlg-docs'); });
$('#empty-docs').addEventListener('click', () => { renderDocs(); openDlg('#dlg-docs'); });

$('#docs-list').addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) {
    openDoc(open.dataset.open);
    return;
  }
  const del = e.target.closest('[data-del]');
  if (del) {
    const d = db.list.find((x) => x.id === del.dataset.del);
    if (!d) return;
    if (!window.confirm(`Delete "${d.name || 'this document'}" and its ${d.segments.length} segments from this device?`)) return;
    db.list = db.list.filter((x) => x.id !== d.id);
    if (db.activeId === d.id) db.activeId = db.list.length ? db.list[0].id : null;
    saveNow();
    renderAll();
    renderDocs();
  }
});

function openDoc(id) {
  const d = db.list.find((x) => x.id === id);
  if (!d) return;
  db.activeId = d.id;
  if (d.pair && (d.pair.src !== pair.src || d.pair.tgt !== pair.tgt)) {
    shared.setPair(d.pair.src, d.pair.tgt);
    refreshPair();
  }
  saveNow();
  renderAll();
  closeDlg($('#dlg-docs'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('#docs-backup').addEventListener('click', () => {
  const payload = {
    app: 'menna-cat', v: 2, at: new Date().toISOString(),
    docs: db, shared: JSON.parse(shared.dump()),
  };
  download(new Blob([JSON.stringify(payload)], { type: 'application/json' }), `cat-backup-${new Date().toISOString().slice(0, 10)}.json`);
  flash('Backup downloaded. It carries the documents, the memory and the terms.');
});

$('#docs-restore').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || data.app !== 'menna-cat') throw new Error('wrong file');
    let docsAdded = 0;
    for (const d of (data.docs && data.docs.list) || []) {
      if (!db.list.some((x) => x.id === d.id)) { db.list.push(d); docsAdded++; }
    }
    if (!db.activeId && db.list.length) db.activeId = db.list[0].id;
    saveNow();
    // an older backup keeps the memory and terms in the flat lists; a newer one
    // carries the shared record whole
    if (data.shared) {
      shared.restore(JSON.stringify(data.shared));
    } else {
      for (const t of data.tm || []) {
        shared.addSegment({ src: t.src, tgt: t.tgt, key: 'en>ar', doc: t.doc });
      }
      for (const g of data.gloss || []) {
        const list = shared.terms('en>ar');
        const from = g.from != null ? g.from : g.en;
        const to = g.to != null ? g.to : g.ar;
        if (!from || !to || list.some((x) => String(x.from).toLowerCase() === String(from).toLowerCase())) continue;
        list.push({ id: g.id || uid(), from, to, note: g.note || '' });
        shared.saveTerms('en>ar', list);
      }
    }
    refreshPair();
    renderAll();
    renderDocs();
    flash(`Restored ${docsAdded} document${docsAdded === 1 ? '' : 's'} and the memory that came with the file.`);
  } catch (err) {
    flash('That file is not a backup from this page.');
  }
  e.target.value = '';
});

/* memory */
function renderTM() {
  const q = $('#tm-search').value.trim().toLowerCase();
  const list = q ? tm.filter((e) => (e.src + ' ' + e.tgt).toLowerCase().includes(q)) : tm;
  $('#tm-count').textContent = `${tm.length} segment${tm.length === 1 ? '' : 's'} stored for ${srcName()} to ${tgtName()}, from this page and the subtitling workspace.`;
  $('#tm-empty').hidden = list.length > 0;
  const shown = list.slice(0, 200);
  $('#tm-list').innerHTML = shown.map((e) => `<li><div class="rl-main">
      <p class="rl-en" lang="en">${escapeHtml(e.src)}</p>
      <p class="rl-ar" lang="ar" dir="rtl">${escapeHtml(e.tgt)}</p>
      <p class="rl-sub">${fmtDate(e.at)} &middot; used ${e.uses || 1}&times;</p>
    </div><div class="rl-actions"><button class="mini" type="button" data-tmdel="${e.id}">Delete</button></div></li>`).join('');
  if (list.length > shown.length) {
    $('#tm-list').insertAdjacentHTML('beforeend', `<li><div class="rl-main"><p class="rl-sub">The first 200 are shown. Search to narrow the list.</p></div></li>`);
  }
}

$('#open-tm').addEventListener('click', () => { $('#tm-search').value = ''; renderTM(); openDlg('#dlg-tm'); });
$('#tm-search').addEventListener('input', renderTM);
$('#tm-list').addEventListener('click', (e) => {
  const del = e.target.closest('[data-tmdel]');
  if (!del) return;
  tmDelete(del.dataset.tmdel);
  renderTM();
});
$('#tm-clear').addEventListener('click', () => {
  if (!tm.length) { flash('The memory is already empty for this pair.'); return; }
  if (!window.confirm(`Delete all ${tm.length} stored segments for ${srcName()} to ${tgtName()}? Documents and terms stay as they are.`)) return;
  shared.clearMemory(pair.key);
  tm = [];
  tmIndex = shared.indexOf(pair.key);
  renderTM();
  flash('Memory emptied for this pair.');
});

/* glossary */
function renderGloss() {
  const q = $('#gloss-search').value.trim().toLowerCase();
  const list = q ? gloss.filter((g) => (g.from + ' ' + g.to + ' ' + (g.note || '')).toLowerCase().includes(q)) : gloss;
  $('#gloss-empty').hidden = list.length > 0;
  const pairLine = $('#gloss-pair');
  if (pairLine) {
    pairLine.textContent = srcName() + ' to ' + tgtName() + '. A term found in a segment is underlined in the source and offered in one tap. Edit any line; it saves as you type.';
  }
  $('#gloss-rows').innerHTML = list.map((g) => `<div class="gloss-row" data-gid="${g.id}">
      <input class="input" data-f="from" value="${escapeHtml(g.from)}" placeholder="${escapeHtml(srcName())} term" lang="${escapeHtml(pair.src)}" dir="${srcDir()}" spellcheck="false" aria-label="${escapeHtml(srcName())} term">
      <input class="input tgt" data-f="to" value="${escapeHtml(g.to)}" placeholder="${escapeHtml(tgtName())}" lang="${escapeHtml(pair.tgt)}" dir="${tgtDir()}" aria-label="${escapeHtml(tgtName())} term">
      <button class="mini gloss-del" type="button" data-gdel="${g.id}">Delete</button>
      <div class="gloss-note"><input class="input" data-f="note" value="${escapeHtml(g.note || '')}" placeholder="Note (optional)" aria-label="Note"></div>
    </div>`).join('');
}

let glossTimer = null;
function glossChanged() {
  gRe = termRegex(gloss);
  gMap = termMap(gloss);
  repaintSources();
  clearTimeout(glossTimer);
  glossTimer = setTimeout(() => shared.saveTerms(pair.key, gloss), 400);
}

function repaintSources() {
  const list = segs();
  $$('.seg').forEach((art) => {
    const i = Number(art.dataset.i);
    const seg = list[i];
    const cell = art.querySelector('.seg-src');
    if (!seg || !cell) return;
    const { html, hits } = highlight(seg.src, gRe, gMap);
    cell.innerHTML = `<p>${html}</p>${termChips(hits, i)}`;
  });
}

$('#open-gloss').addEventListener('click', () => { $('#gloss-search').value = ''; renderGloss(); openDlg('#dlg-gloss'); });
$('#empty-gloss').addEventListener('click', () => { renderGloss(); openDlg('#dlg-gloss'); });
$('#gloss-search').addEventListener('input', renderGloss);

$('#gloss-rows').addEventListener('input', (e) => {
  const rowEl = e.target.closest('.gloss-row');
  if (!rowEl) return;
  const g = gloss.find((x) => x.id === rowEl.dataset.gid);
  if (!g) return;
  g[e.target.dataset.f] = e.target.value;
  glossChanged();
});

$('#gloss-rows').addEventListener('click', (e) => {
  const del = e.target.closest('[data-gdel]');
  if (!del) return;
  shared.removeTerm(pair.key, del.dataset.gdel);
  gloss = shared.terms(pair.key);
  glossChanged();
  renderGloss();
});

$('#gloss-add').addEventListener('click', () => {
  shared.addTerm(pair.key);
  gloss = shared.terms(pair.key);
  $('#gloss-search').value = '';
  renderGloss();
  const first = $('#gloss-rows input[data-f="from"]');
  if (first) first.focus();
  glossChanged();
});

$('#gloss-restore').addEventListener('click', () => {
  const added = shared.resetTerms(pair.key);
  gloss = shared.terms(pair.key);
  glossChanged();
  renderGloss();
  flash(added ? `Put back ${added} starting term${added === 1 ? '' : 's'} for ${srcName()} to ${tgtName()}.` : 'The starting terms for this pair are all there.');
});

/* export */
function exportMode() {
  const checked = $('input[name="mode"]:checked');
  return checked ? checked.value : 'ar';
}

$('#open-export').addEventListener('click', () => {
  const { done, total } = progress();
  const left = total - done;
  const mode = exportMode();
  const labels = { ar: $('#mode-ar-label'), side: $('#mode-side-label'), alt: $('#mode-alt-label') };
  if (labels.ar) labels.ar.textContent = tgtName() + ' only';
  if (labels.side) labels.side.textContent = 'Bilingual, side by side';
  if (labels.alt) labels.alt.textContent = 'Bilingual, alternating';
  $('#export-count').textContent = `${done} of ${total} segments confirmed.`
    + (left ? ` The ${left} still open ${left === 1 ? 'is' : 'are'} left out of the file.` : ' Every segment goes in.')
    + ` Written ${srcName()} to ${tgtName()}.`;
  $('#export-status').textContent = '';
  openDlg('#dlg-export');
});

$('#dl-docx').addEventListener('click', () => {
  const d = doc();
  if (!d) return;
  const mode = exportMode();
  const bytes = buildDocx({ title: d.name || 'Translation', segments: d.segments, mode, src: pair.src, tgt: pair.tgt });
  const kept = d.segments.filter((s) => s.tgt.trim()).length;
  download(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `${safeName(d.name)}.docx`);
  $('#export-status').textContent = `Downloaded ${safeName(d.name)}.docx with ${kept} segment${kept === 1 ? '' : 's'}, laid out ${tgtDir() === 'rtl' ? 'right to left' : 'left to right'}.`;
});

$('#dl-txt').addEventListener('click', () => {
  const d = doc();
  if (!d) return;
  const text = buildTxt({ title: d.name || 'Translation', segments: d.segments, mode: exportMode(), src: pair.src, tgt: pair.tgt });
  const kept = d.segments.filter((s) => s.tgt.trim()).length;
  download(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${safeName(d.name)}.txt`);
  $('#export-status').textContent = `Downloaded ${safeName(d.name)}.txt with ${kept} segment${kept === 1 ? '' : 's'}.`;
});

/* ---------------- the language bar ---------------- */

function fillPairSelect(sel, code) {
  sel.innerHTML = shared.LANGS.map((l) => `<option value="${l.code}"${l.code === code ? ' selected' : ''}>${l.name}</option>`).join('');
}

function syncPairBar() {
  const s = $('#pair-src');
  const t = $('#pair-tgt');
  if (!s || !t) return;
  fillPairSelect(s, pair.src);
  fillPairSelect(t, pair.tgt);
  const note = $('#pair-note');
  if (note) {
    note.textContent = `${tm.length} segment${tm.length === 1 ? '' : 's'} and ${gloss.length} term${gloss.length === 1 ? '' : 's'} for this pair. The subtitling workspace uses the same memory.`;
  }
}

const otherLang = (code) => (shared.LANGS.find((l) => l.code !== code) || shared.LANGS[0]).code;

$('#pair-src').addEventListener('change', (e) => {
  const src = e.target.value;
  choosePair(src, src === pair.tgt ? otherLang(src) : pair.tgt);
});

$('#pair-tgt').addEventListener('change', (e) => {
  const tgt = e.target.value;
  choosePair(tgt === pair.src ? otherLang(tgt) : pair.src, tgt);
});

/* the other tab wrote a segment or changed the pair */
shared.subscribe((what) => {
  if (what !== 'elsewhere' && what !== 'restore') return;
  const before = pair.key;
  refreshPair();
  if (pair.key !== before) renderAll();
  else syncPairBar();
});

/* ---------------- start ---------------- */

/* A document remembers the pair it was written in. Opening the page straight
   into it must put the memory, the terms and the direction back on that pair. */
const opening = doc();
if (opening && opening.pair && (opening.pair.src !== pair.src || opening.pair.tgt !== pair.tgt)) {
  shared.setPair(opening.pair.src, opening.pair.tgt);
  refreshPair();
}

syncPairBar();
renderAll();
if (document.fonts) {
  document.fonts.ready.then(() => growAll());
  if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => growAll());
}
setTimeout(growAll, 700);

if (location.hash === '#memory') { renderTM(); openDlg('#dlg-tm'); }
else if (location.hash === '#glossary') { renderGloss(); openDlg('#dlg-gloss'); }
else if (location.hash === '#documents') { renderDocs(); openDlg('#dlg-docs'); }
else if (location.hash === '#export') { $('#open-export').click(); }

if (!storageOK) {
  flash('This browser is not storing anything: the work will be lost when the tab closes.');
}
