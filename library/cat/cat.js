/* The CAT Tools course as a page of its own: the same content as the Library
   section, rendered from data.js, with a search box and deep links.

   Every price on this page was read on the tool's own site on 16 December 2026,
   and each lesson carries that date. Where a maker publishes no price, the
   lesson says so rather than quoting somebody else's figure. */

import { parts, intro, tools, paths } from './data.js';

const accessLabel = { free: 'Free', paid: 'Paid', freemium: 'Free version' };
const numbers = new Map(tools.map((tool, index) => [tool.id, index + 2]));

const esc = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* The short platform label beside each name, taken from the platform sentence
   itself so the two can never disagree. */
function os(tool) {
    if (tool.platform.startsWith('Browser')) return 'Browser';
    if (tool.platform.includes('macOS') && tool.platform.includes('Linux')) return 'Win, Mac, Linux';
    if (tool.platform.startsWith('Desktop')) return 'Desktop';
    return 'Windows';
}

const chips = (tool) => `<span class="cat-chips"><span class="cat-chip is-${tool.access}">${accessLabel[tool.access]}</span>`
    + `<span class="cat-chip">${esc(os(tool))}</span>`
    + (tool.subtitles ? '<span class="cat-chip is-subs">Subtitles</span>' : '')
    + '</span>';

const list = (items, cls) => `<ul class="${cls}">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
const steps = (items) => `<ol class="cat-steps">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ol>`;

function lesson(tool) {
    const n = numbers.get(tool.id) || 0;
    return `<li class="cs-lecture-item">
  <details class="cs-lecture" id="cat-${tool.id}">
    <summary class="cs-lecture-head">
      <span class="cs-lecture-n" aria-hidden="true">${String(n).padStart(2, '0')}</span>
      <span class="cs-lecture-titles">
        <h3><span class="cs-visually-hidden">Lesson ${n}: </span>${esc(tool.name)}</h3>
        <span class="cs-lecture-line">${esc(tool.line)}</span>
      </span>
      <span class="cs-lecture-open" aria-hidden="true"></span>
    </summary>
    <div class="cs-lecture-body">
      <dl class="cat-facts">
        <div class="cat-fact"><dt>Cost</dt><dd>${esc(tool.price)}</dd></div>
        <div class="cat-fact"><dt>Runs on</dt><dd>${esc(tool.platform)}</dd></div>
        <div class="cat-fact"><dt>Subtitles</dt><dd>${esc(tool.subtitleNote)}</dd></div>
      </dl>
      <div class="cat-block"><h4 class="cs-label">What it does</h4>${list(tool.what, 'cs-points')}</div>
      <p class="cat-who"><strong>Who uses it.</strong> ${esc(tool.who)}</p>
      <div class="cat-block"><h4 class="cs-label">Good at</h4>${list(tool.good, 'cs-points')}</div>
      <div class="cat-block"><h4 class="cs-label">Where it frustrates people</h4>${list(tool.bad, 'cs-points')}</div>
      <div class="cat-block"><h4 class="cs-label">First session</h4>${steps(tool.first)}</div>
      <p class="cs-source"><a href="${esc(tool.link)}" target="_blank" rel="noreferrer">${esc(tool.linkLabel)}</a><span class="cs-source-meta">${esc(tool.checked)}</span></p>
    </div>
  </details>
</li>`;
}

function page() {
    const glance = tools.map((tool) => `<li><a href="#cat-${tool.id}" data-open="${tool.id}">${esc(tool.name)}</a>${chips(tool)}</li>`).join('');
    const partBlocks = parts.map((part) => `<section class="cat-part-block">
  <h3 class="cat-part">${esc(part.title)}<span class="cat-part-line">${esc(part.line)}</span></h3>
  <ol class="cs-spine">${tools.filter((tool) => tool.part === part.id).map(lesson).join('')}</ol>
</section>`).join('');
    const choose = paths.map((path) => `<div class="cat-path">
    <h4>${esc(path.title)}</h4>
    <p class="cat-path-line">${esc(path.line)}</p>
    <ul class="cat-picks">${path.picks.map((pick) => `<li><span class="cat-pick-name">${esc(pick.name)}</span><span class="cat-pick-why">${esc(pick.why)}</span></li>`).join('')}</ul>
  </div>`).join('');

    return `<div class="cs-page cat-page">
  <p class="cat-back"><a href="/library/">&larr; Back to the Library</a></p>
  <div class="cs-intro">
    <h2>CAT Tools</h2>
    <p>Seventeen lessons: what a CAT tool actually is, then one lesson for each tool a translator here is likely to meet, then a page that helps you choose. Each lesson says what the tool does, who uses it, what it costs, where it frustrates people, and how a first session runs.</p>
    <p class="cat-note">Every price, platform and free plan below was read on the tool&rsquo;s own site on 16 December 2026, and each lesson carries that date. All of it moves: subscriptions change, free plans close, products change hands. Where a maker publishes no price, the lesson says so instead of quoting somebody else&rsquo;s figure. Prices are shown as the maker lists them, before local tax.</p>
  </div>

  <div class="cat-search">
    <div class="cat-search-field">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"></circle><path d="M10.6 10.6 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg>
      <input type="search" id="cat-search" aria-label="Search the CAT Tools lessons" placeholder="Search these lessons: a tool, a price, a format" autocomplete="off">
    </div>
    <ul class="cat-search-results" id="cat-search-results" hidden></ul>
  </div>

  <section class="cat-open">
    <ol class="cs-spine">
      <li class="cs-lecture-item">
        <details class="cs-lecture" id="cat-what" open>
          <summary class="cs-lecture-head">
            <span class="cs-lecture-n" aria-hidden="true">01</span>
            <span class="cs-lecture-titles">
              <h3>What a CAT tool is, and what it is not</h3>
              <span class="cs-lecture-line">A memory, a termbase and a set of checks, wrapped around an editor. It does not translate for you.</span>
            </span>
            <span class="cs-lecture-open" aria-hidden="true"></span>
          </summary>
          <div class="cs-lecture-body">
            ${list(intro.points, 'cs-points')}
            <div class="cs-terms"><h4 class="cs-label">Key terms</h4><ul>${intro.terms.map((term) => `<li class="cs-term"><span class="cs-term-en">${esc(term.en)}</span>${term.ar ? `<span class="cs-term-ar" lang="ar" dir="rtl">${esc(term.ar)}</span>` : ''}<p class="cs-term-def">${esc(term.def)}</p></li>`).join('')}</ul></div>
            <div class="cat-block"><h4 class="cs-label">A first project, in any of the tools below</h4>${steps(intro.steps)}</div>
          </div>
        </details>
      </li>
    </ol>
  </section>

  <section class="cat-glance">
    <h3 class="cat-part">At a glance<span class="cat-part-line">Free or paid, where it runs, and whether it does subtitles. Tap a name to open its lesson.</span></h3>
    <ul class="cat-glance-list">${glance}</ul>
  </section>

  ${partBlocks}

  <section class="cat-choose" id="cat-choose">
    <h3 class="cat-part">Which one, for you<span class="cat-part-line">Four situations, and the tool that fits each. None of this has to be bought before the first paid job.</span></h3>
    <div class="cat-paths">${choose}</div>
    <p class="cat-last">The rule that saves money: do not buy a CAT tool until a client asks for one. Every free tool here builds the same kind of memory, and a licence bought in advance is a subscription you forget to cancel.</p>
  </section>
