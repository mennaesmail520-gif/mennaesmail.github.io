/* Confusable words as a page of the Library: the section block the Library
   build carries, in the shape the CAT Tools page already uses, with a contents
   list and deep links. Nothing here reads the network. */

import { intro, sources, parts, pairs, closing } from './data.js';

const esc = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (index) => String(index + 1).padStart(2, '0');
const numbers = new Map(pairs.map((pair, index) => [pair.id, index + 1]));

function words(pair) {
    return `<dl class="cw-words">${pair.words.map((word) => `
        <div class="cw-word">
          <dt><span class="cw-w">${esc(word.w)}</span><span class="cw-pos">${esc(word.pos)}</span></dt>
          <dd><p class="cw-mean">${esc(word.mean)}</p><p class="cw-eg">${esc(word.eg)}</p></dd>
        </div>`).join('')}
      </dl>`;
}

function entry(pair) {
    const n = numbers.get(pair.id);
    const tags = pair.sources.map((key) => `<span class="cw-tag">${esc(key)}</span>`).join('');
    return `<li class="cs-lecture-item">
  <details class="cs-lecture" id="cw-${pair.id}">
    <summary class="cs-lecture-head">
      <span class="cs-lecture-n" aria-hidden="true">${num(n - 1)}</span>
      <span class="cs-lecture-titles">
        <h3><span class="cs-visually-hidden">Pair ${n}: </span>${esc(pair.name)}</h3>
        <span class="cs-lecture-line">${esc(pair.line)}</span>
      </span>
      <span class="cs-lecture-open" aria-hidden="true"></span>
    </summary>
    <div class="cs-lecture-body">
      ${words(pair)}
      <p class="cw-trap"><span class="cw-trap-t">The trap</span>${esc(pair.trap)}</p>
      <p class="cw-src"><span class="cw-src-label">Rests on</span>${tags}</p>
    </div>
  </details>
</li>`;
}

function sourceCard(source) {
    return `<article class="cw-card">
      <p class="cw-card-eyebrow">${esc(source.kind)} &middot; ${esc(source.key)}</p>
      <h4>${esc(source.title)}</h4>
      <p class="cw-by">${esc(source.by)}</p>
      <p class="cw-good">${esc(source.good)}</p>
      <p class="cw-card-note">${esc(source.note)}</p>
      <a href="${esc(source.link)}" target="_blank" rel="noreferrer">${esc(source.linkLabel)}</a>
    </article>`;
}

function page() {
    const cards = sources.map(sourceCard).join('');
    const contents = parts.map((part) => `<p class="cw-contents-part">${esc(part.title)}</p>
    <ul class="cw-contents">${pairs.filter((pair) => pair.part === part.id).map((pair) => `<li><span class="cw-contents-n">${num(numbers.get(pair.id) - 1)}</span><a href="#cw-${pair.id}" data-open="${pair.id}">${esc(pair.name)}</a></li>`).join('')}</ul>`).join('');
    const blocks = parts.map((part) => `<section class="cw-block">
  <h3 class="cw-part">${esc(part.title)}<span class="cw-part-line">${esc(part.line)}</span></h3>
  <ol class="cs-spine">${pairs.filter((pair) => pair.part === part.id).map(entry).join('')}</ol>
</section>`).join('');

    return `<div class="cs-page cw-page">
  <p class="cw-back"><a href="/library/">&larr; Back to the Library</a></p>

  <div class="cs-intro">
    <h2>${esc(intro.title)}</h2>
    ${intro.lines.map((line) => `<p>${esc(line)}</p>`).join('')}
    <p class="cw-note">${esc(intro.note)}</p>
  </div>

  <div class="cw-search">
    <div class="cw-search-field">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"></circle><path d="M10.6 10.6 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg>
      <input type="search" id="cw-search" aria-label="Search the confusable pairs" placeholder="Search the pairs: a word, a meaning, a trap" autocomplete="off">
    </div>
    <ul class="cw-search-results" id="cw-search-results" hidden></ul>
  </div>

  <section class="cw-block" id="cw-sources">
    <h3 class="cw-part">Where the explanations come from<span class="cw-part-line">Three sources she brought to the Library, cited with the page each one publishes on. ${esc(intro.legend)}</span></h3>
    <div class="cw-sources">${cards}</div>
  </section>

  <section class="cw-block" id="cw-contents">
    <h3 class="cw-part">At a glance<span class="cw-part-line">Every pair on the page. Tap one to open it.</span></h3>
    ${contents}
  </section>

  ${blocks}

  <section class="cw-block" id="cw-closing">
    <h3 class="cw-part">${esc(closing.title)}</h3>
    ${closing.lines.map((line) => `<p class="cw-close">${esc(line)}</p>`).join('')}
  </section>
</div>`;
}

