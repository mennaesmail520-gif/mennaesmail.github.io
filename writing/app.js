/* The writing workspace: state, storage, the editor, citations, export. */

import { STYLES, STYLE_LIST, SOURCE_TYPES, SOURCE_FIELDS, parseAuthorList, sortSources, referenceRuns, runsToText } from './lib/styles.js';
import { layout, wordCount } from './lib/layout.js';
import { paginate } from './lib/paginate.js';
import { pageEl } from './lib/render.js';
import { buildDocx } from './lib/docx.js';

const DB_KEY = 'mi-writing-v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);

const store = {
  read() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) return null;
      const db = JSON.parse(raw);
      if (!db || !Array.isArray(db.projects) || !db.projects.length) return null;
      return db;
    } catch (e) { return null; }
  },
  write(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); return true; } catch (e) { return false; }
  }
};

function newDoc(style = 'apa7') {
  const now = new Date().toISOString();
  return {
    id: uid(),
    name: '',
    createdAt: now,
    updatedAt: now,
    style,
    page: 'a4',
    meta: { title: '', authors: [], affiliation: '', course: '', instructor: '', due: '', abstract: '', keywords: '', titlePage: false },
    sections: [{ id: uid(), level: 1, heading: '', paras: [] }],
    sources: []
  };
}

let db = store.read() || { activeId: null, projects: [newDoc()] };
if (!db.activeId || !db.projects.some((p) => p.id === db.activeId)) db.activeId = db.projects[0].id;
let doc = db.projects.find((p) => p.id === db.activeId);
if (!doc.sections) doc.sections = [{ id: uid(), level: 1, heading: '', paras: [] }];
if (!doc.sources) doc.sources = [];
if (!doc.meta.authors) doc.meta.authors = [];

let step = 'style';
let zoom = 0;
let lastRange = null;
let saveTimer = null;
let previewTimer = null;
let pages = [];

/* ---------------- storage ---------------- */
function touch() {
  doc.updatedAt = new Date().toISOString();
  if (!doc.name && (doc.meta.title || '').trim()) doc.name = doc.meta.title.trim().slice(0, 70);
  const nameInput = $('#doc-name');
  if (nameInput && !nameInput.value) nameInput.value = doc.name || doc.meta.title || '';
  const i = db.projects.findIndex((p) => p.id === doc.id);
  if (i >= 0) db.projects[i] = doc;
  $('#ws-save').textContent = 'Saving…';
  $('#ws-save').classList.add('is-saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const ok = store.write(db);
    $('#ws-save').textContent = ok ? 'Saved on this device' : 'Could not save';
    $('#ws-save').classList.remove('is-saving');
  }, 450);
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => { renderPreview(); renderChecks(); }, 260);
}

/* ---------------- style step ---------------- */
function renderStyleCards() {
  const box = $('#style-cards');
  box.innerHTML = '';
  for (const st of STYLE_LIST) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'style-card';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(doc.style === st.id));
    b.dataset.style = st.id;
    b.innerHTML = `<span class="mark" aria-hidden="true"></span><span><span class="name">${st.name}</span><span class="desc">${st.desc}</span></span>`;
    b.addEventListener('click', () => {
      if (doc.style === st.id) return;
      doc.style = st.id;
      renderStyleCards();
      renderMeta();
      renderSections();
      renderSources();
      touch();
    });
    box.appendChild(b);
  }
  $('#style-fine').textContent = STYLES[doc.style].styleNote;
}

/* ---------------- details step ---------------- */
const FIELD_DEFS = {
  title: { label: 'Title of the paper', kind: 'area', rows: 2, hint: 'In full, as it should print on the title page.' },
  authors: { label: 'Author or authors', kind: 'area', rows: 2, hint: 'One per line, as “Surname, given names”. The name that goes in the header is the first surname.' },
  affiliation: { label: 'Department and university', kind: 'text', hint: 'APA prints this under your name.' },
  course: { label: 'Course number and name', kind: 'text' },
  instructor: { label: 'Instructor', kind: 'text' },
  due: { label: 'Due date', kind: 'date' },
  abstract: { label: 'Abstract', kind: 'area', rows: 6, hint: 'APA asks for 150 to 250 words, one paragraph, in your own words.' },
  keywords: { label: 'Keywords', kind: 'text', hint: 'Two or three, separated by commas.' }
};

