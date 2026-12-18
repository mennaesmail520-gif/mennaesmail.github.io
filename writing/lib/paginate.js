/* Pagination by measurement: real pages, real headers, notes at the foot.
   Runs in the browser only — it needs a laid-out DOM to measure. */

import { blockEl, noteEl } from './render.js';

const PAPER = { a4: { w: 8.27, h: 11.69 }, letter: { w: 8.5, h: 11 } };

function measurer(host, doc) {
  const p = PAPER[doc.page === 'letter' ? 'letter' : 'a4'];
  const el = document.createElement('div');
  el.className = 'sheet';
  el.dataset.paper = doc.page === 'letter' ? 'letter' : 'a4';
  el.style.position = 'absolute';
  el.style.left = '-10000px';
  el.style.top = '0';
  el.style.width = p.w + 'in';
  el.style.padding = '1in';
  el.style.margin = '0';
  el.style.minHeight = '0';
  el.style.boxShadow = 'none';
  el.style.visibility = 'hidden';
  el.style.pointerEvents = 'none';
  host.appendChild(el);
  return { el, p };
}

const runLen = (runs) => (runs || []).reduce((n, r) => n + (r.sup || r.note !== undefined ? 1 : String(r.v || '').length), 0);

function sliceRuns(runs, count) {
  const out = [];
  let left = count;
  for (const r of runs || []) {
    const unit = r.sup || r.note !== undefined ? 1 : String(r.v || '').length;
    if (left <= 0) break;
    if (unit <= left) {
      out.push(r);
      left -= unit;
    } else {
      const v = String(r.v || '').slice(0, left);
      out.push({ ...r, v });
      left = 0;
    }
  }
  return out;
}

function restRuns(runs, count) {
  const out = [];
  let skip = count;
  for (const r of runs || []) {
    const unit = r.sup || r.note !== undefined ? 1 : String(r.v || '').length;
    if (skip >= unit) { skip -= unit; continue; }
    if (skip > 0) {
      const v = String(r.v || '').slice(skip);
      out.push({ ...r, v });
      skip = 0;
    } else {
      out.push(r);
    }
  }
  return out;
}

function trimRuns(runs) {
  const out = runs.map((r) => ({ ...r }));
  while (out.length && String(out[out.length - 1].v || '').trim() === '' && !out[out.length - 1].sup) out.pop();
  if (out.length) out[out.length - 1] = { ...out[out.length - 1], v: String(out[out.length - 1].v || '').replace(/\s+$/, '') };
  return out;
}

export function paginate(doc, laid, host) {
  const { el: m, p } = measurer(host, doc);
  const contentH = (p.h - 2) * 96;
  const notesBox = document.createElement('div');
  notesBox.style.width = '100%';

  const pages = [];
  let page = null;
  let used = 0;
  let notesH = 0;

  const startPage = () => {
    page = { blocks: [], notes: [], number: pages.length + 1, header: { text: laid.header.kind === 'surname' ? (laid.header.text || '') : '' } };
    pages.push(page);
    used = 0;
    notesH = 0;
    notesBox.textContent = '';
  };

  const measureNotes = () => {
    if (!page.notes.length) return 0;
    notesBox.textContent = '';
    for (const n of page.notes) notesBox.appendChild(noteEl(n.runs, n.n));
    m.appendChild(notesBox);
    const h = notesBox.getBoundingClientRect().height + 34;
    m.removeChild(notesBox);
    return h;
  };

  const blockNotes = (b) => (b.runs || []).filter((r) => r.note !== undefined).map((r) => ({ n: r.note + 1, runs: laid.footnotes[r.note] }));

  const fits = (h, extraNotes) => used + h + notesH + extraNotes <= contentH;

  const pushBlock = (b) => {
    page.blocks.push(b);
    const el = blockEl(b, doc.style);
    m.appendChild(el);
    used += el.getBoundingClientRect().height;
    m.removeChild(el);
  };

  const addNotes = (b) => {
    const ns = blockNotes(b);
    if (!ns.length) return 0;
    const before = notesH;
    page.notes.push(...ns);
    notesH = measureNotes();
    return notesH - before;
  };

  laid.parts.forEach((part, pi) => {
    const newPage = pi === 0 || part.kind === 'title' || part.kind === 'abstract' || part.kind === 'refs' || part.breakBefore;
    if (newPage && page) startPage();
    if (!page) startPage();
    if (part.kind === 'title' || part.kind === 'abstract') {
      // a whole part on one page: title pages and abstracts are short by definition
      for (const b of part.blocks) {
        if (b.lines) {
          page.blocks.push(b);
          used += b.lines * 32;
        } else {
          pushBlock(b);
        }
      }
      return;
    }
    for (const b of part.blocks) {
      const el = blockEl(b, doc.style);
      m.appendChild(el);
      const h = el.getBoundingClientRect().height;
      m.removeChild(el);
      const extra = blockNotes(b).length ? (() => {
        page.notes.push(...blockNotes(b));
        const nh = measureNotes() - notesH;
        page.notes.pop();
        return Math.max(0, nh);
      })() : 0;

      if (fits(h, extra)) {
        addNotes(b);
        pushBlock(b);
        continue;
      }

      // does it fit on a fresh page at all?
      const room = contentH - (notesH + extra);
      if (h <= room) {
        startPage();
        addNotes(b);
        pushBlock(b);
        continue;
      }

      // a long paragraph: split it at the last line that fits
      const total = runLen(b.runs);
      const avail = contentH - used - notesH - extra;
      if (b.kind !== 'h' && total > 40 && avail > 32 * 3) {
        const heightFor = (k) => {
          const probe = blockEl({ ...b, runs: sliceRuns(b.runs, k) }, doc.style);
          m.appendChild(probe);
          const hh = probe.getBoundingClientRect().height;
          m.removeChild(probe);
          return hh;
        };
        let lo = 0, hi = total;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          if (heightFor(mid) <= avail) lo = mid; else hi = mid - 1;
        }
        let cut = lo;
        const flat = (b.runs || []).map((r) => String(r.v || '')).join('');
        while (cut > 0 && /\S/.test(flat[cut] || '') && cut > 1) cut--;
        if (cut > 20) {
          const head = trimRuns(sliceRuns(b.runs, cut));
          const tail = trimRuns(restRuns(b.runs, cut));
          const first = { ...b, runs: head };
          addNotes(first);
          pushBlock(first);
          startPage();
          const second = { ...b, runs: tail, first: 0, hanging: b.hanging };
          const el2 = blockEl(second, doc.style);
          m.appendChild(el2);
          const h2 = el2.getBoundingClientRect().height;
          m.removeChild(el2);
          if (fits(h2, 0)) {
            addNotes(second);
            pushBlock(second);
          } else {
            startPage();
            addNotes(second);
            pushBlock(second);
          }
          continue;
        }
      }
      startPage();
      addNotes(b);
      pushBlock(b);
    }
  });

  host.removeChild(m);
  return pages.filter((pg) => pg.blocks.length);
}
