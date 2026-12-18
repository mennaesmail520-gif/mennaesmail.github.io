/* Blocks to the page: the same block objects feed the screen and the .docx. */

const css = (el, map) => { for (const k in map) if (map[k] !== null && map[k] !== undefined) el.style[k] = map[k]; };

export function runsEl(runs, opts = {}) {
  const frag = document.createDocumentFragment();
  for (const r of runs || []) {
    const v = r.v == null ? '' : String(r.v);
    if (!v) continue;
    let node;
    if (r.sup) {
      node = document.createElement('sup');
      node.textContent = v;
    } else if (r.placeholder) {
      node = document.createElement('span');
      node.className = 'ph';
      node.textContent = v;
      node.style.color = '#a8a29a';
    } else if (r.bad) {
      node = document.createElement('span');
      node.style.color = '#b3261e';
      node.textContent = v;
    } else if (r.t === 'i' || r.t === 'bi' || r.t === 'h') {
      node = document.createElement(r.t === 'h' ? 'span' : 'em');
      node.textContent = v;
    } else if (r.t === 'b') {
      node = document.createElement('strong');
      node.textContent = v;
    } else {
      node = document.createTextNode(v);
    }
    frag.appendChild(node);
  }
  if (opts.trimEnd) {
    // keep trailing spaces out of the visual line but leave the text intact
  }
  return frag;
}

export function blockEl(b, styleId) {
  const p = document.createElement('p');
  p.className = 'b';
  const align = b.align === 'center' ? 'center' : 'left';
  css(p, { textAlign: align, margin: '0', textIndent: '0' });
  if (b.kind === 'h') {
    const r0 = b.runs && b.runs[0];
    if (r0 && r0.bold) p.style.fontWeight = '700';
    if (r0 && r0.italic) p.style.fontStyle = 'italic';
  }
  if (b.lines) {
    p.style.height = b.lines * 2 + 'em';
    p.style.lineHeight = '1';
    p.appendChild(document.createTextNode('\u00a0'));
    return p;
  }
  if (b.hanging) {
    p.style.marginLeft = b.hanging + 'in';
    p.style.textIndent = '-' + b.hanging + 'in';
    p.className = 'b ref';
  } else if (b.first) {
    p.style.textIndent = b.first + 'in';
  }
  if (b.size) p.style.fontSize = b.size + 'pt';
  if (b.keepNext) p.style.breakAfter = 'avoid';
  p.appendChild(runsEl(b.runs));
  return p;
}

export function noteEl(runs, n) {
  const p = document.createElement('p');
  p.className = 'note';
  p.style.margin = '0';
  p.style.textIndent = '-0.2in';
  p.style.marginLeft = '0.2in';
  const sup = document.createElement('sup');
  sup.textContent = String(n);
  p.appendChild(sup);
  p.appendChild(document.createTextNode(' '));
  p.appendChild(runsEl(runs));
  return p;
}

export function pageEl(page, doc) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet sheet--page';
  sheet.dataset.paper = doc.page === 'letter' ? 'letter' : 'a4';
  sheet.dataset.page = String(page.number);
  if (page.header && page.header.text !== null) {
    const head = document.createElement('div');
    head.className = 'run-head';
    head.textContent = (page.header.text || '') + (page.header.text ? ' ' : '') + page.number;
    sheet.appendChild(head);
  }
  const content = document.createElement('div');
  content.className = 'sheet-content';
  for (const b of page.blocks) content.appendChild(blockEl(b, doc.style));
  if (page.notes && page.notes.length) {
    const notes = document.createElement('div');
    notes.className = 'sheet-notes';
    notes.style.marginTop = '0.35in';
    notes.style.borderTop = '1px solid #111';
    notes.style.paddingTop = '6px';
    for (const n of page.notes) notes.appendChild(noteEl(n.runs, n.n));
    content.appendChild(notes);
  }
  sheet.appendChild(content);
  return sheet;
}