function renderMeta() {
  const box = $('#meta-fields');
  const st = STYLES[doc.style];
  box.innerHTML = '';
  for (const key of st.fields) {
    if (key === 'titlePage') {
      const wrap = document.createElement('label');
      wrap.className = 'ws-check';
      wrap.innerHTML = `<input type="checkbox" ${doc.meta.titlePage ? 'checked' : ''}> Give it a title page`;
      wrap.querySelector('input').addEventListener('change', (e) => { doc.meta.titlePage = e.target.checked; touch(); });
      box.appendChild(wrap);
      continue;
    }
    const def = FIELD_DEFS[key];
    if (!def) continue;
    const wrap = document.createElement('div');
    wrap.className = 'field';
    const id = 'f-' + key;
    wrap.innerHTML = `<label class="ws-field-label" for="${id}">${def.label}</label>`;
    let input;
    if (key === 'authors') {
      input = document.createElement('textarea');
      input.className = 'ws-input';
      input.rows = 2;
      input.value = (doc.meta.authors || []).map((a) => [a.last, a.first].filter(Boolean).join(', ')).join('\n');
      input.addEventListener('input', () => { doc.meta.authors = parseAuthorList(input.value); touch(); });
    } else if (def.kind === 'area') {
      input = document.createElement('textarea');
      input.className = 'ws-input';
      input.rows = def.rows || 3;
      input.value = doc.meta[key] || '';
      input.addEventListener('input', () => { doc.meta[key] = input.value; touch(); });
    } else {
      input = document.createElement('input');
      input.className = 'ws-input';
      input.type = def.kind === 'date' ? 'date' : 'text';
      input.value = doc.meta[key] || '';
      input.addEventListener('input', () => { doc.meta[key] = input.value; touch(); });
    }
    input.id = id;
    wrap.appendChild(input);
    if (def.hint) {
      const h = document.createElement('p');
      h.className = 'ws-field-hint';
      h.textContent = def.hint;
      wrap.appendChild(h);
    }
    box.appendChild(wrap);
  }
}

/* ---------------- the editor ---------------- */
function parasFromDom(el) {
  const paras = [];
  let cur = [];
  const push = () => { paras.push(cur); cur = []; };
  const add = (run) => {
    if (!run.v) return;
    const prev = cur[cur.length - 1];
    if (prev && prev.t === run.t && prev.k === run.k && prev.loc === run.loc) prev.v += run.v;
    else cur.push(run);
  };
  const walk = (node, marks) => {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { add({ t: marks, v: n.nodeValue }); continue; }
      if (n.nodeType !== 1) continue;
      const tag = n.tagName.toLowerCase();
      if (tag === 'br') { push(); continue; }
      if (tag === 'p' || tag === 'div') {
        if (cur.length) push();
        walk(n, marks);
        push();
        continue;
      }
      if (n.classList && n.classList.contains('cite-chip')) {
        add({ t: 'c', k: n.dataset.k, loc: n.dataset.loc || '', v: '[' + (n.dataset.k || '') + ']' });
        continue;
      }
      const m = tag === 'b' || tag === 'strong' ? 'b' : tag === 'i' || tag === 'em' ? 'i' : marks;
      walk(n, m);
    }
  };
  walk(el, 't');
  if (cur.length) push();
  return paras
    .map((p) => p.filter((r) => !(r.t === 'c' && !r.k)))
    .filter((p, i, arr) => p.length || (i < arr.length - 1));
}

function domFromParas(paras) {
  const frag = document.createDocumentFragment();
  const list = paras && paras.length ? paras : [[]];
  list.forEach((para) => {
    const p = document.createElement('p');
    for (const r of para) {
      if (r.t === 'c') {
        const chip = document.createElement('span');
        chip.className = 'cite-chip';
        chip.contentEditable = 'false';
        chip.dataset.k = r.k;
        chip.dataset.loc = r.loc || '';
        chip.textContent = chipLabel(r);
        p.appendChild(chip);
      } else if (r.t === 'i') {
        const em = document.createElement('em');
        em.textContent = r.v;
        p.appendChild(em);
      } else if (r.t === 'b') {
        const b = document.createElement('b');
        b.textContent = r.v;
        p.appendChild(b);
      } else {
        p.appendChild(document.createTextNode(r.v));
      }
    }
    if (!p.childNodes.length) p.appendChild(document.createElement('br'));
    frag.appendChild(p);
  });
  return frag;
}

function chipLabel(run) {
  const src = doc.sources.find((s) => s.id === run.k);
  if (!src) return '[source]';
  const st = STYLES[doc.style];
  if (st.noteStyle) return '\u00b9';
  const t = st.cite(src, run.loc);
  return t.length > 34 ? t.slice(0, 32) + '…)' : t;
}

