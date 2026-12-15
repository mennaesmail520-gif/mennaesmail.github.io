/* ============================================================
   The three styles, as rules rather than prose.
   Every function here is pure: give it the paper's data and it
   returns the text, in runs, that the style says to print.
   Runs are {t:'t', v:'text'} or {t:'i', v:'italic text'}.
   ============================================================ */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

export const SOURCE_TYPES = {
  book: 'Book',
  chapter: 'Chapter in an edited book',
  journal: 'Journal article',
  web: 'Web page',
  news: 'Newspaper or magazine article',
  thesis: 'Thesis or dissertation'
};

export const SOURCE_FIELDS = {
  book: [['authors', 'Author or authors', 'Surname, given names. One author per line.'], ['year', 'Year', '1954'], ['title', 'Title of the book', ''], ['edition', 'Edition (if not the first)', '2nd'], ['publisher', 'Publisher', ''], ['place', 'Place of publication', 'Used by Chicago only']],
  chapter: [['authors', 'Author of the chapter', 'One per line'], ['year', 'Year', ''], ['title', 'Title of the chapter', ''], ['container', 'Title of the book', ''], ['editors', 'Editors of the book', 'Surname, given names. One per line.'], ['pages', 'Pages of the chapter', '12–34'], ['publisher', 'Publisher', ''], ['place', 'Place of publication', 'Chicago only']],
  journal: [['authors', 'Author or authors', 'One per line'], ['year', 'Year', ''], ['title', 'Title of the article', ''], ['container', 'Name of the journal', ''], ['volume', 'Volume', ''], ['issue', 'Issue', ''], ['pages', 'Pages', '45–67'], ['doi', 'DOI or URL', 'https://doi.org/…']],
  web: [['authors', 'Author, if the page names one', 'One per line'], ['year', 'Year (or the date)', '2020-03-05'], ['title', 'Title of the page', ''], ['site', 'Name of the website', ''], ['url', 'Address', 'https://…'], ['accessed', 'Date you read it', '2026-12-16']],
  news: [['authors', 'Author or authors', 'One per line'], ['year', 'Date', '2020-03-05'], ['title', 'Title of the article', ''], ['container', 'Newspaper or magazine', ''], ['pages', 'Page, if it is a printed paper', 'A1'], ['url', 'Address, if it is online', '']],
  thesis: [['authors', 'Author', ''], ['year', 'Year', ''], ['title', 'Title of the thesis', ''], ['degree', 'Degree', "Master's thesis"], ['institution', 'University', ''], ['url', 'Archive or address, if any', '']]
};

/* ---------- names ---------- */
export function parseAuthor(line) {
  const s = String(line || '').trim().replace(/\s+/g, ' ');
  if (!s) return null;
  if (s.includes(',')) {
    const [last, ...rest] = s.split(',');
    return { last: last.trim(), first: rest.join(',').trim() };
  }
  const parts = s.split(' ');
  if (parts.length === 1) return { last: parts[0], first: '' };
  return { last: parts[parts.length - 1], first: parts.slice(0, -1).join(' ') };
}

export function parseAuthorList(text) {
  return String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map(parseAuthor)
    .filter(Boolean);
}

const initials = (first) => String(first || '')
  .split(/\s+/)
  .filter(Boolean)
  .map((w) => (/^[A-Z]\.?$/.test(w) ? w.replace(/\.?$/, '.') : w[0].toUpperCase() + '.'))
  .join(' ');

const givenNames = (first) => String(first || '').trim();

export function surname(s) {
  const a = (s.authors && s.authors[0]) || null;
  if (a) return a.last;
  return String(s.title || 'Untitled').split(/[:.]/)[0].trim();
}