</div>`;
}

/* ---- search: the same scoring the Library's own search uses ---- */
const entries = [
    {
        id: 'cat-what',
        label: 'What a CAT tool is, and what it is not',
        meta: 'Lesson 1 · the introduction',
        text: ['CAT tool segment translation memory termbase glossary quality checks machine translation', ...intro.points, ...intro.terms.map((term) => `${term.en} ${term.ar || ''} ${term.def}`), ...intro.steps].join(' '),
    },
    ...tools.map((tool, index) => ({
        id: `cat-${tool.id}`,
        label: `Lesson ${index + 2}: ${tool.name}`,
        meta: `CAT Tools · ${(parts.find((part) => part.id === tool.part) || {}).title || 'CAT tool'}`,
        text: [tool.name, tool.line, tool.price, tool.platform, tool.subtitleNote, tool.who, ...tool.what, ...tool.good, ...tool.bad, ...tool.first, tool.checked].join(' '),
    })),
    {
        id: 'cat-choose',
        label: 'Which one, for you',
        meta: 'Choosing a tool · four situations',
        text: ['which one for you choosing a CAT tool no money agencies subtitling in-house', ...paths.map((path) => `${path.title} ${path.line} ${path.picks.map((pick) => `${pick.name} ${pick.why}`).join(' ')}`)].join(' '),
    },
];

function search(query) {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    const scored = [];
    for (const entry of entries) {
        const hay = entry.text.toLowerCase();
        const label = entry.label.toLowerCase();
        let score = 0;
        let all = true;
        let why = '';
        for (const token of tokens) {
            const at = hay.indexOf(token);
            if (at === -1) { all = false; break; }
            const whole = new RegExp('(^|[^a-z\\u0600-\\u06ff])' + token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(hay);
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
                why = (from > 0 ? '... ' : '') + body.slice(from, to).replace(/\s+/g, ' ').trim() + (to < body.length ? ' ...' : '');
            }
        }
        if (all) scored.push({ entry, score, why });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 8);
}

/* A result opens its lesson before scrolling, so the reader lands on the lesson
   itself rather than on a closed heading. */
function open(id) {
    const node = document.getElementById(id);
    if (!node) return;
    let wrapper = node.closest('details');
    while (wrapper) {
        wrapper.open = true;
        wrapper = wrapper.parentElement ? wrapper.parentElement.closest('details') : null;
    }
    node.classList.add('is-found');
    window.setTimeout(() => node.classList.remove('is-found'), 2200);
    const land = () => node.scrollIntoView({ block: 'start', behavior: 'instant' });
    window.requestAnimationFrame(land);
    window.setTimeout(land, 140);
    if (history.replaceState) history.replaceState(null, '', `#${id}`);
}

function wire() {
    const input = document.getElementById('cat-search');
    const panel = document.getElementById('cat-search-results');

    function render() {
        const query = input.value.trim();
        if (!query) { panel.hidden = true; panel.innerHTML = ''; return; }
        const hits = search(query);
        panel.hidden = false;
        panel.innerHTML = hits.length
            ? hits.map(({ entry, why }) => `<li><button type="button" data-goto="${entry.id}"><span class="cat-search-label">${esc(entry.label)}</span><span class="cat-search-meta">${esc(entry.meta)}</span><span class="cat-search-why">${esc(why)}</span></button></li>`).join('')
            : `<li><p class="cat-search-empty">Nothing here matches “${esc(query)}”.</p></li>`;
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
        if (!event.target.closest('.cat-search')) { panel.hidden = true; }
    });

    document.querySelectorAll('[data-open]').forEach((link) => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            open(`cat-${link.getAttribute('data-open')}`);
        });
    });

    const params = new URLSearchParams(window.location.search);
    const prefill = params.get('q');
    if (prefill) { input.value = prefill; render(); }
}

document.getElementById('cat-course').innerHTML = page();
wire();

/* A lesson can be sent as a link: /library/cat/#cat-aegisub opens on that lesson. */
if (window.location.hash) {
    const id = window.location.hash.slice(1);
    if (document.getElementById(id)) open(id);
}
