/* The one translation memory and the one term list, shared by the CAT
   workspace and the subtitling workspace.

   Both pages read and write the same record in this browser, so a sentence
   confirmed in one is offered in the other. Everything is kept per language
   pair: English to Arabic never mixes with English to Spanish.

   Storage: localStorage under one key. Nothing is sent anywhere. */

import { buildIndex, lookup } from '../cat/lib/tm.js';

const KEY = 'mi-translate-v1';

/* The languages on offer. Adding another later means adding a line here and a
   seed list below; the rest of both tools follows the code. */
export const LANGS = [
  { code: 'en', name: 'English', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', dir: 'rtl' },
  { code: 'es', name: 'Spanish', dir: 'ltr' },
];

export const langName = (code) => (LANGS.find((l) => l.code === code) || {}).name || code;
export const dirOf = (code) => (code === 'ar' ? 'rtl' : 'ltr');
export const pairKey = (src, tgt) => src + '>' + tgt;

/* ---------------- the term lists that start her off ---------------- */

const SEED_EN_AR = [
  { from: 'agreement', to: 'اتفاقية', note: 'also عقد when the document calls itself a contract' },
  { from: 'party', to: 'طرف', note: 'plural: أطراف' },
  { from: 'parties', to: 'الأطراف', note: '' },
  { from: 'whereas', to: 'حيث أن', note: 'opens a recital' },
  { from: 'hereby', to: 'بموجب هذا', note: '' },
  { from: 'herein', to: 'في هذا الاتفاق', note: '' },
  { from: 'hereunder', to: 'بموجب هذه الاتفاقية', note: '' },
  { from: 'shall', to: 'يلتزم', note: 'an obligation, not a future tense' },
  { from: 'shall not', to: 'لا يجوز له', note: '' },
  { from: 'obligations', to: 'التزامات', note: '' },
  { from: 'breach', to: 'إخلال', note: '' },
  { from: 'damages', to: 'تعويضات', note: '' },
  { from: 'liability', to: 'مسؤولية', note: '' },
  { from: 'indemnity', to: 'تعويض', note: '' },
  { from: 'indemnify', to: 'يعوّض', note: '' },
  { from: 'termination', to: 'إنهاء', note: '' },
  { from: 'effective date', to: 'تاريخ السريان', note: '' },
  { from: 'governing law', to: 'القانون الحاكم', note: '' },
  { from: 'jurisdiction', to: 'الاختصاص القضائي', note: '' },
  { from: 'arbitration', to: 'تحكيم', note: '' },
  { from: 'confidential information', to: 'معلومات سرية', note: '' },
  { from: 'force majeure', to: 'قوة قاهرة', note: '' },
  { from: 'clause', to: 'بند', note: '' },
  { from: 'provisions', to: 'أحكام', note: '' },
  { from: 'notice', to: 'إشعار', note: '' },
  { from: 'amendment', to: 'تعديل', note: '' },
  { from: 'waiver', to: 'تنازل', note: '' },
  { from: 'consideration', to: 'المقابل', note: 'what each side gives for the other' },
  { from: 'representations and warranties', to: 'إقرارات وضمانات', note: '' },
  { from: 'entire agreement', to: 'الاتفاقية الكاملة', note: '' },
  { from: 'assignment', to: 'التنازل عن الحقوق', note: 'also حوالة' },
  { from: 'severability', to: 'قابلية الفصل', note: '' },
  { from: 'annex', to: 'ملحق', note: '' },
  { from: 'signature', to: 'توقيع', note: '' },
  { from: 'executed', to: 'أُبرم', note: 'also وُقّع when it means signed' },
  { from: 'in witness whereof', to: 'وإشهادًا على ما تقدم', note: 'the standard closing line' },
  { from: 'term', to: 'مدة', note: 'the length of the agreement; also مصطلح for a word' },
];

/* English to Spanish: the same kind of working list, written as a translator
   would keep it, with the peninsular and Latin American word where they differ. */
const SEED_EN_ES = [
  { from: 'agreement', to: 'acuerdo', note: 'contrato when the document calls itself a contract' },
  { from: 'contract', to: 'contrato', note: '' },
  { from: 'party', to: 'parte', note: 'las partes for both sides' },
  { from: 'parties', to: 'las partes', note: '' },
  { from: 'whereas', to: 'considerando', note: 'opens a recital' },
  { from: 'hereby', to: 'por el presente', note: '' },
  { from: 'herein', to: 'en el presente', note: '' },
  { from: 'hereunder', to: 'en virtud del presente', note: '' },
  { from: 'shall', to: 'deberá', note: 'an obligation, not a future tense' },
  { from: 'shall not', to: 'no podrá', note: '' },
  { from: 'obligations', to: 'obligaciones', note: '' },
  { from: 'breach', to: 'incumplimiento', note: '' },
  { from: 'damages', to: 'daños y perjuicios', note: '' },
  { from: 'liability', to: 'responsabilidad', note: '' },
  { from: 'indemnity', to: 'indemnización', note: '' },
  { from: 'indemnify', to: 'indemnizar', note: '' },
  { from: 'termination', to: 'resolución', note: 'terminación in Latin America' },
  { from: 'effective date', to: 'fecha de entrada en vigor', note: '' },
  { from: 'governing law', to: 'legislación aplicable', note: '' },
  { from: 'jurisdiction', to: 'jurisdicción', note: '' },
  { from: 'arbitration', to: 'arbitraje', note: '' },
  { from: 'confidential information', to: 'información confidencial', note: '' },
  { from: 'force majeure', to: 'fuerza mayor', note: '' },
  { from: 'clause', to: 'cláusula', note: '' },
  { from: 'provisions', to: 'disposiciones', note: '' },
  { from: 'notice', to: 'notificación', note: '' },
  { from: 'amendment', to: 'modificación', note: '' },
  { from: 'waiver', to: 'renuncia', note: '' },
  { from: 'consideration', to: 'contraprestación', note: 'what each side gives for the other' },
  { from: 'representations and warranties', to: 'manifestaciones y garantías', note: '' },
  { from: 'entire agreement', to: 'acuerdo íntegro', note: '' },
  { from: 'assignment', to: 'cesión', note: '' },
  { from: 'severability', to: 'divisibilidad', note: '' },
  { from: 'annex', to: 'anexo', note: '' },
  { from: 'signature', to: 'firma', note: '' },
  { from: 'in witness whereof', to: 'en fe de lo cual', note: 'the standard closing line' },
  { from: 'term', to: 'plazo', note: 'the length of the agreement; also término for a word' },
];

/* Arabic to English, for the times the work runs the other way. */
const SEED_AR_EN = [
  { from: 'اتفاقية', to: 'agreement', note: '' },
  { from: 'عقد', to: 'contract', note: '' },
  { from: 'طرف', to: 'party', note: '' },
  { from: 'الأطراف', to: 'the parties', note: '' },
  { from: 'حيث أن', to: 'whereas', note: '' },
  { from: 'بموجب هذا', to: 'hereby', note: '' },
  { from: 'يلتزم', to: 'shall', note: 'an obligation' },
  { from: 'لا يجوز له', to: 'shall not', note: '' },
  { from: 'التزامات', to: 'obligations', note: '' },
  { from: 'إخلال', to: 'breach', note: '' },
  { from: 'تعويضات', to: 'damages', note: '' },
  { from: 'مسؤولية', to: 'liability', note: '' },
  { from: 'تعويض', to: 'indemnity', note: '' },
  { from: 'إنهاء', to: 'termination', note: '' },
  { from: 'تاريخ السريان', to: 'effective date', note: '' },
  { from: 'القانون الحاكم', to: 'governing law', note: '' },
  { from: 'الاختصاص القضائي', to: 'jurisdiction', note: '' },
  { from: 'تحكيم', to: 'arbitration', note: '' },
  { from: 'معلومات سرية', to: 'confidential information', note: '' },
  { from: 'قوة قاهرة', to: 'force majeure', note: '' },
  { from: 'بند', to: 'clause', note: '' },
  { from: 'أحكام', to: 'provisions', note: '' },
  { from: 'إشعار', to: 'notice', note: '' },
  { from: 'تعديل', to: 'amendment', note: '' },
  { from: 'تنازل', to: 'waiver', note: '' },
  { from: 'المقابل', to: 'consideration', note: '' },
  { from: 'ملحق', to: 'annex', note: '' },
  { from: 'توقيع', to: 'signature', note: '' },
  { from: 'مدة', to: 'term', note: 'the length of an agreement' },
];

const SEEDS = {
  'en>ar': SEED_EN_AR,
  'en>es': SEED_EN_ES,
  'ar>en': SEED_AR_EN,
};

/* ---------------- the record ---------------- */

function blank() {
  return {
    version: 1,
    src: 'en',
    tgt: 'ar',
    tm: {},
    gloss: {},
    seeded: {},
    migrated: false,
  };
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function read() {
  let data = null;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
  if (!data || typeof data !== 'object') return blank();
  const out = Object.assign(blank(), data);
  if (!out.tm || typeof out.tm !== 'object') out.tm = {};
  if (!out.gloss || typeof out.gloss !== 'object') out.gloss = {};
  if (!out.seeded || typeof out.seeded !== 'object') out.seeded = {};
  if (!LANGS.some((l) => l.code === out.src)) out.src = 'en';
  if (!LANGS.some((l) => l.code === out.tgt) || out.tgt === out.src) out.tgt = out.src === 'ar' ? 'en' : 'ar';
  return out;
}

let cache = null;
let writeTimer = 0;
let pending = null;

function flush() {
  writeTimer = 0;
  if (!pending) return;
  const data = pending;
  pending = null;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* quota or private mode */ }
}

function write(data, now) {
  cache = data;
  pending = data;
  if (now) { flush(); return; }
  clearTimeout(writeTimer);
  writeTimer = setTimeout(flush, 350);
}

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function announce(what) {
  for (const fn of listeners) {
    try { fn(what); } catch (e) { /* a page's listener must not break the store */ }
  }
}

/* Another tab wrote: reload and tell this page. */
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  cache = null;
  announce('elsewhere');
});

