/* A real .docx for a finished translation: WordprocessingML in a zip.
   Three shapes: Arabic only, bilingual side by side (a table), bilingual
   alternating (source paragraph, then its Arabic). */

import { zip } from './zip.js';

const A4 = { w: 11906, h: 16838 };
const MARGIN = 1440;

/* Which way the two languages run in this document. Set by buildDocx from the
   language pair, so an English into Spanish file is laid out left to right and
   an English into Arabic one right to left. */
const BCP = { en: 'en-US', ar: 'ar-EG', es: 'es-ES' };
const NAME = { en: 'English', ar: 'Arabic', es: 'Spanish' };
let L = { src: 'en', tgt: 'ar', srcBidi: false, tgtBidi: true };
const TEXT_W = A4.w - MARGIN * 2; // 9026 twips

const esc = (s) => String(s == null ? '' : s)
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/* ---------------- runs and paragraphs ---------------- */

function runXml(text, o = {}) {
  const value = String(text == null ? '' : text);
  if (!value) return '';
  const rPr = ['<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Arial"/>'];
  if (o.bold) rPr.push('<w:b/>');
  if (o.italic) rPr.push('<w:i/>');
  if (o.color) rPr.push(`<w:color w:val="${o.color}"/>`);
  const size = o.size || 24;
  rPr.push(`<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`);
  if (o.bidi) rPr.push('<w:rtl/>');
  rPr.push(`<w:lang w:val="${BCP[o.lang] || (o.bidi ? BCP[L.tgt] : BCP[L.src]) || 'en-US'}" w:bidi="${BCP[L.tgt] || 'ar-EG'}"/>`);

  const lines = value.split('\n');
  const inner = lines.map((line, i) =>
    (i ? '<w:br/>' : '') + `<w:t xml:space="preserve">${esc(line)}</w:t>`
  ).join('');
  return `<w:r><w:rPr>${rPr.join('')}</w:rPr>${inner}</w:r>`;
}

function pPrXml(o = {}) {
  const p = [];
  if (o.style) p.push(`<w:pStyle w:val="${o.style}"/>`);
  if (o.keepNext) p.push('<w:keepNext/>');
  if (o.bidi) p.push('<w:bidi/>');
  p.push(`<w:spacing w:before="${o.before || 0}" w:after="${o.after == null ? 140 : o.after}" w:line="${o.line || 288}" w:lineRule="auto"/>`);
  if (o.ind) p.push(`<w:ind w:left="${o.ind}" w:right="${o.ind}"/>`);
  if (o.jc) p.push(`<w:jc w:val="${o.jc}"/>`);
  if (o.bidi) p.push('<w:rPr><w:rtl/></w:rPr>');
  return `<w:pPr>${p.join('')}</w:pPr>`;
}

function paraXml(text, o = {}) {
  return `<w:p>${pPrXml(o)}${runXml(text, { bidi: o.bidi, bold: o.bold, italic: o.italic, color: o.color, size: o.size, lang: o.lang })}</w:p>`;
}

/* ---------------- bilingual table ---------------- */

function cellXml(text, { width, bidi, bold, color, size }) {
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>`
    + paraXml(text, { bidi, jc: bidi ? 'right' : 'left', after: 0, line: 276, bold, color, size })
    + '</w:tc>';
}

function tableXml(segments) {
  const half = Math.round(TEXT_W / 2);
  const border = (side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="D9D9D9"/>`;
  const tgtHead = L.tgtBidi ? 'الترجمة (العربية)' : 'Translation (' + (NAME[L.tgt] || L.tgt) + ')';
  const head = `<w:tr><w:trPr><w:tblHeader/></w:trPr>`
    + cellXml('Source (' + (NAME[L.src] || L.src) + ')', { width: half, bidi: L.srcBidi, lang: L.src, bold: true, size: 20 })
    + cellXml(tgtHead, { width: half, bidi: L.tgtBidi, lang: L.tgt, bold: true, size: 20 })
    + '</w:tr>';
  const rows = segments.map((s) => '<w:tr>'
    + cellXml(s.src, { width: half, bidi: L.srcBidi, lang: L.src, color: '595959', size: 22 })
    + cellXml(s.tgt, { width: half, bidi: L.tgtBidi, lang: L.tgt, size: 24 })
    + '</w:tr>').join('');

  return '<w:tbl><w:tblPr>'
    + `<w:tblW w:w="${TEXT_W}" w:type="dxa"/>`
    + `<w:tblBorders>${border('top')}${border('left')}${border('bottom')}${border('right')}${border('insideH')}${border('insideV')}</w:tblBorders>`
    + '<w:tblLayout w:type="fixed"/>'
    + '<w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar>'
    + '</w:tblPr>'
    + `<w:tblGrid><w:gridCol w:w="${half}"/><w:gridCol w:w="${half}"/></w:tblGrid>`
    + head + rows
    + '</w:tbl>';
}