document.getElementById('confusable-words').innerHTML = page();

/* A pair can be sent as a link: /library/confusable-words/#cw-lay-lie opens it. */
function open(id) {
    const node = document.getElementById(id);
    if (!node) return;
    if (node.tagName === 'DETAILS') node.open = true;
    const land = () => node.scrollIntoView({ block: 'start', behavior: 'instant' });
    window.requestAnimationFrame(land);
    window.setTimeout(land, 140);
    if (history.replaceState) history.replaceState(null, '', `#${id}`);
}

document.querySelectorAll('[data-open]').forEach((link) => {
    link.addEventListener('click', (event) => {
        event.preventDefault();
        open(`cw-${link.getAttribute('data-open')}`);
    });
});

if (window.location.hash) {
    const id = window.location.hash.slice(1);
    if (document.getElementById(id)) open(id);
}

/* ---- search: the same shape as the CAT Tools page, over these pairs ---- */
const escRe = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const searchEntries = pairs.map((pair) => ({
    id: `cw-${pair.id}`,
    label: pair.name,
    meta: `Pair ${num(numbers.get(pair.id) - 1)} \u00b7 ${pair.words.map((word) => word.w).join(' / ')}`,
    text: [
        pair.name,
        pair.line,
        ...pair.words.map((word) => `${word.w} ${word.pos} ${word.mean} ${word.eg}`),
        pair.trap,
    ].join(' '),
}));

function searchPairs(query) {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    const scored = [];
    for (const entry of searchEntries) {
        const hay = entry.text.toLowerCase();
        const label = entry.label.toLowerCase();
        let score = 0;
        let all = true;
        let why = '';
        for (const token of tokens) {
            const at = hay.indexOf(token);
            if (at === -1) { all = false; break; }
            const whole = new RegExp('(^|[^a-z])' + escRe(token), 'i').test(hay);
            score += whole ? 120 : 12;
            score += 40 - Math.min(30, at / 40);
            if (label.includes(token)) score += 60;
            if (label.startsWith(token)) score += 40;
            if (!why) {
                const body = entry.text;
                let from = Math.max(0, at - 45);
                let to = at + token.length + 55;
                if (from > 0) { const sp = body.indexOf(' ', from); if (sp > -1 && sp < to) from = sp + 1; }
                if (to < body.length) { const sp = body.lastIndexOf(' ', to); if (sp > from) to = sp; }
                why = (from > 0 ? '\u2026 ' : '') + body.slice(from, to).replace(/\s+/g, ' ').trim() + (to < body.length ? ' \u2026' : '');
            }
        }
        if (all) scored.push({ entry, score, why });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 8);
}

function wireSearch() {
    const input = document.getElementById('cw-search');
    const panel = document.getElementById('cw-search-results');
    if (!input || !panel) return;

    function render() {
        const query = input.value.trim();
        if (!query) { panel.hidden = true; panel.innerHTML = ''; return; }
        const hits = searchPairs(query);
        panel.hidden = false;
        panel.innerHTML = hits.length
            ? hits.map(({ entry, why }) => `<li><button type="button" data-goto="${entry.id}"><span class="cw-search-label">${esc(entry.label)}</span><span class="cw-search-meta">${esc(entry.meta)}</span><span class="cw-search-why">${esc(why)}</span></button></li>`).join('')
            : `<li><p class="cw-search-empty">Nothing here matches \u201c${esc(query)}\u201d. Twenty-six pairs are on this page: try one of the two words.</p></li>`;
    }

    input.addEventListener('input', render);
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') { input.value = ''; render(); return; }
        if (event.key !== 'Enter') return;
        const first = panel.querySelector('[data-goto]');
        if (!first) return;
        event.preventDefault();
        open(first.getAttribute('data-goto'));
        panel.hidden = true;
    });
    panel.addEventListener('click', (event) => {
        const button = event.target.closest('[data-goto]');
        if (!button) return;
        open(button.getAttribute('data-goto'));
        panel.hidden = true;
    });
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.cw-search')) { panel.hidden = true; }
    });

    const params = new URLSearchParams(window.location.search);
    const prefill = params.get('q');
    if (prefill) { input.value = prefill; render(); }
}

wireSearch();