/* ---------------- migration from the first CAT tool ---------------- */

const OLD_TM = 'mi-cat-tm-v1';
const OLD_GLOSS = 'mi-cat-gloss-v1';

function migrate() {
  const data = read();
  if (data.migrated) return data;
  let moved = 0;
  let movedTerms = 0;

  try {
    const old = JSON.parse(localStorage.getItem(OLD_TM) || 'null');
    if (Array.isArray(old) && old.length) {
      const key = 'en>ar';
      const list = data.tm[key] || [];
      for (const e of old) {
        if (!e || !e.src || !e.tgt) continue;
        if (list.some((x) => x.id === e.id)) continue;
        list.push({
          id: e.id || uid(), src: e.src, tgt: e.tgt,
          at: e.at || new Date().toISOString(), uses: e.uses || 1,
          doc: e.doc || null, from: 'cat',
        });
        moved++;
      }
      data.tm[key] = list;
    }
  } catch (e) { /* a broken old record is not worth stopping for */ }

  try {
    const old = JSON.parse(localStorage.getItem(OLD_GLOSS) || 'null');
    if (Array.isArray(old) && old.length) {
      const key = 'en>ar';
      const list = data.gloss[key] || [];
      for (const g of old) {
        if (!g) continue;
        const from = g.from != null ? g.from : g.en;
        const to = g.to != null ? g.to : g.ar;
        if (!from || !to) continue;
        if (list.some((x) => String(x.from).toLowerCase() === String(from).toLowerCase())) continue;
        list.push({ id: g.id || uid(), from, to, note: g.note || '' });
        movedTerms++;
      }
      data.gloss[key] = list;
      data.seeded[key] = true;
    }
  } catch (e) { /* same */ }

  data.migrated = true;
  if (moved || movedTerms) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }
  cache = data;
  return data;
}

