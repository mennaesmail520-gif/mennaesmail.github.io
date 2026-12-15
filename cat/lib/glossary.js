/* The term list: a small English–Arabic contract glossary she can edit,
   plus the matching that underlines a term in the source and offers the
   Arabic in one tap. */

export const DEFAULT_TERMS = [
  { en: 'agreement', ar: 'اتفاقية', note: 'also عقد when the document calls itself a contract' },
  { en: 'party', ar: 'طرف', note: 'plural: أطراف' },
  { en: 'parties', ar: 'الأطراف', note: '' },
  { en: 'whereas', ar: 'حيث أن', note: 'opens a recital' },
  { en: 'hereby', ar: 'بموجب هذا', note: '' },
  { en: 'herein', ar: 'في هذا الاتفاق', note: '' },
  { en: 'hereunder', ar: 'بموجب هذه الاتفاقية', note: '' },
  { en: 'shall', ar: 'يلتزم', note: 'an obligation, not a future tense' },
  { en: 'shall not', ar: 'لا يجوز له', note: '' },
  { en: 'obligations', ar: 'التزامات', note: '' },
  { en: 'breach', ar: 'إخلال', note: '' },
  { en: 'damages', ar: 'تعويضات', note: '' },
  { en: 'liability', ar: 'مسؤولية', note: '' },
  { en: 'indemnity', ar: 'تعويض', note: '' },
  { en: 'indemnify', ar: 'يعوّض', note: '' },
  { en: 'termination', ar: 'إنهاء', note: '' },
  { en: 'effective date', ar: 'تاريخ السريان', note: '' },
  { en: 'governing law', ar: 'القانون الحاكم', note: '' },
  { en: 'jurisdiction', ar: 'الاختصاص القضائي', note: '' },
  { en: 'arbitration', ar: 'تحكيم', note: '' },
  { en: 'confidential information', ar: 'معلومات سرية', note: '' },
  { en: 'force majeure', ar: 'قوة قاهرة', note: '' },
  { en: 'clause', ar: 'بند', note: '' },
  { en: 'provisions', ar: 'أحكام', note: '' },
  { en: 'notice', ar: 'إشعار', note: '' },
  { en: 'amendment', ar: 'تعديل', note: '' },
  { en: 'waiver', ar: 'تنازل', note: '' },
  { en: 'consideration', ar: 'المقابل', note: 'what each side gives for the other' },
  { en: 'representations and warranties', ar: 'إقرارات وضمانات', note: '' },
  { en: 'entire agreement', ar: 'الاتفاقية الكاملة', note: '' },
  { en: 'assignment', ar: 'التنازل عن الحقوق', note: 'also حوالة' },
  { en: 'severability', ar: 'قابلية الفصل', note: '' },
  { en: 'annex', ar: 'ملحق', note: '' },
  { en: 'signature', ar: 'توقيع', note: '' },
  { en: 'executed', ar: 'أُبرم', note: 'also وُقّع when it means signed' },
  { en: 'in witness whereof', ar: 'وإشهادًا على ما تقدم', note: 'the standard closing line' },
  { en: 'term', ar: 'مدة', note: 'the length of the agreement; also مصطلح for a word' }
];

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
  const list = (terms || []).map((t) => String(t.en || '').trim()).filter(Boolean);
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
    const k = keyOf(t.en);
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
      out += '<mark class="hit" data-term="' + escapeHtml(t.en) + '">' + escapeHtml(m[0]) + '</mark>';
      if (!seen.has(t.en)) { seen.add(t.en); hits.push(t); }
    } else {
      out += escapeHtml(m[0]);
    }
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  out += escapeHtml(src.slice(last));
  return { html: out, hits };
}

export function freshGlossary(uid) {
  return DEFAULT_TERMS.map((t) => ({ id: uid(), en: t.en, ar: t.ar, note: t.note }));
}