function renderSections() {
  const box = $('#sections');
  box.innerHTML = '';
  doc.sections.forEach((sec, i) => {
    const card = document.createElement('div');
    card.className = 'sec';
    const head = document.createElement('div');
    head.className = 'sec-head';
    head.innerHTML = `<span class="sec-lvl">H${sec.level || 1}</span>`;
    const h = document.createElement('input');
    h.className = 'sec-h';
    h.type = 'text';
    h.placeholder = i === 0 ? 'First section heading, or leave blank for none' : 'Section heading';
    h.value = sec.heading || '';
    h.addEventListener('input', () => { sec.heading = h.value; touch(); });
    head.appendChild(h);
    const tools = document.createElement('div');
    tools.className = 'sec-tools';
    const lvl = document.createElement('button');
    lvl.type = 'button';
    lvl.textContent = 'H' + (sec.level || 1);
    lvl.title = 'Change the heading level';
    lvl.addEventListener('click', () => {
      sec.level = ((sec.level || 1) % 3) + 1;
      head.querySelector('.sec-lvl').textContent = 'H' + sec.level;
      touch();
    });
    const up = document.createElement('button');
    up.type = 'button';
    up.textContent = '↑';
    up.title = 'Move up';
    up.addEventListener('click', () => {
      if (i === 0) return;
      doc.sections.splice(i - 1, 0, doc.sections.splice(i, 1)[0]);
      renderSections(); touch();
    });
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'rm';
    rm.textContent = '×';
    rm.title = 'Remove this section';
    rm.addEventListener('click', () => {
      if (doc.sections.length === 1) { sec.heading = ''; sec.paras = []; renderSections(); touch(); return; }
      doc.sections.splice(i, 1);
      renderSections(); touch();
    });
    tools.append(lvl, up, rm);
    head.appendChild(tools);

    const body = document.createElement('div');
    body.className = 'sec-body';
    const ed = document.createElement('div');
    ed.className = 'sec-edit';
    ed.contentEditable = 'true';
    ed.spellcheck = true;
    ed.setAttribute('role', 'textbox');
    ed.setAttribute('aria-multiline', 'true');
    ed.dataset.ph = 'Write here. Enter starts a new paragraph.';
    ed.dataset.sec = sec.id;
    ed.appendChild(domFromParas(sec.paras));
    ed.addEventListener('input', () => {
      sec.paras = parasFromDom(ed);
      touch();
      updateFmtState();
    });
    ed.addEventListener('keyup', updateFmtState);
    ed.addEventListener('mouseup', updateFmtState);
    ed.addEventListener('paste', (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, text);
    });
    ed.addEventListener('focus', () => { ed.dataset.focus = '1'; });
    ed.addEventListener('blur', () => {
      const clean = parasFromDom(ed);
      sec.paras = clean;
      ed.innerHTML = '';
      ed.appendChild(domFromParas(clean));
      touch();
    });
    body.appendChild(ed);
    card.append(head, body);
    box.appendChild(card);
  });
  $('#sec-hint').textContent = 'Heading level: tap the H button to cycle 1, 2, 3.';
}

function updateFmtState() {
  for (const btn of $$('.fmt-btn[data-fmt="bold"], .fmt-btn[data-fmt="italic"]')) {
    const cmd = btn.dataset.fmt;
    let on = false;
    try { on = document.queryCommandState(cmd); } catch (e) { on = false; }
    btn.setAttribute('aria-pressed', String(!!on));
  }
}

function activeEditor() {
  const el = document.activeElement;
  if (el && el.classList && el.classList.contains('sec-edit')) return el;
  const sel = window.getSelection();
  if (sel && sel.rangeCount) {
    const node = sel.getRangeAt(0).startContainer;
    const host = (node.nodeType === 1 ? node : node.parentElement);
    return host ? host.closest('.sec-edit') : null;
  }
  return null;
}

function caretPath(ed) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount || !ed) return null;
  const r = sel.getRangeAt(0);
  if (!ed.contains(r.startContainer)) return null;
  const path = [];
  let n = r.startContainer;
  while (n && n !== ed) {
    const parent = n.parentNode;
    if (!parent) return null;
    path.unshift([...parent.childNodes].indexOf(n));
    n = parent;
  }
  return { secId: ed.dataset.sec, path, offset: r.startOffset };
}

