/* Reading a document and cutting it into segments.
   A .docx is unzipped here and its own paragraphs are used; plain text is
   split at blank lines, then each paragraph at sentence ends. */

const dec = new TextDecoder('utf-8');

/* ---------------- zip reading ---------------- */

function findEOCD(b) {
  const min = Math.max(0, b.length - 66000);
  for (let i = b.length - 22; i >= min; i--) {
    if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) return i;
  }
  return -1;
}

async function inflateRaw(bytes) {
  if (typeof DecompressionStream === 'undefined') throw new Error('no-inflate');
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/* Returns a Map of path -> Uint8Array for every file in the archive. */
export async function unzip(buffer) {
  const b = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const eocd = findEOCD(b);
  if (eocd < 0) throw new Error('not-a-zip');
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const out = new Map();

  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break;
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOff = view.getUint32(p + 42, true);
    const name = dec.decode(b.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;

    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    const start = localOff + 30 + lNameLen + lExtraLen;
    const raw = b.subarray(start, start + compSize);

    if (method === 0) out.set(name, raw);
    else if (method === 8) out.set(name, await inflateRaw(raw));
  }
  return out;
}

/* ---------------- docx ---------------- */

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

export function decodeEntities(s) {
  return String(s).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, g) => {
    if (g[0] === '#') {
      const code = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENT[g.toLowerCase()] != null ? ENT[g.toLowerCase()] : m;
  });
}

/* Paragraphs of word/document.xml as [{ text, heading }]. */
export function parseDocumentXml(xml) {
  const out = [];
  const paras = String(xml).match(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g) || [];
  for (const raw of paras) {
    const styleM = raw.match(/<w:pStyle\s+w:val="([^"]+)"/);
    const style = styleM ? styleM[1] : '';
    let text = raw
      .replace(/<w:tab\s*\/>/g, '\t')
      .replace(/<w:(?:br|cr)\s*\/>/g, '\n')
      .replace(/<w:delText[\s\S]*?<\/w:delText>/g, '');
    const parts = text.match(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g) || [];
    text = parts.map((t) => decodeEntities(t.replace(/<[^>]+>/g, ''))).join('');
    text = text.replace(/\u00a0/g, ' ').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n').trim();
    if (!text) continue;
    out.push({ text, heading: /^(heading|title|subtitle|heading\d)/i.test(style) });
  }
  return out;
}

export async function readDocx(buffer) {
  const files = await unzip(buffer);
  const doc = files.get('word/document.xml');
  if (!doc) throw new Error('no-document');
  return parseDocumentXml(dec.decode(doc));
}

/* ---------------- text ---------------- */

/* Blank lines separate paragraphs. With no blank line at all, every line is a
   paragraph (a PDF paste keeps its line breaks and loses the blank ones). */
export function paragraphsFromText(text) {
  const s = String(text || '').replace(/\r\n?/g, '\n');
  const blocks = /\n[ \t]*\n/.test(s) ? s.split(/\n[ \t]*\n+/) : s.split(/\n+/);
  return blocks.map((b) => b.replace(/[ \t]+/g, ' ').replace(/\s+$/g, '').trim()).filter(Boolean);
}

const ABBR = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'no', 'nos', 'art', 'arts', 'sec', 'secs',
  'para', 'paras', 'p', 'pp', 'vol', 'vols', 'ch', 'chs', 'cf', 'eg', 'ie', 'etc', 'vs', 'inc',
  'ltd', 'co', 'corp', 'llc', 'plc', 'fig', 'figs', 'al', 'approx', 'esp', 'min', 'max', 'dept',
  'ref', 'refs', 'ed', 'eds', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept',
  'oct', 'nov', 'dec', 'us', 'uk', 'phd', 'rs', 'sgd', 'viz', 'nb', 'ps', 'cl', 'sub', 'sch',
  'resp', 'incl', 'excl', 'euro', 'eur', 'usd', 'egp', 'aed', 'gbp'
]);

const ENDERS = '.!?\u2026\u061f\u06d4';
const CLOSERS = '"\')\u201d\u2019\u00bb]';

function wordBefore(text, i) {
  let j = i - 1;
  while (j >= 0 && /[\p{L}\p{N}.]/u.test(text[j])) j--;
  return text.slice(j + 1, i);
}

function nextNonSpace(text, i) {
  let j = i;
  while (j < text.length && /\s/.test(text[j])) j++;
  return { ch: text[j] || '', at: j };
}

/* Sentence ends inside one line of text. */
function splitOne(text) {
  const out = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!ENDERS.includes(ch)) continue;

    let end = i + 1;
    while (end < text.length && CLOSERS.includes(text[end])) end++;
    const { ch: next } = nextNonSpace(text, end);

    let cut = true;
    if (ch === '.') {
      const w = wordBefore(text, i).replace(/\.+$/, '').toLowerCase();
      if (!w) cut = false;
      else if (ABBR.has(w)) cut = false;
      else if (/^\d+$/.test(w)) cut = false;
      else if (w.length === 1 && /\p{Lu}/u.test(w)) cut = false;
    }
    if (next && !/[\p{Lu}\p{N}"'\u00ab\u201c(]|\p{Script=Arabic}/u.test(next)) cut = false;

    if (cut) {
      const piece = text.slice(start, end).trim();
      if (piece) out.push(piece);
      start = end;
      i = end - 1;
    }
  }
  const tail = text.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

/* Split a paragraph at sentence ends. A line that does not end a sentence and
   is followed by a lowercase word is a soft wrap (a PDF paste), so it is joined
   back; anything else that starts a new line starts a new segment. */
export function splitSentences(para) {
  const lines = String(para || '').replace(/\r/g, '').split('\n');
  const units = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    const prev = units[units.length - 1];
    const endsClean = prev && /[.!?\u2026\u061f\u06d4"\u201d')\]]$/.test(prev);
    if (prev && !endsClean && /^[\p{Ll}\p{N}]/u.test(t)) units[units.length - 1] = prev + ' ' + t;
    else units.push(t);
  }
  const out = [];
  for (const u of units) out.push(...splitOne(u));
  return out;
}

/* Turn paragraphs into segments. */
export function segmentsFromParagraphs(paras, { sentences = true } = {}) {
  const segs = [];
  for (const p of paras) {
    const heading = p.heading;
    const pieces = sentences && !heading ? splitSentences(p.text) : [p.text];
    for (const piece of pieces) {
      const src = String(piece).trim();
      if (!src) continue;
      segs.push({ src, heading: !!heading });
    }
  }
  return segs;
}

export function segmentsFromText(text, opts) {
  return segmentsFromParagraphs(paragraphsFromText(text).map((t) => ({ text: t, heading: false })), opts);
}
