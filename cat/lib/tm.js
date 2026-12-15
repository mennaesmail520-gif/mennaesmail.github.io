/* Translation memory: an index over her own confirmed segments, an exact
   lookup and a word-overlap (Dice) fuzzy lookup. */

export function normKey(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/[\u2018\u2019\u201c\u201d]/g, "'")
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function tokens(s) {
  const k = normKey(s);
  return k ? k.split(' ') : [];
}

export function dice(a, b) {
  if (!a.size || !b.size) return 0;
  let hit = 0;
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  for (const t of small) if (big.has(t)) hit++;
  return (2 * hit) / (a.size + b.size);
}

export function buildIndex(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const byKey = new Map();
  const byToken = new Map();
  list.forEach((e, i) => {
    if (!e || !e.src || !e.tgt) return;
    const key = normKey(e.src);
    if (!key) return;
    if (!byKey.has(key)) byKey.set(key, i);
    const seen = new Set();
    for (const t of new Set(tokens(e.src))) {
      if (seen.has(t)) continue;
      seen.add(t);
      let arr = byToken.get(t);
      if (!arr) { arr = []; byToken.set(t, arr); }
      if (arr.length < 500) arr.push(i);
    }
  });
  return { list, byKey, byToken };
}

export function exactMatch(index, src) {
  const i = index.byKey.get(normKey(src));
  if (i == null) return null;
  const e = index.list[i];
  return e ? { entry: e, score: 1, kind: 'exact' } : null;
}

/* Fuzzy candidates come from the rarest words the segment shares with the
   memory, so a long memory stays fast. */
export function fuzzyMatches(index, src, { min = 0.7, max = 3 } = {}) {
  const tk = tokens(src);
  if (tk.length < 2) return [];
  const set = new Set(tk);
  const rare = tk
    .filter((t) => t.length > 2)
    .map((t) => [t, (index.byToken.get(t) || []).length])
    .filter(([, n]) => n > 0)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 6);

  const candidates = new Set();
  for (const [t] of rare) for (const i of index.byToken.get(t) || []) candidates.add(i);
  if (!candidates.size) return [];

  const key = normKey(src);
  const out = [];
  for (const i of candidates) {
    const e = index.list[i];
    if (!e || !e.tgt) continue;
    const ek = normKey(e.src);
    if (!ek || ek === key) continue;
    const et = new Set(tokens(e.src));
    if (!et.size) continue;
    const lenRatio = Math.min(set.size, et.size) / Math.max(set.size, et.size);
    if (lenRatio < 0.34) continue;
    const score = dice(set, et);
    if (score < min) continue;
    out.push({ entry: e, score: Math.min(score, 0.99), kind: 'fuzzy' });
  }
  out.sort((a, b) => b.score - a.score || String(a.entry.src).length - String(b.entry.src).length);
  return out.slice(0, max);
}

/* Both kinds, best first, exact ahead of anything else. */
export function lookup(index, src, opts) {
  const exact = exactMatch(index, src);
  const fuzzy = fuzzyMatches(index, src, opts);
  return exact ? [exact, ...fuzzy] : fuzzy;
}