function rangeFromPath(ed, caret) {
  if (!caret || caret.secId !== ed.dataset.sec) return null;
  let n = ed;
  for (const i of caret.path) {
    n = n.childNodes[i];
    if (!n) return null;
  }
  const r = document.createRange();
  try {
    if (n.nodeType === 3) r.setStart(n, Math.min(caret.offset, n.nodeValue.length));
    else r.setStart(n, Math.min(caret.offset, n.childNodes.length));
  } catch (e) { return null; }
  // a caret that sits between blocks is ambiguous in Chrome: push it into the
  // nearest text node so an inserted citation lands inside the paragraph
  if (r.startContainer.nodeType !== 3) {
    let prev = r.startContainer.childNodes[r.startOffset - 1];
    while (prev) {
      if (prev.nodeType === 3) { r.setStart(prev, prev.nodeValue.length); break; }
      if (prev.childNodes && prev.childNodes.length) { prev = prev.childNodes[prev.childNodes.length - 1]; continue; }
      break;
    }
    if (r.startContainer.nodeType !== 3) {
      let next = r.startContainer.childNodes[r.startOffset];
      while (next) {
        if (next.nodeType === 3) { r.setStart(next, 0); break; }
        if (next.childNodes && next.childNodes.length) { next = next.childNodes[0]; continue; }
        break;
      }
    }
  }
  r.collapse(true);
  return r;
}

function rememberRange() {
  const ed = activeEditor();
  if (!ed) return;
  const p = caretPath(ed);
  if (p) lastRange = p;
}

