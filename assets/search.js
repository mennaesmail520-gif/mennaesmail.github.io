/* Menna Ismail — site search: one small magnifier in the head, and the panel it
   opens. The index it reads is /assets/search-index.js, written from the site
   itself, so nothing here asks a server for anything. */
(function () {
  'use strict';
  if (window.__mennaSearchOn) return;
  window.__mennaSearchOn = true;

  var INDEX = window.MENNA_SEARCH_INDEX || [];
  var esc = function (v) {
    return String(v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var escRe = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };

  var CSS = [
    '.search-open{flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;background:var(--surface);border:1px solid var(--line);border-radius:6px;color:var(--text-2);cursor:pointer;transition:border-color .25s var(--ease),color .25s var(--ease)}',
    '.search-open:hover,.search-open:focus-visible{border-color:#35353f;color:var(--text)}',
    '.search-open svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round}',
    '.site-head-in.has-search{gap:12px}',
    '.site-head-in.has-search .site-nav{gap:clamp(12px,1.5vw,18px);margin-left:auto}',
    '@media (max-width:1099px){.site-head-in.has-search .site-nav{gap:12px}.site-head-in.has-search .site-nav a{font-size:.66rem;letter-spacing:.1em}}',
    '@media (max-width:1023px){.site-head-in.has-search .site-nav .ico{display:none}}',
    '@media (max-width:999px){.site-head-in.has-search .search-open{margin-left:auto}}',
    '.search-panel{position:fixed;inset:0;z-index:90;background:var(--ground);display:flex;flex-direction:column;padding:0 var(--gutter);overflow:hidden}',
    '.search-panel[hidden]{display:none}',
    '.search-top{display:flex;align-items:center;justify-content:space-between;min-height:64px;border-bottom:1px solid var(--line)}',
    '.search-top-label{font-family:var(--font-text);font-size:.69rem;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:var(--text-3)}',
    '.search-close{background:none;border:0;padding:10px 0;cursor:pointer;color:var(--text-3);font-family:var(--font-text);font-size:.69rem;letter-spacing:.16em;text-transform:uppercase}',
    '.search-close:hover{color:var(--text)}',
    '.search-field{display:flex;align-items:center;gap:14px;width:100%;max-width:var(--shell);margin:clamp(18px,4vh,38px) auto 0;border-bottom:1px solid var(--line)}',
    '.search-field svg{width:20px;height:20px;flex:none;color:var(--text-3);fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round}',
    '.search-field input{flex:1;min-width:0;border:0;outline:0;background:none;color:var(--text);font-family:var(--font-display);font-size:clamp(1.45rem,4.2vw,2.3rem);letter-spacing:-.02em;padding:8px 0 14px;-webkit-appearance:none;appearance:none}',
    '.search-field input::-webkit-search-cancel-button{display:none}',
    '.search-field input::placeholder{color:#565362}',
    '.search-body{width:100%;max-width:var(--shell);margin:0 auto;padding:6px 0 48px;overflow:auto;flex:1}',
    '.search-group{margin:0;padding:20px 2px 6px;font-family:var(--font-text);font-size:.6rem;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:var(--text-3)}',
    '.search-hit{display:block;padding:13px 2px;border-bottom:1px solid var(--line-soft);color:var(--text);text-decoration:none}',
    '.search-hit:hover,.search-hit:focus-visible,.search-hit.is-live{color:var(--text);padding-left:8px;transition:padding .2s var(--ease),color .2s var(--ease)}',
    '.search-hit:hover .search-hit-t,.search-hit.is-live .search-hit-t{color:var(--purple-soft)}',
    '.search-hit-t{display:block;font-family:var(--font-display);font-size:1.08rem;letter-spacing:-.012em;line-height:1.2}',
    '.search-hit-m{display:block;margin-top:4px;font-family:var(--font-text);font-size:.6rem;letter-spacing:.13em;text-transform:uppercase;color:var(--text-3)}',
    '.search-hit-x{display:block;margin-top:6px;font-family:var(--font-text);font-size:.86rem;line-height:1.55;color:var(--text-2)}',
    '.search-hit mark{background:none;color:var(--purple-soft);font-weight:600}',
    '.search-note{margin:18px 2px 0;font-family:var(--font-text);font-size:.8rem;line-height:1.6;color:var(--text-3)}',
    '.search-note b{font-weight:600;color:var(--text-2)}',
    '.search-quick{list-style:none;margin:0;padding:0}',
    '.search-quick li{border-bottom:1px solid var(--line-soft)}',
    '.search-quick a{display:flex;align-items:baseline;gap:14px;padding:14px 2px;color:var(--text);text-decoration:none;font-family:var(--font-display);font-size:1.05rem}',
    '.search-quick a:hover,.search-quick a:focus-visible{color:var(--purple-soft);padding-left:8px}',
    '.search-quick span{font-family:var(--font-text);font-size:.6rem;letter-spacing:.13em;text-transform:uppercase;color:var(--text-3)}',
    '@media (max-width:600px){.search-hit-x{font-size:.82rem}}',
    '@media (max-width:560px){.search-quick a{display:block}.search-quick span{display:block;margin-top:5px}}'
  ].join('\n');

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  /* ---- scoring: every token must appear; whole words and titles weigh more ---- */
  function score(entry, tokens) {
    var hay = entry.x.toLowerCase();
    var label = entry.t.toLowerCase();
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i];
      var at = hay.indexOf(token);
      if (at === -1) return 0;
      var whole = new RegExp('(^|[^a-z\\u0600-\\u06ff])' + escRe(token)).test(hay);
      total += whole ? 120 : 14;
      total += 40 - Math.min(30, at / 40);
      if (label.indexOf(token) !== -1) total += 80;
      if (label.indexOf(token) === 0) total += 60;
      var w = entry.t.toLowerCase().split(/[^a-z\u0600-\u06ff]+/);
      for (var j = 0; j < w.length; j++) if (w[j] === token) { total += 90; break; }
    }
    return total;
  }

  function why(entry, tokens) {
    var body = entry.x;
    var low = body.toLowerCase();
    var at = -1, hit = '';
    for (var i = 0; i < tokens.length; i++) {
      var p = low.indexOf(tokens[i]);
      if (p !== -1 && (at === -1 || p < at)) { at = p; hit = tokens[i]; }
    }
    if (at === -1) return body.slice(0, 150);
    var from = Math.max(0, at - 40);
    var to = at + hit.length + 70;
    if (from > 0) { var sp = body.indexOf(' ', from); if (sp > -1 && sp < to) from = sp + 1; }
    if (to < body.length) { var sp2 = body.lastIndexOf(' ', to); if (sp2 > from) to = sp2; }
    return (from > 0 ? '\u2026 ' : '') + body.slice(from, to).replace(/\s+/g, ' ').trim() + (to < body.length ? ' \u2026' : '');
  }

  function highlight(str, tokens) {
    var live = tokens.filter(function (t) { return t.length > 1; });
    if (!live.length) return esc(str);
    var re = new RegExp('(' + live.map(escRe).join('|') + ')', 'gi');
    var out = '', last = 0, m;
    while ((m = re.exec(str))) {
      out += esc(str.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
      if (!m[0].length) re.lastIndex++;
    }
    return out + esc(str.slice(last));
  }

  function dictionaryRow(query) {
    var arabic = /[\u0600-\u06ff]/.test(query);
    var word = query.trim();
    if (!word) return null;
    return {
      t: 'Look up \u201c' + word + '\u201d in the Dictionary',
      u: '/dictionary/#/search/' + (arabic ? 'ar' : 'en') + '/' + encodeURIComponent(word),
      g: 'Dictionary',
      m: arabic ? 'Arabic into English' : 'English into Arabic',
      x: '',
      raw: true
    };
  }

  ready(function () {
    var head = document.querySelector('.site-head-in');
    if (!head) return;

    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'search-open';
    button.id = 'search-open';
    button.setAttribute('aria-label', 'Search the site');
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.6" cy="10.6" r="6.1"/><path d="M15.2 15.2 20 20"/></svg>';
    var indexBtn = document.getElementById('menu-open');
    if (indexBtn && indexBtn.parentNode === head) head.insertBefore(button, indexBtn);
    else head.appendChild(button);
    head.classList.add('has-search');

    var panel = document.createElement('div');
    panel.className = 'search-panel';
    panel.id = 'site-search';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Search the site');
    panel.innerHTML = ''
      + '<div class="search-top"><span class="search-top-label">Search</span>'
      + '<button class="search-close" type="button" id="search-close">Close</button></div>'
      + '<div class="search-field"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.6" cy="10.6" r="6.1"/><path d="M15.2 15.2 20 20"/></svg>'
      + '<input id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="A word, a pair, a lesson, a section" aria-label="Search the site"></div>'
      + '<div class="search-body" id="search-body"></div>';
    document.body.appendChild(panel);

    var input = panel.querySelector('#search-input');
    if (window.matchMedia && window.matchMedia('(max-width:560px)').matches) {
      input.placeholder = 'Search the site';
    }
    var body = panel.querySelector('#search-body');
    var closeBtn = panel.querySelector('#search-close');
    var lastFocus = null;

    var quick = [
      ['The Language Library', 'Every section of the Library', '/library/'],
      ['Confusable words', 'Twenty-six pairs', '/library/confusable-words/'],
      ['CAT Tools course', 'Seventeen lessons', '/library/cat/'],
      ['Dictionary', 'English and Arabic, both ways', '/dictionary/'],
      ['Research writing', 'APA, MLA, Chicago', '/writing/'],
      ['Curriculum vitae', 'The CV page', '/cv/']
    ];

    function emptyState() {
      body.innerHTML = '<p class="search-group">Jump to</p><ul class="search-quick">'
        + quick.map(function (q) {
          return '<li><a href="' + q[2] + '">' + esc(q[0]) + '<span>' + esc(q[1]) + '</span></a></li>';
        }).join('')
        + '</ul><p class="search-note">Type a word to search every page, every pair in <b>Confusable words</b>, every section of the <b>Library</b>, and the <b>Dictionary</b>.</p>';
    }

    function run() {
      var query = input.value.trim();
      if (!query) { emptyState(); return; }
      var tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
      var hits = [];
      for (var i = 0; i < INDEX.length; i++) {
        var s = score(INDEX[i], tokens);
        if (s > 0) hits.push({ entry: INDEX[i], s: s });
      }
      hits.sort(function (a, b) { return b.s - a.s; });
      hits = hits.slice(0, 14);

      var html = '';
      var group = '';
      hits.forEach(function (hit) {
        if (hit.entry.g !== group) {
          group = hit.entry.g;
          html += '<p class="search-group">' + esc(group) + '</p>';
        }
        html += '<a class="search-hit" href="' + hit.entry.u + '">'
          + '<span class="search-hit-t">' + highlight(hit.entry.t, tokens) + '</span>'
          + '<span class="search-hit-m">' + esc(hit.entry.m) + '</span>'
          + '<span class="search-hit-x">' + highlight(why(hit.entry, tokens), tokens) + '</span></a>';
      });

      var dict = dictionaryRow(query);
      if (dict) {
        html += '<p class="search-group">Dictionary</p><a class="search-hit" href="' + dict.u + '">'
          + '<span class="search-hit-t">' + highlight(dict.t, tokens) + '</span>'
          + '<span class="search-hit-m">' + esc(dict.m) + '</span></a>';
      }

      if (!hits.length) {
        html = '<p class="search-note">Nothing on the site matches <b>' + esc(query) + '</b>.' + (dict ? ' The Dictionary may still have the word.' : '') + '</p>' + html;
      }
      body.innerHTML = html;
    }

    function open() {
      lastFocus = document.activeElement;
      panel.hidden = false;
      document.body.style.overflow = 'hidden';
      if (!body.innerHTML) emptyState();
      input.focus();
      input.select();
    }
    function close() {
      panel.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }

    button.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    input.addEventListener('input', run);
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });

    document.addEventListener('keydown', function (e) {
      if (panel.hidden) {
        var typing = /^(input|textarea|select)$/i.test((e.target.tagName || '')) || e.target.isContentEditable;
        if (!typing && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {
          e.preventDefault();
          open();
        }
        return;
      }
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var rows = [].slice.call(body.querySelectorAll('.search-hit'));
        if (!rows.length) return;
        var at = rows.indexOf(document.activeElement);
        e.preventDefault();
        if (e.key === 'ArrowDown') rows[Math.min(rows.length - 1, at + 1)].focus();
        else rows[Math.max(0, at - 1)].focus();
        return;
      }
      if (e.key === 'Enter' && document.activeElement === input) {
        var first = body.querySelector('.search-hit');
        if (first) { e.preventDefault(); window.location.href = first.getAttribute('href'); }
      }
    });

    /* A link can carry a search: /library/confusable-words/?q=effect opens here. */
    var params = new URLSearchParams(window.location.search);
    var prefill = params.get('q');
    if (prefill && !document.querySelector('.cw-search')) {
      open();
      input.value = prefill;
      run();
    }
  });
})();
