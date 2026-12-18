/* Turning recognised speech into subtitle lines that sit where the words are.

   Everything here is arithmetic on numbers: word times in, cue times out. No
   DOM, no audio element, so the rules can be tested on their own. The old
   version of this file handed out a phrase's duration in proportion to how
   many letters each line had, which is why a line could start over a pause or
   before anyone spoke. Here a boundary is a real word boundary, moved to the
   nearest silence in the sound track. */

export const LIMITS = {
  maxChars: 42,    // one subtitle line
  maxLines: 2,     // two lines per cue
  maxCue: 7000,    // longest a cue may stay on screen
  minCue: 1000,    // shortest, so it can be read at all
  gapMs: 620,      // a silence this long ends a line even mid sentence
  lead: 60,        // in point this much before the first word
  tail: 140,       // out point this much after the last word
  minGap: 40,      // breathing room between two cues
};

const SENTENCE_END = /[.!?…]["'”’)\]]*$/;

/* Words arrive from Whisper as {text, timestamp:[start,end]} in seconds.
   Normalise to {t, s, e} in milliseconds, in order, no empties. */
export function toWords(chunks) {
  const out = [];
  for (const c of chunks || []) {
    const ts = c.timestamp || c.timestamps || [];
    const s = Number(ts[0]);
    const e = Number(ts[1]);
    const t = String(c.text || c.word || '').replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if (!isFinite(s)) continue;
    const start = Math.max(0, Math.round(s * 1000));
    const end = Math.max(start + 20, Math.round((isFinite(e) ? e : s + 0.2) * 1000));
    const prev = out[out.length - 1];
    if (prev && start < prev.e) {
      // word times can touch or overlap by a few ms; keep them ordered
      prev.e = Math.min(prev.e, Math.max(prev.s + 20, start));
    }
    out.push({ t, s: start, e: end });
  }
  return out;
}

/* Group words into phrases: a full stop ends one, and so does a real pause. */
function phrases(words, gapMs) {
  const out = [];
  let cur = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    if (prev && w.s - prev.e >= gapMs) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
    if (SENTENCE_END.test(w.t)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

/* Break one line of text into at most two display lines near the middle,
   preferring a comma or a word gap to a hard cut. */
export function wrap(text, maxChars = LIMITS.maxChars, maxLines = LIMITS.maxLines) {
  const whole = String(text || '').replace(/\s+/g, ' ').trim();
  if (whole.length <= maxChars) return whole;
  if (maxLines < 2) return whole;
  const words = whole.split(' ');
  let best = -1;
  let bestScore = Infinity;
  let at = 0;
  for (let i = 0; i < words.length - 1; i++) {
    at += words[i].length + 1;
    if (at > maxChars) break;
    const left = at - 1;
    const right = whole.length - at;
    if (right > maxChars) continue;
    // prefer a break after punctuation, and prefer two even lines
    const punct = /[,;:—–-]$/.test(words[i]) ? -14 : 0;
    const score = Math.abs(left - right) + punct;
    if (score < bestScore) { bestScore = score; best = i; }
  }
  if (best < 0) {
    // nothing fits two even lines: split at the word closest to the middle
    // rather than leave one long line on the screen
    let at2 = 0;
    let pick = 0;
    let near = Infinity;
    for (let i = 0; i < words.length - 1; i++) {
      at2 += words[i].length + 1;
      const d = Math.abs(at2 - whole.length / 2);
      if (d < near) { near = d; pick = i; }
    }
    return words.slice(0, pick + 1).join(' ') + '\n' + words.slice(pick + 1).join(' ');
  }
  return words.slice(0, best + 1).join(' ') + '\n' + words.slice(best + 1).join(' ');
}

const width = (s) => String(s).replace(/\n/g, ' ').length;

/* Cut a phrase into cues that fit the screen and the clock. Boundaries fall
   between words, never inside one, and at a comma when there is one. */
function cut(phrase, opts) {
  const L = { ...LIMITS, ...(opts || {}) };
  const cap = L.maxChars * L.maxLines - 1;   // two lines, less the joining space
  const groups = [];
  let group = [];
  const keep = () => { if (group.length) { groups.push(group); group = []; } };
  const text = (g) => g.map((w) => w.t).join(' ');
  const SOFT = /[,;:—–]$/;

  /* The best place to break a group of words: the longest pause inside it,
     with a bonus for a comma, and a preference for two halves of similar
     length. A break on a pause reads as a sentence; a break where the width
     ran out reads as a mistake. */
  const breakAt = (g) => {
    let best = -1;
    let bestScore = -Infinity;
    for (let j = 0; j < g.length - 1; j++) {
      const left = text(g.slice(0, j + 1)).length;
      const right = text(g.slice(j + 1)).length;
      if (left < 12 || right < 12) continue;
      const gap = g[j + 1].s - g[j].e;
      const punct = SOFT.test(g[j].t) ? 500 : 0;
      const score = gap + punct - Math.abs(left - right) * 0.6;
      if (score > bestScore) { bestScore = score; best = j; }
    }
    return best;
  };

  for (const w of phrase) {
    const next = group.concat(w);
    const span = w.e - next[0].s;
    if (group.length && (text(next).length > cap || span > L.maxCue)) {
      const at = breakAt(group);
      if (at > 0) {
        groups.push(group.slice(0, at + 1));
        group = group.slice(at + 1);
      } else {
        keep();
      }
    }
    group.push(w);
  }
  keep();

  // a last line holding one or two words looks wrong: borrow words from the
  // line before it, and merge the two if they then fit on one cue
  if (groups.length > 1) {
    const last = groups[groups.length - 1];
    const prev = groups[groups.length - 2];
    if (text(last).length < 16) {
      while (prev.length > 3 && text(last).length < 26) last.unshift(prev.pop());
      if (text(prev.concat(last)).length <= cap) {
        groups.pop();
        groups[groups.length - 1] = prev.concat(last);
      }
    }
  }

  return groups.map((g) => ({
    start: g[0].s,
    end: g[g.length - 1].e,
    src: wrap(text(g), L.maxChars, L.maxLines),
  }));
}

/* Word times to cues, with the lead and tail that make a line readable. */
export function cuesFromWords(chunks, opts) {
  const L = { ...LIMITS, ...(opts || {}) };
  const words = toWords(chunks);
  if (!words.length) return [];
  const out = [];
  for (const p of phrases(words, L.gapMs)) {
    for (const c of cut(p, L)) out.push(c);
  }
  return tidy(out, L);
}

/* Fallback when a browser gives only phrase times: split on punctuation and
   width, sharing the phrase's span out by the words' letters. Coarser than
   word times, but still better than one cue per recognised phrase. */
export function cuesFromSegments(chunks, opts) {
  const L = { ...LIMITS, ...(opts || {}) };
  const out = [];
  for (const c of chunks || []) {
    const ts = c.timestamp || [];
    const s = Math.round((Number(ts[0]) || 0) * 1000);
    const e = Math.round((Number(ts[1]) || (Number(ts[0]) || 0) + 2) * 1000);
    const text = String(c.text || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const words = text.split(' ').map((t) => ({ t }));
    const total = words.reduce((n, w) => n + w.t.length + 1, 0) || 1;
    const span = Math.max(400, e - s);
    let at = s;
    for (const piece of cut(words.map((w, i) => {
      const before = words.slice(0, i).reduce((n, x) => n + x.t.length + 1, 0);
      const share = ((w.t.length + 1) / total) * span;
      const ws = Math.round(s + (before / total) * span);
      return { ...w, s: ws, e: Math.round(ws + share) };
    }), L)) {
      out.push({ start: at, end: piece.end, src: piece.src });
      at = piece.end;
    }
  }
  return tidy(out, L);
}

/* No overlaps, nothing unreadably short, nothing stuck on screen for ever,
   and no line repeating the one before it. */
export function tidy(cues, opts) {
  const L = { ...LIMITS, ...(opts || {}) };
  const out = [];
  for (const c of cues) {
    const src = String(c.src || '').trim();
    if (!src) continue;
    let start = Math.max(0, Math.round(c.start));
    let end = Math.max(start + 200, Math.round(c.end));
    const prev = out[out.length - 1];
    if (prev) {
      if (start < prev.end + L.minGap) start = prev.end + L.minGap;
      if (src.replace(/\s+/g, ' ') === prev.src.replace(/\s+/g, ' ') && start - prev.end < 600) {
        prev.end = Math.max(prev.end, end);
        continue;
      }
    }
    if (end - start > L.maxCue) end = start + L.maxCue;
    if (end - start < L.minCue) end = start + L.minCue;
    out.push({ start, end, src });
  }
  return out;
}

/* ---------- the sound track's own quiet ---------- */

/* Root mean square per slice of the audio, which is what a boundary is
   snapped against. */
export function energyFrames(mono, rate, hopMs = 20) {
  const hop = Math.max(1, Math.round((rate * hopMs) / 1000));
  const n = Math.floor(mono.length / hop);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    const from = i * hop;
    for (let j = 0; j < hop; j++) {
      const v = mono[from + j];
      sum += v * v;
    }
    out[i] = Math.sqrt(sum / hop);
  }
  return out;
}

/* The level below which the track counts as quiet, measured from the track
   itself so a softly recorded film is not treated as silence throughout. */
export function quietLevel(energy) {
  if (!energy || !energy.length) return 0.004;
  const sorted = Array.from(energy).sort((a, b) => a - b);
  const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  const loud = at(0.9);
  const floor = at(0.15);
  return Math.max(0.0035, Math.min(loud * 0.18, floor + (loud - floor) * 0.12));
}

/* Move a boundary to the nearest quiet moment, so no cue starts in room tone
   or ends by cutting a word. Only moves when the quiet is close by. */
export function snap(ms, energy, hopMs, opts) {
  if (!energy || !energy.length) return ms;
  const L = { ...LIMITS, ...(opts || {}) };
  const mode = (opts && opts.mode) || 'in';
  const windowMs = (opts && opts.windowMs) || 320;
  const thr = quietLevel(energy);
  const centre = Math.round(ms / hopMs);
  const span = Math.round(windowMs / hopMs);
  let best = -1;
  let bestScore = Infinity;
  for (let i = centre - span; i <= centre + span; i++) {
    if (i < 0 || i >= energy.length) continue;
    if (energy[i] > thr) continue;
    // the nearest quiet frame, with a preference for moving an out point
    // later rather than earlier so a word is never cut
    const bias = mode === 'out' && i < centre ? 2.5 : 1;
    const score = Math.abs(i - centre) * bias;
    if (score < bestScore) { bestScore = score; best = i; }
  }
  if (best < 0) return ms;
  return mode === 'out' ? best * hopMs + L.minGap : Math.max(0, best * hopMs);
}

export function snapCues(cues, energy, hopMs = 20, opts) {
  const L = { ...LIMITS, ...(opts || {}) };
  const out = cues.map((c) => ({ ...c }));
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    const s = snap(c.start, energy, hopMs, { ...L, mode: 'in' });
    const e = snap(c.end, energy, hopMs, { ...L, mode: 'out' });
    if (s < c.end - 300) c.start = Math.round(s);
    if (e > c.start + 300) c.end = Math.round(e);
  }
  return tidy(out, L);
}

/* Reading speed, the number she judges a subtitle by. */
export function cps(text, ms) {
  const n = String(text || '').replace(/\s/g, '').length;
  return n / Math.max(0.2, (Number(ms) || 0) / 1000);
}