/* ---------------- citations ---------------- */
function openCiteSheet(preId) {
  const old = document.querySelector('.sheet-modal');
  if (old) old.remove();
  rememberRange();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-modal';
  wrap.innerHTML = `<div class="sheet-modal-in" role="dialog" aria-modal="true" aria-label="Add a citation">
    <p class="sm-title">Cite a source</p>
    <p class="sm-hint">Pick one, add the page if you are quoting it, then place it where the cursor was.</p>
    <ul class="sm-list" id="sm-list"></ul>
    <div class="field"><label class="ws-field-label" for="sm-loc">Page or locator (optional)</label><input class="ws-input" id="sm-loc" type="text" inputmode="text" placeholder="12, 12–14, para. 3"></div>
    <div class="sm-foot"><button type="button" class="ws-btn" id="sm-place">Place the citation</button><button type="button" class="ws-btn ws-btn--ghost" id="sm-cancel">Cancel</button></div>
  </div>`;
  document.body.appendChild(wrap);
  const list = wrap.querySelector('#sm-list');
  let chosen = preId || (doc.sources[0] ? doc.sources[0].id : null);
  if (!doc.sources.length) {
    list.innerHTML = '<li class="sm-empty">No sources yet. Add one in step 4, then come back.</li>';
  }
  for (const s of doc.sources) {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="sm-pick" data-k="${s.id}" aria-pressed="${s.id === chosen}"><span class="sm-kind">${SOURCE_TYPES[s.type] || 'Source'}</span><span class="sm-what">${runsToText(referenceRuns(doc.style, s)).slice(0, 110)}</span></button>`;
    list.appendChild(li);
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.sm-pick');
    if (!b) return;
    chosen = b.dataset.k;
    for (const x of $$('.sm-pick', list)) x.setAttribute('aria-pressed', String(x.dataset.k === chosen));
  });
  const close = () => wrap.remove();
  wrap.querySelector('#sm-cancel').addEventListener('click', close);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelector('#sm-place').addEventListener('click', () => {
    if (!chosen) { close(); return; }
    const loc = wrap.querySelector('#sm-loc').value.trim();
    insertCite(chosen, loc);
    close();
  });
  setTimeout(() => wrap.querySelector('#sm-loc').focus(), 40);
}

function insertCite(k, loc) {
  const ed = activeEditor() || $('.sec-edit');
  if (!ed) return;
  ed.focus();
  const inPara = (r) => {
    if (!r) return false;
    let n = r.startContainer;
    if (n.nodeType === 1 && n.tagName === 'P') return true;
    n = n.parentElement;
    while (n && n !== ed) {
      if (n.tagName === 'P') return true;
      n = n.parentElement;
    }
    return false;
  };
  let range = rangeFromPath(ed, lastRange);
  if (!inPara(range)) {
    const p = ed.lastElementChild && ed.lastElementChild.tagName === 'P' ? ed.lastElementChild : ed.lastElementChild || ed;
    range = document.createRange();
    range.selectNodeContents(p);
    range.collapse(false);
  }
  const chip = document.createElement('span');
  chip.className = 'cite-chip';
  chip.contentEditable = 'false';
  chip.dataset.k = k;
  chip.dataset.loc = loc || '';
  chip.textContent = chipLabel({ t: 'c', k, loc });
  range.deleteContents();
  range.insertNode(chip);
  const after = document.createTextNode('\u00a0');
  chip.parentNode.insertBefore(after, chip.nextSibling);
  const sel = window.getSelection();
  const r2 = document.createRange();
  r2.setStartAfter(after);
  r2.collapse(true);
  try { sel.removeAllRanges(); sel.addRange(r2); } catch (e) { /* caret stays where it was */ }
  lastRange = caretPath(ed);
  ed.dispatchEvent(new Event('input', { bubbles: true }));
}

/* ---------------- sources ---------------- */
function renderSources() {
  const box = $('#source-list');
  box.innerHTML = '';
  if (!doc.sources.length) {
    box.innerHTML = '<p class="ws-p">Nothing yet. Add the first source below: a book, an article, a page you read.</p>';
  }
  doc.sources.forEach((s) => {
    const card = document.createElement('div');
    card.className = 'src';
    const entry = runsToText(referenceRuns(doc.style, s));
    const head = document.createElement('div');
    head.className = 'src-head';
    head.innerHTML = `<span class="src-kind">${SOURCE_TYPES[s.type] || 'Source'}</span><span class="src-what ${entry.trim() ? '' : 'is-empty'}">${entry.trim() ? escapeHtml(entry.slice(0, 90)) : 'Not filled in yet'}</span>`;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'src-toggle';
    toggle.textContent = 'Edit';
    toggle.addEventListener('click', () => {
      body.hidden = !body.hidden;
      toggle.textContent = body.hidden ? 'Edit' : 'Close';
    });
    head.appendChild(toggle);
    const body = document.createElement('div');
    body.className = 'src-body';
    body.hidden = true;
    for (const [key, label, hint] of SOURCE_FIELDS[s.type] || []) {
      const f = document.createElement('div');
      f.className = 'field';
      const id = `s-${s.id}-${key}`;
      f.innerHTML = `<label class="ws-field-label" for="${id}">${label}</label>`;
      let input;
      if (key === 'authors' || key === 'editors') {
        input = document.createElement('textarea');
        input.className = 'ws-input';
        input.rows = 2;
        input.value = (s[key] || []).map((a) => [a.last, a.first].filter(Boolean).join(', ')).join('\n');
        input.addEventListener('input', () => { s[key] = parseAuthorList(input.value); refreshSourceCard(s, card); touch(); });
      } else if (key === 'title' || key === 'container') {
        input = document.createElement('input');
        input.className = 'ws-input';
        input.type = 'text';
        input.value = s[key] || '';
        input.addEventListener('input', () => { s[key] = input.value; refreshSourceCard(s, card); touch(); });
      } else {
        input = document.createElement('input');
        input.className = 'ws-input';
        input.type = 'text';
        input.value = s[key] || '';
        input.placeholder = hint || '';
        input.addEventListener('input', () => { s[key] = input.value; refreshSourceCard(s, card); touch(); });
      }
      input.id = id;
      f.appendChild(input);
      body.appendChild(f);
    }
    const prev = document.createElement('p');
    prev.className = 'src-preview';
    prev.innerHTML = renderPreviewRuns(referenceRuns(doc.style, s));
    body.appendChild(prev);

    const foot = document.createElement('div');
    foot.className = 'src-foot';
    const citeBtn = document.createElement('button');
    citeBtn.type = 'button';
    citeBtn.className = 'ws-mini';
    citeBtn.textContent = 'Cite this';
    citeBtn.addEventListener('pointerdown', () => rememberRange());
    citeBtn.addEventListener('click', () => { openCiteSheet(s.id); });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'ws-mini';
    del.textContent = 'Remove';
    del.addEventListener('click', () => {
      doc.sources = doc.sources.filter((x) => x.id !== s.id);
      for (const sec of doc.sections) for (const para of sec.paras) for (const r of para) if (r.t === 'c' && r.k === s.id) r.k = '';
      renderSources(); renderSections(); touch();
    });
    foot.append(citeBtn, del);
    body.appendChild(foot);
    card.append(head, body);
    box.appendChild(card);
  });

  const sel = $('#src-type');
  if (!sel.options.length) {
    for (const [k, v] of Object.entries(SOURCE_TYPES)) {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = v;
      sel.appendChild(o);
    }
  }
}

function refreshSourceCard(s, card) {
  const entry = runsToText(referenceRuns(doc.style, s));
  const what = card.querySelector('.src-what');
  what.textContent = entry.trim() ? entry.slice(0, 90) : 'Not filled in yet';
  what.classList.toggle('is-empty', !entry.trim());
  card.querySelector('.src-preview').innerHTML = renderPreviewRuns(referenceRuns(doc.style, s));
}

function renderPreviewRuns(runs) {
  return runs.map((r) => (r.t === 'i' ? `<em>${escapeHtml(r.v)}</em>` : escapeHtml(r.v))).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------------- preview ---------------- */
function renderPreview() {
  const stage = $('#preview-stage');
  if (!stage) return;
  const laid = layout(doc);
  pages = paginate(doc, laid, stage);
  stage.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const p of pages) frag.appendChild(pageEl(p, doc));
  stage.appendChild(frag);
  applyZoom();
  applyPageRule();
}

function applyPageRule() {
  let st = document.getElementById('page-rule');
  if (!st) {
    st = document.createElement('style');
    st.id = 'page-rule';
    document.head.appendChild(st);
  }
  st.textContent = `@media print{@page{size:${doc.page === 'letter' ? 'letter' : 'A4'};margin:0}}`;
}

function applyZoom() {
  const stage = $('#preview-stage');
  const wrap = $('#preview-scroll');
  if (!stage || !wrap) return;
  const sheet = stage.querySelector('.sheet');
  if (!sheet) return;
  const paperW = (doc.page === 'letter' ? 8.5 : 8.27) * 96;
  let avail = wrap.getBoundingClientRect().width - 8;
  if (!(avail > 60)) avail = Math.min(window.innerWidth || 390, document.documentElement.clientWidth || 390) - 44;
  if (!zoom) {
    const s = avail > 60 ? Math.min(1, avail / paperW) : 1;
    stage.style.transform = `scale(${s})`;
    stage.style.width = paperW + 'px';
    stage.style.height = '';
    wrap.style.setProperty('--stage-h', stage.getBoundingClientRect().height + 'px');
    stage.dataset.zoom = String(Math.round(s * 100));
  } else {
    stage.style.transform = `scale(${zoom})`;
    stage.style.width = paperW + 'px';
    stage.dataset.zoom = String(Math.round(zoom * 100));
  }
}

/* ---------------- checks ---------------- */
function renderChecks() {
  const ul = $('#checks');
  if (!ul) return;
  const st = STYLES[doc.style];
  const items = [];
  const add = (level, tag, text) => items.push({ level, tag, text });

  if (!doc.meta.title.trim()) add('todo', 'Missing', 'The paper has no title yet. It prints on the title page and at the top of the first page.');
  if (!(doc.meta.authors || []).some((a) => a.last)) add('todo', 'Missing', 'No author name. Your name is what the title page and the page header carry.');
  if (doc.style === 'apa7') {
    if (!doc.meta.affiliation.trim()) add('todo', 'Missing', 'APA prints your department and university under your name.');
    if (!doc.meta.course.trim()) add('todo', 'Missing', 'APA student papers print the course number and name.');
    if (!doc.meta.instructor.trim()) add('todo', 'Missing', 'APA student papers print the instructor’s name.');
    if (!doc.meta.due) add('todo', 'Missing', 'APA student papers print the due date.');
    const w = doc.meta.abstract.trim() ? doc.meta.abstract.trim().split(/\s+/).length : 0;
    if (!w) add('todo', 'Missing', 'No abstract. APA wants one paragraph of 150 to 250 words.');
    else if (w < st.abstractRange[0] || w > st.abstractRange[1]) add('warn', 'Check', `The abstract is ${w} words; APA asks for ${st.abstractRange[0]} to ${st.abstractRange[1]}.`);
    else add('ok', 'Good', `Abstract is ${w} words.`);
    if (!doc.meta.keywords.trim()) add('warn', 'Check', 'No keywords. APA asks for two or three under the abstract.');
  }
  if (doc.style === 'mla9') {
    if (!doc.meta.instructor.trim()) add('todo', 'Missing', 'MLA’s first-page block carries the instructor’s name.');
    if (!doc.meta.course.trim()) add('todo', 'Missing', 'MLA’s first-page block carries the course.');
    if (!doc.meta.due) add('todo', 'Missing', 'MLA’s first-page block carries the date.');
  }
  if (doc.style === 'chicago') {
    if (!doc.meta.due) add('warn', 'Check', 'Chicago title pages usually carry the date.');
  }

  const sources = doc.sources || [];
  const cited = new Set();
  for (const sec of doc.sections) for (const para of sec.paras || []) for (const r of para) if (r.t === 'c' && r.k) cited.add(r.k);
  const uncited = sources.filter((s) => !cited.has(s.id));
  const broken = [...cited].filter((k) => !sources.some((s) => s.id === k));
  if (broken.length) add('warn', 'Check', `${broken.length} citation${broken.length > 1 ? 's' : ''} point to a source that was removed. Find them in the text and replace them.`);
  if (uncited.length) add('warn', 'Check', `${uncited.length} source${uncited.length > 1 ? 's are' : ' is'} in the list but never cited in the text. A reference list should only carry what the paper cites.`);
  if (sources.length && !uncited.length && !broken.length) add('ok', 'Good', 'Every source in the list is cited, and every citation points at a source.');

  const noYear = sources.filter((s) => !String(s.year || '').trim());
  if (noYear.length) add('warn', 'Check', `${noYear.length} source${noYear.length > 1 ? 's have' : ' has'} no year. APA needs one (use n.d. if there is none).`);
  const noAuthor = sources.filter((s) => !(s.authors || []).length);
  if (noAuthor.length) add('warn', 'Check', `${noAuthor.length} source${noAuthor.length > 1 ? 's have' : ' has'} no author. That is allowed, but the entry then starts with the title.`);

  let lvl = 0;
  doc.sections.forEach((sec, i) => {
    const l = sec.level || 1;
    if (lvl && l > lvl + 1) add('warn', 'Check', `Section ${i + 1} jumps from level ${lvl} to ${l}. Styles want levels in order.`);
    lvl = l;
  });
  const empty = doc.sections.filter((s) => !(s.paras || []).some((p) => p.some((r) => String(r.v || '').trim())));
  if (empty.length) add('warn', 'Check', `${empty.length} section${empty.length > 1 ? 's have' : ' has'} no text in it yet.`);

  if (!items.length) add('ok', 'Ready', 'Nothing to fix.');

  ul.innerHTML = items.map((it) => `<li class="${it.level}"><span class="tag">${it.tag}</span><span>${escapeHtml(it.text)}</span></li>`).join('');
  $('#word-count').textContent = `${wordCount(doc).toLocaleString('en-US')} words`;
}

/* ---------------- steps ---------------- */
function setStep(next, silent) {
  step = next;
  for (const b of $$('.ws-step')) {
    b.setAttribute('aria-current', String(b.dataset.step === step));
    const order = ['style', 'details', 'write', 'sources', 'finish'];
    b.classList.toggle('is-done', order.indexOf(b.dataset.step) < order.indexOf(step));
  }
  for (const p of $$('.ws-panel')) p.hidden = p.dataset.panel !== step;
  if (step === 'finish') renderChecks();
  if (!silent && window.innerWidth < 1080) window.scrollTo({ top: $('#ws').offsetTop - 60, behavior: 'smooth' });
}

/* ---------------- export ---------------- */
function safeName() {
  const who = (doc.meta.authors || []).map((a) => a.last).filter(Boolean).join('-') || 'paper';
  const t = (doc.meta.title || doc.name || 'paper').slice(0, 60);
  return `${who}-${t}`.replace(/[^\w\s.-]+/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function exportDocx() {
  const laid = layout(doc);
  const pg = paginate(doc, laid, $('#preview-stage'));
  const bytes = buildDocx(doc, laid, pg);
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  download(blob, safeName() + '.docx');
  $('#export-status').textContent = `Downloaded ${safeName()}.docx — ${pg.length} page${pg.length === 1 ? '' : 's'}, ${STYLES[doc.style].full}. Open it in Word to check it before you hand it in.`;
}

/* ---------------- papers menu ---------------- */
function renderPapersMenu() {
  const list = $('#papers-list');
  list.innerHTML = '';
  for (const p of db.projects) {
    const li = document.createElement('li');
    if (p.id === doc.id) li.setAttribute('aria-current', 'true');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'open';
    b.innerHTML = `${escapeHtml(p.meta.title || p.name || 'Untitled paper')}<small>${STYLES[p.style].name} · saved ${new Date(p.updatedAt).toLocaleDateString()}</small>`;
    b.addEventListener('click', () => {
      if (p.id === doc.id) { $('#papers-menu').hidden = true; return; }
      db.activeId = p.id;
      doc = p;
      $('#papers-menu').hidden = true;
      hydrate();
      touch();
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.textContent = '×';
    del.title = 'Delete this paper from this device';
    del.addEventListener('click', () => {
      if (!confirm('Delete this paper from this device? It cannot be undone.')) return;
      db.projects = db.projects.filter((x) => x.id !== p.id);
      if (!db.projects.length) db.projects.push(newDoc());
      if (db.activeId === p.id) { db.activeId = db.projects[0].id; doc = db.projects[0]; hydrate(); }
      renderPapersMenu();
      store.write(db);
    });
    li.append(b, del);
    list.appendChild(li);
  }
}

function hydrate() {
  $('#doc-name').value = doc.name || doc.meta.title || '';
  renderStyleCards();
  renderMeta();
  renderSections();
  renderSources();
  renderChecks();
  renderPreview();
  setStep(step, true);
}

/* ---------------- wiring ---------------- */
function init() {
  $('#ws').hidden = false;
  hydrate();
  if (!doc.meta.title && !doc.sections.some((s) => (s.paras || []).length)) setStep('style', true);

  $('#doc-name').addEventListener('input', (e) => { doc.name = e.target.value; touch(); });

  for (const b of $$('.ws-step')) b.addEventListener('click', () => setStep(b.dataset.step));

  for (const b of $$('.fmt-btn')) {
    b.addEventListener('pointerdown', () => rememberRange());
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      const f = b.dataset.fmt;
      if (f === 'cite') { openCiteSheet(); return; }
      const ed = activeEditor();
      if (!ed) { const first = $('.sec-edit'); if (first) first.focus(); }
      document.execCommand(f === 'bold' ? 'bold' : 'italic', false, null);
      const cur = activeEditor();
      if (cur) cur.dispatchEvent(new Event('input', { bubbles: true }));
      updateFmtState();
    });
  }

  $('#add-section').addEventListener('click', () => {
    doc.sections.push({ id: uid(), level: 1, heading: '', paras: [] });
    renderSections(); touch();
    const edits = $$('.sec-edit');
    if (edits.length) edits[edits.length - 1].focus();
  });
  $('#add-section-2').addEventListener('click', () => {
    const last = doc.sections[doc.sections.length - 1] || { level: 1 };
    doc.sections.push({ id: uid(), level: Math.min(3, (last.level || 1) + 1), heading: '', paras: [] });
    renderSections(); touch();
  });

  $('#add-source').addEventListener('click', () => {
    const type = $('#src-type').value || 'book';
    doc.sources.push({ id: uid(), type, authors: [], year: '', title: '', container: '', publisher: '', place: '', edition: '', editors: [], pages: '', volume: '', issue: '', doi: '', url: '', site: '', accessed: '', degree: '', institution: '' });
    renderSources(); touch();
    const cards = $$('.src');
    const lastCard = cards[cards.length - 1];
    if (lastCard) {
      lastCard.querySelector('.src-body').hidden = false;
      lastCard.querySelector('.src-toggle').textContent = 'Close';
      lastCard.querySelector('.src-body input, .src-body textarea').focus();
      lastCard.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });

  $('#dl-docx').addEventListener('click', () => {
    try { exportDocx(); } catch (e) {
      $('#export-status').textContent = 'The Word file could not be built: ' + e.message;
    }
  });
  $('#do-print').addEventListener('click', () => {
    renderPreview();
    setTimeout(() => window.print(), 120);
  });

  $('#zoom-fit').addEventListener('click', () => { zoom = 0; applyZoom(); });
  $('#zoom-in').addEventListener('click', () => { zoom = Math.min(1.6, (zoom || 0.9) + 0.15); applyZoom(); });
  $('#zoom-out').addEventListener('click', () => { zoom = Math.max(0.3, (zoom || 0.9) - 0.15); applyZoom(); });

  $('#preview-btn').addEventListener('click', () => {
    document.body.classList.add('is-paper-view');
    $('#preview-btn').setAttribute('aria-expanded', 'true');
    applyZoom();
    requestAnimationFrame(() => { applyZoom(); requestAnimationFrame(applyZoom); });
  });
  $('#preview-close').addEventListener('click', () => {
    document.body.classList.remove('is-paper-view');
    $('#preview-btn').setAttribute('aria-expanded', 'false');
    applyZoom();
  });

  $('#papers-btn').addEventListener('click', () => {
    const m = $('#papers-menu');
    m.hidden = !m.hidden;
    $('#papers-btn').setAttribute('aria-expanded', String(!m.hidden));
    if (!m.hidden) renderPapersMenu();
  });
  document.addEventListener('click', (e) => {
    const m = $('#papers-menu');
    if (m.hidden) return;
    if (m.contains(e.target) || e.target.closest('#papers-btn')) return;
    m.hidden = true;
    $('#papers-btn').setAttribute('aria-expanded', 'false');
  });
  $('#new-paper').addEventListener('click', () => {
    const d = newDoc(doc.style);
    db.projects.push(d);
    db.activeId = d.id;
    doc = d;
    $('#papers-menu').hidden = true;
    hydrate();
    touch();
    setStep('style');
  });
  $('#export-backup').addEventListener('click', () => {
    download(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }), 'writing-backup.json');
  });
  $('#import-backup').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || !Array.isArray(data.projects)) throw new Error('not a backup');
      for (const p of data.projects) {
        p.id = p.id || uid();
        if (db.projects.some((x) => x.id === p.id)) p.id = uid();
        db.projects.push(p);
      }
      db.activeId = data.projects[0].id;
      doc = db.projects.find((p) => p.id === db.activeId) || db.projects[0];
      hydrate(); touch();
    } catch (err) {
      alert('That file could not be read as a backup.');
    }
    e.target.value = '';
  });

  let rt = null;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (window.innerWidth >= 1080) document.body.classList.remove('is-paper-view'); applyZoom(); }, 150);
  });
  document.addEventListener('selectionchange', () => { const ed = activeEditor(); if (ed) lastRange = caretPath(ed); });

  if (location.hash === '#paper') {
    document.body.classList.add('is-paper-view');
  }
}

init();
