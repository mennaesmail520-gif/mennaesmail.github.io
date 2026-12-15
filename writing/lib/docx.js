/* A real .docx: WordprocessingML in a zip, written here rather than
   renamed from HTML. Word, Pages, Google Docs and LibreOffice open it. */

import { zip } from './zip.js';
import { STYLES } from './styles.js';

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const TWIP = 1440;

function runXml(r, base = {}) {
  const v = r.v == null ? '' : String(r.v);
  if (!v) return '';
  const props = [];
  const bold = r.t === 'b' || base.bold;
  const italic = r.t === 'i' || r.t === 'bi' || base.italic;
  if (bold) props.push('<w:b/>');
  if (italic) props.push('<w:i/>');
  if (r.sup) props.push('<w:vertAlign w:val="superscript"/>');
  if (base.size) props.push(`<w:sz w:val="${base.size}"/><w:szCs w:val="${base.size}"/>`);
  const rPr = props.length ? `<w:rPr>${props.join('')}</w:rPr>` : '';
  return `<w:r>${rPr}<w:t xml:space="preserve">${esc(v)}</w:t></w:r>`;
}

function runsXml(runs, base) {
  return (runs || []).map((r) => runXml(r, base)).join('');
}

function noteRefXml(id) {
  return `<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="${id}"/></w:r>`;
}

function paraXml(b, opts = {}) {
  const pPr = [];
  if (opts.style) pPr.push(`<w:pStyle w:val="${opts.style}"/>`);
  if (b.keepNext) pPr.push('<w:keepNext/>');
  const align = b.align === 'center' ? 'center' : null;
  if (align) pPr.push(`<w:jc w:val="${align}"/>`);
  const ind = [];
  if (b.hanging) { ind.push(`w:left="${Math.round(b.hanging * TWIP)}"`, `w:hanging="${Math.round(b.hanging * TWIP)}"`); }
  else if (b.first) ind.push(`w:firstLine="${Math.round(b.first * TWIP)}"`);
  if (ind.length) pPr.push(`<w:ind ${ind.join(' ')}/>`);
  if (opts.spacing !== false) pPr.push('<w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/>');
  if (b.lines) {
    // blank spacer lines: one empty double-spaced paragraph per line
    return Array.from({ length: b.lines }, () => `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/></w:pPr></w:p>`).join('');
  }
  let body = '';
  for (const r of b.runs || []) {
    if (r.note !== undefined) body += noteRefXml(r.note + 1);
    else body += runXml(r, opts.runBase || {});
  }
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${body}</w:p>`;
}

function documentXml(doc, pages) {
  const body = [];
  pages.forEach((page, pi) => {
    if (pi > 0) body.push('<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>');
    for (const b of page.blocks) {
      const style = b.kind === 'h' ? 'Heading1' : b.kind === 'ref' ? 'Reference' : null;
      body.push(paraXml(b, { style }));
    }
  });

  const paper = doc.page === 'letter' ? { w: 12240, h: 15840 } : { w: 11906, h: 16838 };
  const sect = `<w:sectPr><w:headerReference w:type="default" r:id="rIdHeader"/><w:pgSz w:w="${paper.w}" w:h="${paper.h}"/><w:pgMar w:top="${TWIP}" w:right="${TWIP}" w:bottom="${TWIP}" w:left="${TWIP}" w:header="720" w:footer="720" w:gutter="0"/><w:pgNumType w:start="1"/></w:sectPr>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body.join('')}${sect}</w:body></w:document>`;
}

function headerXml(laid) {
  const pre = laid.header.kind === 'surname' && laid.header.text ? esc(laid.header.text) + ' ' : '';
  const field = `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:p><w:pPr><w:jc w:val="right"/><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>${pre ? `<w:r><w:t xml:space="preserve">${pre}</w:t></w:r>` : ''}${field}</w:p></w:hdr>`;
}

function footnotesXml(notes) {
  const sep = `<w:footnote w:type="separator" w:id="-1"><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:separator/></w:r></w:p></w:footnote>`;
  const cont = `<w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>`;
  const items = notes.map((runs, i) => {
    const rPr = '<w:rPr><w:vertAlign w:val="superscript"/></w:rPr>';
    return `<w:footnote w:id="${i + 1}"><w:p><w:pPr><w:pStyle w:val="FootnoteText"/><w:spacing w:before="0" w:after="0" w:line="360" w:lineRule="auto"/></w:pPr><w:r>${rPr}<w:footnoteRef/></w:r><w:r><w:t xml:space="preserve"> </w:t></w:r>${runsXml(runs, { size: 20 })}</w:p></w:footnote>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${sep}${cont}${items}</w:footnotes>`;
}

function stylesXml(doc) {
  const h1 = STYLES[doc.style].heading(1);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:jc w:val="${h1.align === 'center' ? 'center' : 'left'}"/><w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Reference"><w:name w:val="Reference"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720" w:hanging="720"/><w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="FootnoteText"><w:name w:val="footnote text"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="0" w:after="0" w:line="360" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="20"/></w:rPr></w:style>
</w:styles>`;
}

function settingsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
}

export function buildDocx(doc, laid, pages) {
  const creator = (doc.meta.authors || []).map((a) => [a.first, a.last].filter(Boolean).join(' ')).join(', ');
  const title = doc.meta.title || 'Untitled paper';
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');

  const files = [
    {
      name: '[Content_Types].xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`
    },
    {
      name: '_rels/.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`
    },
    { name: 'word/document.xml', data: documentXml(doc, pages) },
    {
      name: 'word/_rels/document.xml.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdHeader" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdFootnotes" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/></Relationships>`
    },
    { name: 'word/styles.xml', data: stylesXml(doc) },
    { name: 'word/settings.xml', data: settingsXml() },
    { name: 'word/header1.xml', data: headerXml(laid) },
    { name: 'word/footnotes.xml', data: footnotesXml(laid.footnotes || []) },
    {
      name: 'docProps/core.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:creator>${esc(creator || 'Student')}</dc:creator><cp:lastModifiedBy>${esc(creator || 'Student')}</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`
    },
    {
      name: 'docProps/app.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Menna Ismail Research Writing</Application></Properties>`
    }
  ];

  return zip(files);
}
