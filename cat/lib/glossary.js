/* The term list, in whichever language pair is selected: the matching that
   underlines a term in the source and offers the other language in one tap.

   A term is { id, from, to, note }. "from" is written in the source language
   and "to" in the target, so the same list works for English into Arabic,
   English into Spanish or Arabic into English. */

export function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const keyOf = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

/* One alternation for the whole list, longest term first so a phrase wins
   over a word inside it. */
export function termRegex(terms) {
  const list = (terms || []).map((t) => String(t.from || '').trim()).filter(Boolean);
  if (!list.length) return null;
  const uniq = [...new Set(list)].sort((a, b) => b.length - a.length);
  const alts = uniq.map((t) => escRe(t).replace(/\\?\s+/g, '\\s+')).join('|');
  try {
    return new RegExp('(?<![\\p{L}\\p{N}])(?:' + alts + ')(?![\\p{L}\\p{N}])', 'giu');
  } catch (e) {
    return new RegExp('\\b(?:' + alts + ')\\b', 'gi');
  }
}

export function termMap(terms) {
  const m = new Map();
  for (const t of terms || []) {
    const k = keyOf(t.from);
    if (k && !m.has(k)) m.set(k, t);
  }
  return m;
}

/* Source text to safe HTML with <mark class="hit"> around terms, plus the
   distinct terms it found. */
export function highlight(text, re, map) {
  const src = String(text || '');
  const hits = [];
  if (!re) return { html: escapeHtml(src), hits };
  re.lastIndex = 0;
  let out = '';
  let last = 0;
  let m;
  const seen = new Set();
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) out += escapeHtml(src.slice(last, m.index));
    const t = map.get(keyOf(m[0]));
    if (t) {
      out += '<mark class="hit" data-from="' + escapeHtml(t.from) + '">' + escapeHtml(m[0]) + '</mark>';
      if (!seen.has(t.from)) { seen.add(t.from); hits.push(t); }
    } else {
      out += escapeHtml(m[0]);
    }
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  out += escapeHtml(src.slice(last));
  return { html: out, hits };
}
