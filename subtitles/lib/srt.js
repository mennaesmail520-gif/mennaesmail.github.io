/* Subtitle reading and writing.
   Takes the files that actually arrive: BOM, CRLF, comma or dot decimals,
   missing or duplicated cue numbers, tags, multi line cues, overlaps, cues out
   of order. Nothing leaves the browser. */

const TIME = '(\\d{1,3}:\\d{2}:\\d{2}[,.]\\d{1,3}|\\d{1,2}:\\d{2}[,.]\\d{1,3})';
const ARROW = new RegExp(TIME + '\\s*-{1,2}>\\s*' + TIME);
const RLM = '\u200F';

export function tcToMs(tc) {
  const m = String(tc).trim().replace(',', '.').match(/^(?:(\d{1,3}):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?$/);
  if (!m) return null;
  const h = m[1] ? +m[1] : 0;
  const ms = m[4] ? +(m[4] + '000').slice(0, 3) : 0;
  return (h * 3600 + +m[2] * 60 + +m[3]) * 1000 + ms;
}

export function msToTc(ms, sep) {
  const v = Math.max(0, Math.round(Number(ms) || 0));
  const p = (n) => String(n).padStart(2, '0');
  return p(Math.floor(v / 3600000)) + ':' + p(Math.floor(v / 60000) % 60) + ':' +
    p(Math.floor(v / 1000) % 60) + (sep || ',') + String(v % 1000).padStart(3, '0');
}

export function cleanText(raw) {
  const lines = String(raw)
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/\{[^}]*\}/g, '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\u00A0/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s+$/, '').replace(/^\s+/, ''));
  while (lines.length && lines[0] === '') lines.shift();
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

/* A line that starts or ends with punctuation needs a right to left mark, or
   VLC and some phone players throw the full stop to the wrong end. */
const EDGE = /[\s.,!?;:…·"'«»“”‘’()\[\]{}<>\/\\|*#@&%$+=~^_–—-]/;

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function bidiLine(line) {
  let s = String(line).replace(/\s+$/, '').replace(/^\s+/, '');
  if (!s || !ARABIC.test(s)) return s;
  if (EDGE.test(s.charAt(0))) s = RLM + s;
  if (EDGE.test(s.charAt(s.length - 1))) s = s + RLM;
  return s;
}

export function bidiBlock(text) {
  return String(text).split('\n').map(bidiLine).join('\n');
}

export function cpsOf(text, ms) {
  const n = String(text || '').replace(/\s/g, '').length;
  return n / Math.max(0.2, (Number(ms) || 0) / 1000);
}

export function parseSubs(input) {
  const text = String(input || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const vtt = /^\s*WEBVTT/.test(text);
  const lines = text.split('\n');
  const cues = [];
  let i = 0;

  while (i < lines.length) {
    if (lines[i].indexOf('-->') === -1) { i++; continue; }
    const m = ARROW.exec(lines[i]);
    if (!m) { i++; continue; }

    let start = tcToMs(m[1]);
    let end = tcToMs(m[2]);
    if (start == null) start = 0;
    if (end == null || end < start) end = start + 1500;

    const body = [];
    i++;
    while (i < lines.length) {
      const L = lines[i];
      if (L.indexOf('-->') !== -1) break;
      if (L.trim() === '') {
        let j = i + 1;
        while (j < lines.length && lines[j].trim() === '') j++;
        const nextIsCue = j >= lines.length ||
          lines[j].indexOf('-->') !== -1 ||
          (j + 1 < lines.length && lines[j + 1].indexOf('-->') !== -1);
        if (nextIsCue) { i = j; break; }
        i++;
        continue;
      }
      if (/^\s*(\d+|[A-Za-z][\w .:-]*)\s*$/.test(L)) {
        let j = i + 1;
        while (j < lines.length && lines[j].trim() === '') j++;
        if (j < lines.length && lines[j].indexOf('-->') !== -1) { i = j; break; }
      }
      body.push(L);
      i++;
    }

    const src = cleanText(body.join('\n'));
    if (src) cues.push({ start, end, src });
  }

  cues.sort((a, b) => a.start - b.start || a.end - b.end);

  const out = [];
  for (const c of cues) {
    const prev = out[out.length - 1];
    if (prev && prev.start === c.start && prev.end === c.end && prev.src === c.src) continue;
    out.push(c);
  }
  return { cues: out, vtt };
}

function block(cue, index, sep, lines) {
  return (index + 1) + '\n' + msToTc(cue.start, sep) + ' --> ' + msToTc(cue.end, sep) + '\n' +
    lines.join('\n') + '\n';
}

export function toSRT(cues, bilingual) {
  return cues.map((c, i) => {
    const ar = bidiBlock(c.tgt || '');
    const lines = bilingual ? [bidiBlock(c.src || ''), ar].filter(Boolean) : [ar];
    return block(c, i, ',', lines);
  }).join('\n');
}

export function toVTT(cues) {
  return 'WEBVTT\n\n' + cues.map((c, i) => block(c, i, '.', [bidiBlock(c.tgt || '')])).join('\n');
}

function wrap(text, width) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= width) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  lines.push(cur);
  return lines;
}

const LANG_NAME = { en: 'English', ar: 'Arabic', es: 'Spanish' };

export function toTXT(cues, meta) {
  const m = meta || {};
  const srcName = LANG_NAME[m.src] || 'Source';
  const tgtName = LANG_NAME[m.tgt] || 'Translation';
  const head = ['Menna Ismail — subtitle sample'];
  if (m.name) head.push('File: ' + m.name);
  if (m.videoName) head.push('Video: ' + m.videoName);
  head.push(cues.length + ' lines, ' + srcName + ' and ' + tgtName, '', ''.padEnd(60, '-'), '');
  const a = (m.src || 'src').toUpperCase().slice(0, 3);
  const b = (m.tgt || 'tgt').toUpperCase().slice(0, 3);
  const body = cues.map((c, i) => {
    const stamp = '[' + msToTc(c.start, ',') + ' – ' + msToTc(c.end, ',') + ']';
    return (i + 1) + '  ' + stamp + '\n   ' + a + '  ' + wrap(c.src || '', 76).join('\n       ') +
      '\n   ' + b + '  ' + wrap(c.tgt || '', 76).join('\n       ') + '\n';
  });
  return head.join('\n') + body.join('\n');
}

export function readyCues(cues) {
  return cues.filter((c) => c.tgt && c.tgt.trim());
}

export function baseName(name) {
  return String(name || 'subtitles').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'subtitles';
}