/* ---------------- seeding ---------------- */

function ensureGloss(data, key) {
  if (data.seeded[key]) return data;
  const seed = SEEDS[key] || [];
  const list = data.gloss[key] || [];
  for (const t of seed) {
    if (list.some((x) => String(x.from).toLowerCase() === String(t.from).toLowerCase())) continue;
    list.push({ id: uid(), from: t.from, to: t.to, note: t.note || '' });
  }
  data.gloss[key] = list;
  data.seeded[key] = true;
  return data;
}

function load() {
  if (cache) return cache;
  let data = migrate();
  const key = pairKey(data.src, data.tgt);
  const before = JSON.stringify(data.gloss[key] || []);
  data = ensureGloss(data, key);
  if (JSON.stringify(data.gloss[key] || []) !== before) write(data);
  cache = data;
  return data;
}

/* ---------------- language pair ---------------- */

export function getPair() {
  const data = load();
  return { src: data.src, tgt: data.tgt, key: pairKey(data.src, data.tgt) };
}

export function setPair(src, tgt) {
  if (!LANGS.some((l) => l.code === src) || !LANGS.some((l) => l.code === tgt) || src === tgt) {
    return getPair();
  }
  let data = read();
  data.src = src;
  data.tgt = tgt;
  data = ensureGloss(data, pairKey(src, tgt));
  write(data, true);
  announce('pair');
  return { src, tgt, key: pairKey(src, tgt) };
}

