/* Dictionary in the browser.
   Data lives in /data/dict/ split by the first two letters of the word; a shard
   holds both the entries and the inflected forms for its prefix. A search fetches
   one shard, so a phone downloads a few kilobytes, not a dictionary.
   One entry per spelling, case-insensitive: every sense of a spelling lives under
   one entry, proper-noun meanings last, each block showing its own spelling. */
(() => {
  const app = document.getElementById('app');
  if (!app) return;
  const ROOT = '/data/dict/';
  let manifest = null;
  const shards = new Map();
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const foldEn = (s) => (s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const foldAr = (s) => (s || '').replace(/[\u064b-\u0652\u0670\u0640]/g, '').replace(/[\u0622\u0623\u0625\u0627\u0671]/g, '\u0627').replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647').trim();
  const POSNAME = {noun:'noun', verb:'verb', adj:'adjective', adv:'adverb', pron:'pronoun', prep:'preposition', conj:'conjunction', det:'determiner', num:'numeral', intj:'interjection', name:'proper noun', prefix:'prefix', suffix:'suffix', phrase:'phrase', proverb:'proverb', contraction:'contraction', article:'article', particle:'particle', symbol:'symbol', character:'character', punct:'punctuation', postp:'postposition', infix:'infix', interfix:'interfix', prep_phrase:'prepositional phrase'};
  const posName = (p) => POSNAME[p] || p;
  const cap = (f) => f.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

  const loadManifest = () => {
    if (!manifest) manifest = fetch(ROOT + 'manifest.json').then((r) => r.json()).then((d) => (manifest = d));
    return manifest;
  };
  const loadShard = (prefix) => {
    if (!shards.has(prefix)) shards.set(prefix, fetch(ROOT + 's-' + prefix + '.json').then((r) => (r.ok ? r.json() : {w:{}})));
    return shards.get(prefix);
  };
  const two = (q) => { const p = foldEn(q).slice(0, 2); return /^[a-z]{2}$/.test(p) ? p : 'zz'; };

  async function shardsFor(q) {
    await loadManifest();
    const f = foldEn(q);
    let key = two(q);
    let kids = manifest.split[key];
    if (!kids) return [key];
    for (;;) {
      const next = f.slice(0, key.length + 1);
      if (next.length <= key.length) return kids;
      if (!kids.includes(next)) return [];
      key = next;
      kids = manifest.split[key];
      if (!kids) return [key];
    }
  }
  async function collect(q) {
    const keys = await shardsFor(q);
    const parts = await Promise.all(keys.map(loadShard));
    const words = {}, forms = {};
    for (const p of parts) {
      if (p.w) for (const k of Object.keys(p.w)) words[k] = p.w[k];
      if (p.f) for (const k of Object.keys(p.f)) forms[k] = p.f[k];
    }
    return { words, forms };
  }

  function hint(e) {
    const ps = [];
    for (const b of e.f) {
      const n = posName(b.p);
      if (!ps.includes(n)) ps.push(n);
    }
    if (ps.includes('proper noun')) {
      const other = ps.find((x) => x !== 'proper noun');
      return other ? other + ', proper noun' : 'proper noun';
    }
    return ps.slice(0, 2).join(', ');
  }

  function searchBox(q) {
    return '<form class="search" id="sform"><div class="search-row">'
      + '<input class="search-input" id="q" type="search" placeholder="Search a word" autocomplete="off" spellcheck="false" aria-label="Search" value="' + esc(q || '') + '">'
      + '<select class="search-dir" id="dir"><option value="en">English &rarr; Arabic</option><option value="ar">Arabic &rarr; English</option></select>'
      + '<button class="search-go" type="submit">Search</button></div><ul class="suggest" id="sug" hidden></ul></form>';
  }

  async function renderHome() {
    await loadManifest();
    const c = manifest.counts;
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('').filter((l) => manifest.letters[l]);
    app.innerHTML = searchBox('')
      + '<p class="counts">' + c.entries.toLocaleString('en-US') + ' English headwords &middot; ' + c.senses.toLocaleString('en-US') + ' senses &middot; ' + c.forms.toLocaleString('en-US') + ' inflected forms</p>'
      + '<p class="aside">Every sense carries the field it belongs to, every word its etymology, and every entry is a page of its own: the address is in your bar, so you can link to it.</p>'
      + '<div class="letter-row">' + letters.map((l) => '<a href="#/letter/' + l + '">' + l.toUpperCase() + '<span class="sense-count">' + (manifest.letters[l] || 0).toLocaleString('en-US') + '</span></a>').join('') + '</div>';
    wire();
  }

  function renderEntry(e, formOf) {
    const blocks = e.f.map((b) => {
      const senses = b.s.map((s) => '<li>'
        + (s.f && s.f.length ? s.f.map((f) => '<span class="fld">' + esc(cap(f)) + '</span>').join('') : '')
        + (s.t && s.t.length ? s.t.map((t) => '<span class="usg">' + esc(t) + '</span>').join('') : '')
        + '<p class="gloss">' + esc(s.g) + '</p>'
        + (s.x && s.x.length ? '<ul class="examples">' + s.x.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '')
        + (s.a && s.a.length ? '<p class="ar-sense"><span class="ar-label">Arabic</span> <span class="ar-run" dir="rtl">' + s.a.map((a) => '<a class="ar" href="#/search/ar/' + encodeURIComponent(a) + '">' + esc(a) + '</a>').join(' ') + '</span></p>' : '')
        + '</li>').join('');
      return '<section class="pos"><h2 class="pos-head">' + esc(posName(b.p)) + (b.h ? ' <span class="alt-spelling">' + esc(b.h) + '</span>' : '') + (b.i && b.i.length ? ' <span class="ipa">' + esc(b.i.join('  ')) + '</span>' : '') + '</h2><ol class="senses">' + senses + '</ol></section>';
    }).join('');
    const etys = [];
    if (e.e) etys.push(e.e);
    for (const b of e.f) if (b.e && b.e !== e.e && !etys.includes(b.e)) etys.push(b.e);
    const fields = new Set();
    e.f.forEach((b) => b.s.forEach((s) => (s.f || []).forEach((f) => fields.add(f.replace(/-/g, ' ')))));
    const variants = (e.v || []).filter((x) => x !== e.w);
    app.innerHTML = '<article class="entry"><p class="crumb"><a href="#/">Dictionary</a> / ' + esc(e.w) + '</p>'
      + '<h1 class="entry-word">' + esc(e.w) + '</h1>'
      + (variants.length ? '<p class="entry-variants">Also written ' + variants.map((x) => '<b>' + esc(x) + '</b>').join(', ') + '. Every meaning below is kept, separated by part of speech and field.</p>' : '')
      + (formOf ? '<p class="form-note">An inflected form of <a href="#/word/' + encodeURIComponent(formOf) + '">' + esc(formOf) + '</a>.</p>' : '')
      + blocks
      + (etys.length ? '<div class="ety"><h2>' + (etys.length > 1 ? 'Etymologies' : 'Etymology') + '</h2>' + etys.map((t) => '<p>' + esc(t) + '</p>').join('') + '</div>' : '')
      + (fields.size ? '<p class="entry-foot">Fields in this entry: ' + esc([...fields].join(', ')) + '.</p>' : '')
      + '</article>';
    window.scrollTo(0, 0);
  }

  async function openWord(w) {
    const { words, forms } = await collect(w);
    let hit = words[w];
    if (!hit) { const k = Object.keys(words).find((x) => foldEn(x) === foldEn(w)); if (k) hit = words[k]; }
    if (hit) { renderEntry(hit, forms[w] || null); return; }
    const lemma = forms[w] || forms[Object.keys(forms).find((x) => foldEn(x) === foldEn(w)) || ''];
    if (lemma) {
      const s2 = await collect(lemma);
      const l = s2.words[lemma] || s2.words[Object.keys(s2.words).find((x) => foldEn(x) === foldEn(lemma)) || ''];
      if (l) { renderEntry(l, lemma); return; }
      app.innerHTML = '<p class="aside"><strong>' + esc(w) + '</strong> is a form of <a href="#/word/' + encodeURIComponent(lemma) + '">' + esc(lemma) + '</a>. <a href="#/">Back to the dictionary</a>.</p>';
      return;
    }
    app.innerHTML = '<p class="aside">No entry for <strong>' + esc(w) + '</strong>. <a href="#/">Back to the dictionary</a>.</p>';
  }

  async function renderSearchEn(q) {
    app.innerHTML = searchBox(q) + '<div id="res"><p class="aside">Searching&hellip;</p></div>';
    wire(q);
    const { words, forms } = await collect(q);
    const query = foldEn(q);
    const exact = [], pre = [], names = [];
    for (const w of Object.keys(words)) {
      const f = foldEn(w);
      const isName = words[w].n === 1;
      if (f === query) exact.push(w);
      else if (f.startsWith(query)) (isName ? names : pre).push(w);
    }
    const lemma = forms[q];
    const box = document.getElementById('res');
    const rows = [...exact, ...pre, ...names].slice(0, 80);
    if (!rows.length) {
      if (lemma) { box.innerHTML = '<p class="aside"><strong>' + esc(q) + '</strong> is a form of <a href="#/word/' + encodeURIComponent(lemma) + '">' + esc(lemma) + '</a>.</p>'; return; }
      box.innerHTML = '<p class="aside">No entry for <strong>' + esc(q) + '</strong>.</p>'; return;
    }
    const total = exact.length + pre.length + names.length;
    box.innerHTML = '<p class="counts">' + total.toLocaleString('en-US') + (total === 1 ? ' match' : ' matches') + (total > rows.length ? ' &middot; first ' + rows.length + ' shown' : '') + '</p>'
      + '<ul class="results">' + rows.map((w) => {
        const e = words[w];
        let ar = '';
        for (const b of e.f) for (const s of b.s) if (s.a && s.a.length) { ar = s.a[0]; break; }
        return '<li><a href="#/word/' + encodeURIComponent(w) + '">' + esc(w) + '</a>'
          + '<span class="row-meta"><span class="poshint">' + esc(hint(e)) + '</span>'
          + (e.n === 1 ? '<span class="name-tag">name</span>' : '')
          + (ar ? '<span class="ar">' + esc(ar) + '</span>' : '') + '</span></li>';
      }).join('') + '</ul>';
  }

  async function renderSearchAr(q) {
    app.innerHTML = searchBox(q) + '<div id="res"><p class="aside">Searching&hellip;</p></div>';
    wire(q);
    const dir = document.getElementById('dir'); if (dir) dir.value = 'ar';
    const data = await fetch('/data/arabic-index.json').then((r) => r.json());
    const query = foldAr(q);
    const AR_SPLIT = /[^\u0600-\u06ff]+/;
    const wanted = query.split(AR_SPLIT).filter(Boolean);
    const tiers = [[], [], []];
    for (const key of Object.keys(data)) {
      const folded = foldAr(key);
      let tier = 0;
      if (folded === query) tier = 1;
      else {
        const parts = folded.split(AR_SPLIT).filter(Boolean);
        for (let i = 0; i + wanted.length <= parts.length && !tier; i += 1) {
          let same = true;
          for (let j = 0; j < wanted.length; j += 1) if (parts[i + j] !== wanted[j]) { same = false; break; }
          if (same) tier = i === 0 ? 2 : 3;
        }
      }
      if (!tier) continue;
      for (const w of data[key]) tiers[tier - 1].push({ w, ar: key });
    }
    const seen = new Set(); const all = [];
    for (const t of tiers) for (const r of t) { const k = r.w + ' ' + r.ar; if (seen.has(k)) continue; seen.add(k); all.push(r); }
    const box = document.getElementById('res');
    if (!all.length) { box.innerHTML = '<p class="aside">No entry for <strong>' + esc(q) + '</strong>.</p>'; return; }
    const rows = all.slice(0, 80);
    box.innerHTML = '<p class="counts">' + all.length.toLocaleString('en-US') + (all.length === 1 ? ' match' : ' matches') + (all.length > rows.length ? ' &middot; first ' + rows.length + ' shown' : '') + '</p>'
      + '<ul class="results">' + rows.map((r) => '<li><a href="#/word/' + encodeURIComponent(r.w) + '">' + esc(r.w) + '</a><span class="ar">' + esc(r.ar) + '</span></li>').join('') + '</ul>';
  }

  async function renderLetter(l) {
    await loadManifest();
    const kids = Object.keys(manifest.prefixes).filter((p) => p[0] === l).sort();
    app.innerHTML = searchBox('')
      + '<p class="crumb"><a href="#/">Dictionary</a> / ' + esc(l.toUpperCase()) + '</p>'
      + '<p class="counts">' + (manifest.letters[l] || 0).toLocaleString('en-US') + ' headwords</p>'
      + '<div class="prefix-grid">' + kids.map((p) => '<a href="#/prefix/' + p + '">' + esc(p) + '<span>' + manifest.prefixes[p].toLocaleString('en-US') + '</span></a>').join('') + '</div>';
    wire();
  }

  async function renderPrefix(p) {
    await loadManifest();
    const kids = manifest.split[p] || [p];
    const parts = await Promise.all(kids.map(loadShard));
    const words = {};
    for (const part of parts) if (part.w) Object.assign(words, part.w);
    const list = Object.keys(words).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    app.innerHTML = searchBox('')
      + '<p class="crumb"><a href="#/">Dictionary</a> / <a href="#/letter/' + esc(p[0]) + '">' + esc(p[0].toUpperCase()) + '</a> / ' + esc(p) + '</p>'
      + '<p class="counts">' + list.length.toLocaleString('en-US') + ' headwords</p>'
      + '<ul class="results">' + list.map((w) => '<li><a href="#/word/' + encodeURIComponent(w) + '">' + esc(w) + '</a><span class="row-meta"><span class="poshint">' + esc(hint(words[w])) + '</span>' + (words[w].n === 1 ? '<span class="name-tag">name</span>' : '') + '</span></li>').join('') + '</ul>';
    wire();
  }

  function wire(value) {
    const form = document.getElementById('sform');
    const q = document.getElementById('q');
    const d = document.getElementById('dir');
    const sug = document.getElementById('sug');
    if (value) q.value = value;
    q.addEventListener('input', async () => {
      const v = q.value.trim();
      if (v.length < 1 || (d && d.value === 'ar')) { sug.hidden = true; return; }
      await loadManifest();
      if (manifest.split[two(v)] && v.length < 3) { sug.hidden = true; return; }
      const { words } = await collect(v);
      const query = foldEn(v);
      const rows = Object.keys(words).filter((w) => foldEn(w).startsWith(query)).slice(0, 8);
      if (!rows.length) { sug.hidden = true; return; }
      sug.innerHTML = rows.map((w) => '<li data-w="' + esc(w) + '"><span>' + esc(w) + '</span></li>').join('');
      sug.hidden = false;
    });
    sug.addEventListener('mousedown', (ev) => {
      const li = ev.target.closest('li[data-w]');
      if (li) { ev.preventDefault(); location.hash = '#/word/' + encodeURIComponent(li.dataset.w); }
    });
    q.addEventListener('blur', () => setTimeout(() => { sug.hidden = true; }, 120));
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = q.value.trim();
      if (!v) return;
      location.hash = (d && d.value === 'ar' ? '#/search/ar/' : '#/search/en/') + encodeURIComponent(v);
    });
  }

  async function route() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ''));
    let m;
    if ((m = h.match(/^\/word\/(.+)$/))) return openWord(m[1]);
    if ((m = h.match(/^\/search\/en\/(.*)$/))) return renderSearchEn(m[1]);
    if ((m = h.match(/^\/search\/ar\/(.*)$/))) return renderSearchAr(m[1]);
    if ((m = h.match(/^\/letter\/([a-z])$/))) return renderLetter(m[1]);
    if ((m = h.match(/^\/prefix\/([a-z]{2,5})$/))) return renderPrefix(m[1]);
    return renderHome();
  }
  window.addEventListener('hashchange', route);
  route();
})();