export function shortTitle(s) {
  const words = String(s.title || '').replace(/[“”"]/g, '').split(/\s+/).filter(Boolean);
  return words.slice(0, 4).join(' ');
}

function apaAuthors(list) {
  const names = list.map((a) => (a.first ? `${a.last}, ${initials(a.first)}` : a.last));
  if (names.length === 1) return names[0];
  if (names.length <= 20) return names.slice(0, -1).join(', ') + ', & ' + names[names.length - 1];
  return names.slice(0, 19).join(', ') + ', … ' + names[names.length - 1];
}

function mlaAuthors(list) {
  const first = list[0].first ? `${list[0].last}, ${givenNames(list[0].first)}` : list[0].last;
  const rest = list.slice(1).map((a) => `${givenNames(a.first)} ${a.last}`.trim());
  if (rest.length === 0) return first;
  if (rest.length === 1) return `${first}, and ${rest[0]}`;
  if (rest.length === 2) return `${first}, ${rest[0]}, and ${rest[1]}`;
  return `${first}, et al.`;
}

function chiAuthors(list) {
  const first = list[0].first ? `${list[0].last}, ${givenNames(list[0].first)}` : list[0].last;
  const rest = list.slice(1).map((a) => `${givenNames(a.first)} ${a.last}`.trim());
  if (rest.length === 0) return first;
  if (rest.length === 1) return `${first}, and ${rest[0]}`;
  if (rest.length <= 9) return `${first}, ${rest.slice(0, -1).join(', ')}, and ${rest[rest.length - 1]}`;
  return `${first}, ${rest.slice(0, 6).join(', ')}, et al.`;
}

function chiNoteAuthors(list) {
  const all = list.map((a) => `${givenNames(a.first)} ${a.last}`.trim());
  if (all.length <= 3) return all.length === 1 ? all[0] : all.slice(0, -1).join(', ') + ', and ' + all[all.length - 1];
  return all[0] + ' et al.';
}

/* ---------- dates ---------- */
function splitDate(v) {
  const s = String(v || '').trim();
  const m = s.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
  if (!m) return { year: s, month: null, day: null };
  return { year: m[1], month: m[2] ? Number(m[2]) : null, day: m[3] ? Number(m[3]) : null };
}
const apaDate = (v) => {
  const d = splitDate(v);
  if (!d.year) return '';
  if (!d.month) return d.year;
  if (!d.day) return `${d.year}, ${MONTHS[d.month - 1]}`;
  return `${d.year}, ${MONTHS[d.month - 1]} ${d.day}`;
};
const mlaDate = (v) => {
  const d = splitDate(v);
  if (!d.year) return '';
  if (!d.month) return d.year;
  if (!d.day) return `${MONTHS_SHORT[d.month - 1]} ${d.year}`;
  return `${d.day} ${MONTHS_SHORT[d.month - 1]} ${d.year}`;
};
const chiDate = (v) => {
  const d = splitDate(v);
  if (!d.year) return '';
  if (!d.month) return d.year;
  if (!d.day) return `${MONTHS[d.month - 1]} ${d.year}`;
  return `${MONTHS[d.month - 1]} ${d.day}, ${d.year}`;
};

/* ---------- runs helpers ---------- */
const T = (v) => ({ t: 't', v: v == null ? '' : String(v) });
const I = (v) => ({ t: 'i', v: v == null ? '' : String(v) });
const join = (parts) => parts.filter((p) => p && p.v !== '');
const text = (runs) => runs.map((r) => r.v).join('');
function endDot(s) {
  const t = String(s || '').trim();
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : t + '.';
}
function endComma(s) {
  const t = String(s || '').trim();
  if (!t) return '';
  return /[.,;:]$/.test(t) ? t : t + ',';
}

/* ---------- reference entries ---------- */
function apaRef(s) {
  const list = s.authors || [];
  const y = apaDate(s.year);
  const head = list.length ? [T(endDot(apaAuthors(list)) + ' ')] : [];
  const year = y ? [T(`(${y}). `)] : [];
  const r = { book: () => [T(endDot(s.title) + ' '), s.edition ? T(`(${s.edition} ed.). `) : T(''), s.publisher ? T(endDot(s.publisher) + ' ') : T('')],
    chapter: () => [T(endDot(s.title) + ' In '), s.editors && s.editors.length ? T(apaAuthors(s.editors.map((e) => e)) + (s.editors.length === 1 ? ' (Ed.), ' : ' (Eds.), ')) : T(''), I((s.container || '') + ' '), s.pages ? T(`(pp. ${s.pages}). `) : T(''), s.publisher ? T(endDot(s.publisher) + ' ') : T('')],
    journal: () => [T(endDot(s.title) + ' '), I([s.container || '', s.volume].filter(Boolean).join(', ')), s.issue ? T(`(${s.issue})`) : T(''), s.pages ? T(`, ${s.pages}. `) : T('. '), s.doi ? T(link(s.doi)) : T('')],
    web: () => [I(endDot(s.title) + ' '), s.site ? T(endDot(s.site) + ' ') : T(''), s.url ? T(link(s.url)) : T('')],
    news: () => [T(endDot(s.title) + ' '), s.container ? I((s.container || '') + ' ') : T(''), s.url ? T(link(s.url)) : T('')],
    thesis: () => [I(endDot(s.title) + ' '), T(`[${s.degree || 'Thesis'}, ${s.institution || 'University'}]. `), s.url ? T(link(s.url)) : T('')]
  };
  const body = (r[s.type] || r.book)();
  return join([...head, ...year, ...body]).map((x) => ({ ...x, v: x.v }));
}

function link(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  return /^https?:\/\//.test(s) ? s : 'https://' + s;
}

function mlaRef(s) {
  const list = s.authors || [];
  const head = list.length ? [T(endDot(mlaAuthors(list)) + ' ')] : [];
  const d = mlaDate(s.year);
  const r = {
    book: () => [I(endDot(s.title) + ' '), s.edition ? T(`${s.edition} ed., `) : T(''), s.publisher ? T(endComma(s.publisher) + ' ') : T(''), d ? T(endDot(d) + ' ') : T('')],
    chapter: () => [T(`"${endDot(stripDot(s.title))}" `), I((s.container || '') + ', '), s.editors && s.editors.length ? T(`edited by ${mlaAuthors(s.editors)}, `) : T(''), s.publisher ? T(endComma(s.publisher) + ' ') : T(''), d ? T(endComma(d) + ' ') : T(''), s.pages ? T(endDot('pp. ' + s.pages) + ' ') : T('')],
    journal: () => [T(`"${endDot(stripDot(s.title))}" `), I(s.container || ''), s.volume ? T(`, vol. ${s.volume}`) : T(''), s.issue ? T(`, no. ${s.issue}`) : T(''), d ? T(`, ${d}`) : T(''), s.pages ? T(`, pp. ${s.pages}`) : T(''), T('. '), s.doi ? T(link(s.doi)) : T('')],
    web: () => [T(`"${endDot(stripDot(s.title))}" `), s.site ? I(endDot(s.site) + ' ') : T(''), d ? T(endComma(d) + ' ') : T(''), s.url ? T(link(s.url)) : T(''), s.accessed ? T('. Accessed ' + mlaDate(s.accessed)) : T('')],
    news: () => [T(`"${endDot(stripDot(s.title))}" `), s.container ? I((s.container || '') + ' ') : T(''), d ? T(endComma(d) + ' ') : T(''), s.pages ? T(endDot('p. ' + s.pages) + ' ') : T(''), s.url ? T(link(s.url)) : T('')],
    thesis: () => [I(endDot(s.title) + ' '), d ? T(endDot(d) + ' ') : T(''), s.institution ? T(endComma(s.institution) + ' ') : T(''), T(endDot(s.degree || 'Thesis') + ' ')]
  };
  const body = (r[s.type] || r.book)();
  return join([...head, ...body]);
}

function chiRef(s) {
  const list = s.authors || [];
  const head = list.length ? [T(endDot(chiAuthors(list)) + ' ')] : [];
  const d = chiDate(s.year);
  const place = s.place ? T(s.place.replace(/[:,]\s*$/, '') + ': ') : T('');
  const r = {
    book: () => [I(endDot(s.title) + ' '), s.edition ? T(`${s.edition} ed. `) : T(''), place, s.publisher ? T(endComma(s.publisher) + ' ') : T(''), d ? T(endDot(d) + ' ') : T('')],
    chapter: () => [T(`"${endDot(stripDot(s.title))}" `), T('In '), I((s.container || '') + ', '), s.editors && s.editors.length ? T(`edited by ${chiAuthors(s.editors)}, `) : T(''), s.pages ? T(`${s.pages}. `) : T(''), place, s.publisher ? T(endComma(s.publisher) + ' ') : T(''), d ? T(endDot(d) + ' ') : T('')],
    journal: () => [T(`"${endDot(stripDot(s.title))}" `), I(s.container || ''), s.volume ? T(` ${s.volume}`) : T(''), s.issue ? T(`, no. ${s.issue}`) : T(''), d ? T(` (${d})`) : T(''), s.pages ? T(`: ${s.pages}`) : T(''), T('. '), s.doi ? T(link(s.doi)) : T('')],
    web: () => [T(`"${endDot(stripDot(s.title))}" `), s.site ? T(endDot(s.site) + ' ') : T(''), s.accessed ? T(`Accessed ${chiDate(s.accessed)}. `) : T(''), s.url ? T(endDot(link(s.url)) + ' ') : T('')],
    news: () => [T(`"${endDot(stripDot(s.title))}" `), s.container ? I(s.container || '') : T(''), d ? T(`, ${d}`) : T(''), s.pages ? T(`, ${s.pages}`) : T(''), T('. '), s.url ? T(link(s.url)) : T('')],
    thesis: () => [T(`"${endDot(stripDot(s.title))}" `), T(`${s.degree || 'Thesis'}, ${s.institution || 'University'}${d ? ', ' + d : ''}. `)]
  };
  const body = (r[s.type] || r.book)();
  return join([...head, ...body]);
}

const stripDot = (s) => String(s || '').trim().replace(/\.$/, '');

/* ---------- notes (Chicago) ---------- */
function chiNote(s, loc, first) {
  const list = s.authors || [];
  const d = chiDate(s.year);
  const page = loc ? `, ${loc}` : '';
  if (!first) {
    return join([T(`${surname(s)}, `), s.type === 'book' || s.type === 'thesis' ? I(endDot(shortTitle(s))) : T(`"${stripDot(shortTitle(s))},"`), T(page + '.')]);
  }
  const who = list.length ? T(chiNoteAuthors(list) + ', ') : T('');
  const r = {
    book: () => [who, I(s.title), T(` (${[s.place, s.publisher].filter(Boolean).join(': ')}${d ? ', ' + d : ''})`), T(page + '.')],
    chapter: () => [who, T(`"${stripDot(s.title)}," `), T('in '), I(s.container || ''), s.editors && s.editors.length ? T(`, ed. ${chiNoteAuthors(s.editors)}`) : T(''), T(` (${[s.place, s.publisher].filter(Boolean).join(': ')}${d ? ', ' + d : ''})`), s.pages ? T(`, ${s.pages}`) : T(''), T(page ? ',' + page : '', ), T('.')],
    journal: () => [who, T(`"${stripDot(s.title)}," `), I(s.container || ''), s.volume ? T(` ${s.volume}`) : T(''), s.issue ? T(`, no. ${s.issue}`) : T(''), d ? T(` (${d})`) : T(''), s.pages ? T(`: ${s.pages.split(/[–-]/)[0]}`) : T(''), T('.')],
    web: () => [who, T(`"${stripDot(s.title)}," `), s.site ? T(endComma(s.site) + ' ') : T(''), s.accessed ? T(`accessed ${chiDate(s.accessed)}, `) : T(''), T(link(s.url)), T('.')],
    news: () => [who, T(`"${stripDot(s.title)}," `), s.container ? I(s.container || '') : T(''), d ? T(`, ${d}`) : T(''), T('.')],
    thesis: () => [who, T(`"${stripDot(s.title)}" `), T(`(${s.degree || 'Thesis'}, ${s.institution || 'University'}${d ? ', ' + d : ''})`), T(page + '.')]
  };
  return join((r[s.type] || r.book)());
}

/* ---------- in-text citations ---------- */
const apaLocator = (loc) => {
  const s = String(loc || '').trim();
  if (!s) return '';
  if (/^(p|pp|para|ch|chap|sec|fig|table)\.?\s/i.test(s)) return ', ' + s;
  if (/[–-]/.test(s)) return ', pp. ' + s;
  return ', p. ' + s;
};

function apaCite(s, loc) {
  const list = s.authors || [];
  const d = splitDate(s.year);
  const y = d.year || 'n.d.';
  let who;
  if (!list.length) who = `"${shortTitle(s)}"`;
  else if (list.length === 1) who = list[0].last;
  else if (list.length === 2) who = `${list[0].last} & ${list[1].last}`;
  else who = `${list[0].last} et al.`;
  return `(${who}, ${y}${apaLocator(loc)})`;
}

function mlaCite(s, loc) {
  const list = s.authors || [];
  let who;
  if (!list.length) who = `"${shortTitle(s)}"`;
  else if (list.length === 1) who = list[0].last;
  else if (list.length === 2) who = `${list[0].last} and ${list[1].last}`;
  else who = `${list[0].last} et al.`;
  const l = String(loc || '').trim();
  return `(${who}${l ? ' ' + l : ''})`;
}

/* ---------- the styles ---------- */
export const STYLES = {
  apa7: {
    id: 'apa7',
    name: 'APA 7',
    full: 'APA, 7th edition',
    desc: 'The default in most English and education departments. A title page, an abstract, and author–date citations in brackets.',
    fields: ['title', 'authors', 'affiliation', 'course', 'instructor', 'due', 'abstract', 'keywords'],
    titlePage: true,
    abstract: true,
    abstractRange: [150, 250],
    refsLabel: 'References',
    refsPage: true,
    header: (doc) => null,
    heading: (lvl) => (lvl === 1 ? { align: 'center', bold: true } : lvl === 2 ? { align: 'left', bold: true } : { align: 'left', bold: true, italic: true }),
    ref: (s) => apaRef(s),
    cite: (s, loc) => apaCite(s, loc),
    sort: (a, b) => surname(a).localeCompare(surname(b)) || String(a.year).localeCompare(String(b.year)),
    styleNote: 'Student paper: page number top right, no running head, title page with course, instructor and date.'
  },
  mla9: {
    id: 'mla9',
    name: 'MLA 9',
    full: 'MLA, 9th edition',
    desc: 'Common in literature. No title page: your name, the instructor, the course and the date sit at the top of the first page, and the page header carries your surname.',
    fields: ['title', 'authors', 'instructor', 'course', 'due'],
    titlePage: false,
    abstract: false,
    refsLabel: 'Works Cited',
    refsPage: true,
    header: (doc) => (doc.meta.authors[0] && doc.meta.authors[0].last ? doc.meta.authors[0].last + ' ' : ''),
    heading: (lvl) => (lvl === 1 ? { align: 'left', bold: true } : lvl === 2 ? { align: 'left', italic: true } : { align: 'left', italic: true }),
    ref: (s) => mlaRef(s),
    cite: (s, loc) => mlaCite(s, loc),
    sort: (a, b) => surname(a).localeCompare(surname(b)),
    styleNote: 'The header is your surname and the page number, top right. Works Cited starts on a new page.'
  },
  chicago: {
    id: 'chicago',
    name: 'Chicago',
    full: 'Chicago, 17th edition, notes and bibliography',
    desc: 'History and theology usually want this one. Citations are numbered notes at the foot of the page, with a bibliography at the end.',
    fields: ['title', 'authors', 'course', 'instructor', 'due', 'titlePage'],
    titlePage: false,
    abstract: false,
    refsLabel: 'Bibliography',
    refsPage: true,
    header: (doc) => null,
    heading: (lvl) => (lvl === 1 ? { align: 'center', bold: true } : lvl === 2 ? { align: 'left', bold: true } : { align: 'left', italic: true }),
    ref: (s) => chiRef(s),
    note: (s, loc, first) => chiNote(s, loc, first),
    noteStyle: true,
    sort: (a, b) => surname(a).localeCompare(surname(b)),
    styleNote: 'Notes and bibliography. A full note the first time a source is cited, a short note after that, and the bibliography at the end.'
  }
};

export const STYLE_LIST = [STYLES.apa7, STYLES.mla9, STYLES.chicago];

export function referenceRuns(styleId, source) {
  return STYLES[styleId].ref(source);
}

export function citationText(styleId, source, locator) {
  const st = STYLES[styleId];
  return st.cite ? st.cite(source, locator) : '';
}

export function noteRuns(styleId, source, locator, first) {
  const st = STYLES[styleId];
  return st.note ? st.note(source, locator, first) : [];
}

export function runsToText(runs) {
  return text(runs || []);
}

export function sortSources(styleId, list) {
  return [...list].sort(STYLES[styleId].sort);
}