/* ---------------- memory ---------------- */

const indexes = new Map();

export function entries(key) {
  const data = load();
  const k = key || pairKey(data.src, data.tgt);
  return data.tm[k] || [];
}

export function indexOf(key) {
  const k = key || getPair().key;
  if (!indexes.has(k)) indexes.set(k, buildIndex(entries(k)));
  return indexes.get(k);
}

export function lookupIn(key, src, opts) {
  return lookup(indexOf(key), src, opts);
}

function dropIndex(key) { indexes.delete(key); }

/* Store one finished segment. The same source written differently keeps the
   newer wording on top and is marked as replacing the older one. */
export function addSegment({ src, tgt, key, doc }) {
  const s = String(src || '').trim();
  const t = String(tgt || '').trim();
  if (!s || !t) return null;
  const k = key || getPair().key;
  const data = load();
  const list = data.tm[k] || (data.tm[k] = []);
  const norm = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();

  const same = list.find((e) => norm(e.src) === norm(s) && norm(e.tgt) === norm(t));
  if (same) {
    same.uses = (same.uses || 1) + 1;
    same.at = new Date().toISOString();
    write(data);
    dropIndex(k);
    return same;
  }
  const older = list.find((e) => norm(e.src) === norm(s));
  const entry = {
    id: uid(), src: s, tgt: t, at: new Date().toISOString(), uses: 1,
    doc: doc || null, from: 'cat',
  };
  if (older) entry.supersedes = older.id;
  list.unshift(entry);
  if (list.length > 4000) list.length = 4000;
  write(data);
  dropIndex(k);
  return entry;
}

export function removeEntry(key, id) {
  const data = load();
  const k = key || getPair().key;
  const list = data.tm[k] || [];
  const next = list.filter((e) => e.id !== id);
  if (next.length === list.length) return false;
  data.tm[k] = next;
  write(data, true);
  dropIndex(k);
  return true;
}

export function clearMemory(key) {
  const data = load();
  const k = key || getPair().key;
  data.tm[k] = [];
  write(data, true);
  dropIndex(k);
}

/* ---------------- terms ---------------- */

export function terms(key) {
  const data = load();
  const k = key || pairKey(data.src, data.tgt);
  return data.gloss[k] || [];
}

export function saveTerms(key, list) {
  const data = load();
  const k = key || getPair().key;
  data.gloss[k] = list;
  write(data);
}

export function addTerm(key) {
  const data = load();
  const k = key || getPair().key;
  const term = { id: uid(), from: '', to: '', note: '' };
  const list = data.gloss[k] || (data.gloss[k] = []);
  list.unshift(term);
  write(data);
  return term;
}

export function removeTerm(key, id) {
  const data = load();
  const k = key || getPair().key;
  data.gloss[k] = (data.gloss[k] || []).filter((t) => t.id !== id);
  write(data);
}

/* Put the starting terms back for this pair. Returns how many were added. */
export function resetTerms(key) {
  const data = load();
  const k = key || getPair().key;
  const seed = SEEDS[k] || [];
  const list = data.gloss[k] || (data.gloss[k] = []);
  let added = 0;
  for (const t of seed) {
    if (list.some((x) => String(x.from).toLowerCase() === String(t.from).toLowerCase())) continue;
    list.push({ id: uid(), from: t.from, to: t.to, note: t.note || '' });
    added++;
  }
  write(data, true);
  return added;
}

export function hasSeed(key) {
  return (SEEDS[key] || []).length > 0;
}

/* ---------------- backup ---------------- */

export function dump() {
  return JSON.stringify(load(), null, 1);
}

export function restore(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || (!data.tm && !data.gloss)) {
    throw new Error('Not a translation backup');
  }
  const clean = Object.assign(blank(), data);
  clean.migrated = true;
  write(clean, true);
  indexes.clear();
  announce('restore');
  return true;
}
