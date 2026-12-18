/* The paper, in the order and shape the chosen style asks for.
   Model in, blocks out. Blocks are what both the screen and the .docx print. */

import { STYLES, sortSources, referenceRuns, citationText, noteRuns } from './styles.js';

const T = (v, extra) => ({ t: 't', v: v == null ? '' : String(v), ...extra });
const I = (v, extra) => ({ t: 'i', v: v == null ? '' : String(v), ...extra });
const B = (v, extra) => ({ t: 'b', v: v == null ? '' : String(v), ...extra });

const block = (runs, opts = {}) => ({
  runs: (Array.isArray(runs) ? runs : [runs]).filter((r) => r && r.v !== undefined && r.v !== null && String(r.v).length >= 0),
  align: opts.align || 'left',
  first: opts.first === undefined ? 0 : opts.first,
  hanging: opts.hanging || 0,
  size: opts.size || 0,
  spaceBefore: opts.spaceBefore || 0,
  keepNext: !!opts.keepNext,
  lines: opts.lines || 0,
  kind: opts.kind || 'p'
});

const fullName = (a) => [a.first, a.last].filter(Boolean).join(' ').trim();

const monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function dateLine(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || '').trim();
  return `${monthName[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

const ph = (v, fallback) => (String(v || '').trim() ? String(v).trim() : fallback);

/* ---- citations inside a paragraph ---- */
function resolveParagraph(doc, runs, notes) {
  const st = STYLES[doc.style];
  const out = [];
  const seen = new Set();
  for (const r of runs || []) {
    if (r.t !== 'c') { out.push(r); continue; }
    const src = (doc.sources || []).find((s) => s.id === r.k);
    if (!src) { out.push(T('[missing source]', { bad: true })); continue; }
    if (st.noteStyle) {
      const first = !seen.has(src.id);
      seen.add(src.id);
      notes.push(noteRuns(doc.style, src, r.loc, first));
      out.push(T(String(notes.length), { sup: true, note: notes.length - 1 }));
    } else {
      out.push(T(citationText(doc.style, src, r.loc)));
    }
  }
  return out;
}

export function layout(doc) {
  const st = STYLES[doc.style];
  const meta = doc.meta || {};
  const authors = (meta.authors || []).filter((a) => (a.last || '').trim() || (a.first || '').trim());
  const notes = [];
  const parts = [];
  const warnings = [];

  const nameBlock = (align, bold, missing) => block([T(ph(authors.map(fullName).join(', '), missing), { placeholder: !authors.length })], { align, bold });

  /* ---------- APA ---------- */
  if (doc.style === 'apa7') {
    parts.push({
      kind: 'title',
      blocks: [
        block([T('')], { lines: 3 }),
        block([B(ph(meta.title, '[title of the paper]'))], { align: 'center', placeholder: !meta.title }),
        block([T('')]),
        nameBlock('center', false, '[author]'),
        block([T(ph(meta.affiliation, '[department, university]'))], { align: 'center', placeholder: !meta.affiliation }),
        block([T('')]),
        block([T(ph(meta.course, '[course number and name]'))], { align: 'center', placeholder: !meta.course }),
        block([T(ph(meta.instructor, '[instructor]'))], { align: 'center', placeholder: !meta.instructor }),
        block([T(ph(dateLine(meta.due), '[due date]'))], { align: 'center', placeholder: !meta.due })
      ]
    });
    parts.push({
      kind: 'abstract',
      label: 'Abstract',
      blocks: [
        block([{ t: 'h', v: 'Abstract', bold: true }], { align: 'center', kind: 'h', keepNext: true }),
        block([T(ph(meta.abstract, 'The abstract goes here. One paragraph, in your own words, saying what the paper asks, how it answers, and what it finds.'))], { placeholder: !meta.abstract }),
        block([I('Keywords: '), T(ph(meta.keywords, '[two or three words]'))], { first: 0.5, placeholder: !meta.keywords })
      ]
    });
  }

  /* ---------- body ---------- */
  const bodyBlocks = [];

  if (doc.style === 'mla9') {
    bodyBlocks.push(block([T(ph(authors.map(fullName).join(', '), '[your name]'))], { placeholder: !authors.length }));
    bodyBlocks.push(block([T(ph(meta.instructor, '[instructor]'))], { placeholder: !meta.instructor }));
    bodyBlocks.push(block([T(ph(meta.course, '[course]'))], { placeholder: !meta.course }));
    bodyBlocks.push(block([T(ph(dateLine(meta.due), '[date]'))], { placeholder: !meta.due }));
    bodyBlocks.push(block([T(ph(meta.title, '[title of the paper]'))], { align: 'center', placeholder: !meta.title }));
  } else if (doc.style === 'chicago') {
    const wantTitlePage = !!meta.titlePage;
    if (wantTitlePage) {
      parts.push({
        kind: 'title',
        blocks: [
          block([T('')], { lines: 4 }),
          block([T(ph(meta.title, '[title of the paper]'))], { align: 'center', placeholder: !meta.title }),
          block([T('')], { lines: 2 }),
          nameBlock('center', false, '[author]'),
          block([T(ph(meta.course, '[course]'))], { align: 'center', placeholder: !meta.course }),
          block([T(ph(meta.instructor, '[instructor]'))], { align: 'center', placeholder: !meta.instructor }),
          block([T(ph(dateLine(meta.due), '[date]'))], { align: 'center', placeholder: !meta.due })
        ]
      });
    } else {
      bodyBlocks.push(block([T(ph(meta.title, '[title of the paper]'))], { align: 'center', placeholder: !meta.title }));
    }
  } else {
    bodyBlocks.push(block([B(ph(meta.title, '[title of the paper]'))], { align: 'center', placeholder: !meta.title }));
  }

  const sections = doc.sections || [];
  let lastLevel = 0;
  sections.forEach((sec, i) => {
    const level = Math.min(3, Math.max(1, sec.level || 1));
    if (level > lastLevel + 1 && lastLevel > 0) warnings.push(`Section ${i + 1} jumps from heading level ${lastLevel} to ${level}.`);
    lastLevel = level;
    const h = st.heading(level);
    if (String(sec.heading || '').trim()) {
      bodyBlocks.push(block([{ t: 'h', v: sec.heading.trim(), bold: !!h.bold, italic: !!h.italic }], {
        align: h.align, kind: 'h', keepNext: true, spaceBefore: 0
      }));
    }
    for (const para of sec.paras || []) {
      const runs = resolveParagraph(doc, para, notes);
      if (!runs.length || !runs.some((r) => String(r.v).trim())) continue;
      bodyBlocks.push(block(runs, { first: 0.5 }));
    }
  });
  const bodyNewPage = doc.style === 'apa7' || (doc.style === 'chicago' && !!meta.titlePage);
  parts.push({ kind: 'body', blocks: bodyBlocks, breakBefore: bodyNewPage });

  /* ---------- references ---------- */
  const sources = sortSources(doc.style, doc.sources || []);
  const cited = new Set();
  for (const sec of sections) for (const para of sec.paras || []) for (const r of para) if (r.t === 'c') cited.add(r.k);

  const refBlocks = [];
  if (sources.length) {
    refBlocks.push(block([{ t: doc.style === 'apa7' ? 'b' : 't', v: st.refsLabel }], { align: 'center', keepNext: true }));
    for (const s of sources) {
      refBlocks.push(block(referenceRuns(doc.style, s), { hanging: 0.5, kind: 'ref' }));
    }
  }
  parts.push({ kind: 'refs', label: st.refsLabel, blocks: refBlocks, breakBefore: sources.length > 0 });

  /* ---------- header ---------- */
  const surname = authors.length && authors[0].last ? authors[0].last.trim() : '';
  const header = doc.style === 'mla9' ? { kind: 'surname', text: surname } : { kind: 'page' };

  return { header, parts, footnotes: notes, warnings, sources, cited };
}

export function wordCount(doc) {
  let n = 0;
  const count = (s) => {
    const t = String(s || '').trim();
    if (!t) return 0;
    return t.split(/\s+/).length;
  };
  for (const sec of doc.sections || []) {
    n += count(sec.heading);
    for (const para of sec.paras || []) {
      for (const r of para) {
        if (r.t === 'c') n += 0;
        else n += count(r.v);
      }
    }
  }
  return n;
}