/* ---------------- parts ---------------- */

function documentXml({ title, segments, mode }) {
  const body = [];
  if (title) {
    body.push(paraXml(title, { style: 'Title', after: 320, bold: true, size: 30, jc: 'left' }));
  }

  if (mode === 'side') {
    body.push(tableXml(segments));
    body.push('<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>');
  } else if (mode === 'alt') {
    for (const s of segments) {
      body.push(paraXml(s.src, { after: 40, line: 264, color: '6B6B6B', size: 21, bidi: L.srcBidi, lang: L.src, jc: L.srcBidi ? 'right' : 'left' }));
      body.push(paraXml(s.tgt, { bidi: L.tgtBidi, lang: L.tgt, jc: 'both', after: 200, line: 300, size: 24, bold: !!s.heading }));
    }
  } else {
    for (const s of segments) {
      body.push(paraXml(s.tgt, {
        bidi: L.tgtBidi,
        lang: L.tgt,
        jc: s.heading ? (L.tgtBidi ? 'right' : 'left') : 'both',
        after: s.heading ? 180 : 140,
        line: 300,
        bold: !!s.heading,
        size: s.heading ? 28 : 24
      }));
    }
  }

  const sect = '<w:sectPr>'
    + `<w:pgSz w:w="${A4.w}" w:h="${A4.h}"/>`
    + `<w:pgMar w:top="${MARGIN}" w:right="${MARGIN}" w:bottom="${MARGIN}" w:left="${MARGIN}" w:header="720" w:footer="720" w:gutter="0"/>`
    + (L.tgtBidi && mode !== 'side' ? '<w:bidi/>' : '')
    + '</w:sectPr>';

  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
    + 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + `<w:body>${body.join('')}${sect}</w:body></w:document>`;
}

function stylesXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
    + '<w:docDefaults><w:rPrDefault><w:rPr>'
    + '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Arial"/>'
    + '<w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US" w:bidi="ar-EG"/>'
    + '</w:rPr></w:rPrDefault>'
    + '<w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="140" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault>'
    + '</w:docDefaults>'
    + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/>'
    + '<w:pPr><w:spacing w:before="0" w:after="320"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr></w:style>'
    + '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>'
    + '<w:pPr><w:keepNext/><w:bidi/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>'
    + '</w:styles>';
}

function settingsXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
    + '<w:defaultTabStop w:val="720"/>'
    + '<w:themeFontLang w:val="en-US" w:bidi="ar-EG"/>'
    + '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>'
    + '</w:settings>';
}

function coreXml(title) {
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
    + 'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" '
    + 'xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
    + `<dc:title>${esc(title || 'Translation')}</dc:title>`
    + '<dc:creator>Menna Ismail Abdelmoneam Elfiky</dc:creator>'
    + '<cp:lastModifiedBy>Menna Ismail Abdelmoneam Elfiky</cp:lastModifiedBy>'
    + `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>`
    + `<dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>`
    + '</cp:coreProperties>';
}

function appXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" '
    + 'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'
    + '<Application>CAT tools</Application></Properties>';
}

/* segments: [{ src, tgt, heading }] — segments with an empty target are left out. */
export function buildDocx({ title, segments, mode = 'ar', src = 'en', tgt = 'ar' }) {
  L = { src, tgt, srcBidi: src === 'ar', tgtBidi: tgt === 'ar' };
  const kept = (segments || []).filter((s) => s && String(s.tgt || '').trim());
  const doc = documentXml({ title, segments: kept, mode });

  const files = [
    {
      name: '[Content_Types].xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        + '<Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        + '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
        + '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>'
        + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
        + '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
        + '</Types>'
    },
    {
      name: '_rels/.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
        + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'
        + '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>'
        + '</Relationships>'
    },
    {
      name: 'word/_rels/document.xml.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>'
        + '</Relationships>'
    },
    { name: 'word/document.xml', data: doc },
    { name: 'word/styles.xml', data: stylesXml() },
    { name: 'word/settings.xml', data: settingsXml() },
    { name: 'docProps/core.xml', data: coreXml(title) },
    { name: 'docProps/app.xml', data: appXml() }
  ];
  return zip(files);
}

/* Plain text, with a BOM so Windows Notepad and Word read the Arabic. */
export function buildTxt({ title, segments, mode = 'ar' }) {
  const kept = (segments || []).filter((s) => s && String(s.tgt || '').trim());
  const blocks = [];
  if (title) blocks.push(title);
  if (mode === 'side' || mode === 'alt') {
    for (const s of kept) blocks.push(`${s.src}\n${s.tgt}`);
  } else {
    for (const s of kept) blocks.push(s.tgt);
  }
  return '\ufeff' + blocks.join('\n\n') + '\n';
}
