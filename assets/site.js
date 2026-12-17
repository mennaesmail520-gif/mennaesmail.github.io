/* Menna Ismail — shell behaviour: sticky head, index overlay, reveal, section marker. */
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  /* sticky hairline under the header once the page moves */
  const head = document.querySelector('.site-head');
  if (head) {
    const onScroll = () => head.classList.toggle('is-stuck', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* index overlay on small screens */
  const open = document.getElementById('menu-open');
  const close = document.getElementById('menu-close');
  const panel = document.getElementById('site-index');
  if (open && close && panel) {
    let lastFocus = null;
    const show = () => {
      lastFocus = document.activeElement;
      panel.hidden = false;
      open.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      close.focus();
    };
    const hide = () => {
      panel.hidden = true;
      open.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };
    open.addEventListener('click', show);
    close.addEventListener('click', hide);
    panel.addEventListener('click', (e) => { if (e.target.closest('a')) hide(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panel.hidden) hide();
      if (e.key === 'Tab' && !panel.hidden) {
        const f = panel.querySelectorAll('a, button');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('resize', () => { if (window.innerWidth >= 860 && !panel.hidden) hide(); });
  }

  /* quiet reveal as sections come up */
  const reveal = [...document.querySelectorAll('.reveal')];
  if ('IntersectionObserver' in window && reveal.length) {
    const io = new IntersectionObserver((rows) => {
      for (const r of rows) {
        if (r.isIntersecting) { r.target.classList.add('is-in'); io.unobserve(r.target); }
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    const vh = window.innerHeight || 800;
    for (const el of reveal) {
      if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('is-in');
      else io.observe(el);
    }
  } else {
    for (const el of reveal) el.classList.add('is-in');
  }

  /* mark the section being read in the nav */
  const links = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((rows) => {
      for (const r of rows) {
        if (!r.isIntersecting) continue;
        const id = '#' + r.target.id;
        for (const a of links) {
          if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        }
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    for (const s of sections) spy.observe(s);
  }
})();

/* ---------- visitors: the numbers behind the eye ----------
   The counts live on abacus.jasoncameron.dev (free, no signup, no account):
     visitors       one per browser, ever
     visits         one per page opened here
     d-YYYY-MM-DD   one per page opened that day, so the last seven can be read
   Menna's own browsers are left out: she opens /?me=1 once on each device.
   Nothing here is allowed to break a page: every request can fail, and a
   missing number hides its row instead of printing a broken one. */
(() => {
  const API = 'https://abacus.jasoncameron.dev';
  const NS = 'mennaesmail520-gif.github.io';
  const DEVICES = 'visitors';
  const VISITS = 'visits';
  const SELF = 'mi.visits.self';      /* this browser is Menna's */
  const SEEN = 'mi.visits.counted';   /* this browser is in the device count */
  const MINE = 'mi.visits.mine';      /* pages opened on this browser */
  const YEAR = 31536000;
  const CACHE = 60000;

  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const drop = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
  const hasCookie = (k) => { try { return document.cookie.split('; ').indexOf(k + '=1') > -1; } catch (e) { return false; } };
  const setCookie = (k, v) => { try { document.cookie = k + '=' + v + ';path=/;max-age=' + YEAR + ';SameSite=Lax'; } catch (e) {} };

  /* ?me=1 marks this browser as hers, once; ?me=0 takes the mark off again */
  let flag = '';
  try { flag = new URLSearchParams(location.search).get('me') || ''; } catch (e) {}
  if (flag === '1') { write(SELF, '1'); setCookie('mi_self', '1'); }
  if (flag === '0') { drop(SELF); setCookie('mi_self', '0'); }
  if (flag === '1' || flag === '0') {
    try {
      const u = new URL(location.href);
      u.searchParams.delete('me');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  const isSelf = read(SELF) === '1' || hasCookie('mi_self');
  const counted = read(SEEN) === '1';
  const head = document.querySelector('.site-head-in');
  if (!head) return;

  /* this browser's own tally, kept here rather than asked for */
  const mine = (Number(read(MINE)) || 0) + 1;
  write(MINE, String(mine));

  const two = (n) => (n < 10 ? '0' + n : String(n));
  const dayKey = (d) => 'd-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());

  /* one request; null means "no number", never an error on the page */
  const ask = async (key, mode) => {
    const ctl = 'AbortController' in window ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 6000) : 0;
    try {
      const r = await fetch(API + '/' + mode + '/' + NS + '/' + key, {
        cache: 'no-store', credentials: 'omit', mode: 'cors',
        signal: ctl ? ctl.signal : undefined
      });
      if (r.status === 404) return 0;
      if (!r.ok) return null;
      const d = await r.json();
      const n = Number(d && d.value);
      return isFinite(n) && n >= 0 ? n : null;
    } catch (e) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const style = document.createElement('style');
  style.textContent = [
    '.visit-wrap{margin-inline-start:auto;flex:none;position:relative;display:flex}',
    '.visit-eye{display:inline-flex;align-items:center;gap:7px;background:var(--surface,#111116);',
    'border:1px solid var(--line,#232329);border-radius:6px;padding:8px 11px;color:var(--text-2,#b9b6c4);',
    'cursor:pointer;font-family:var(--font-text,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif);',
    'font-size:.69rem;font-weight:500;letter-spacing:.1em;line-height:1;font-variant-numeric:tabular-nums;',
    'transition:border-color .25s var(--ease,ease),color .25s var(--ease,ease)}',
    '.visit-eye[hidden]{display:none}',
    '.visit-eye:hover,.visit-eye:focus-visible,.visit-eye[aria-expanded="true"]{border-color:#35353f;color:var(--text,#edebf2)}',
    '.visit-eye .ico{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}',
    '.visit-eye-n{min-width:1ch;text-align:center}',
    '.visit-panel{position:absolute;top:calc(100% + 10px);right:0;z-index:70;width:286px;',
    'background:var(--surface,#111116);border:1px solid var(--line,#232329);border-radius:10px;padding:15px 16px 13px;',
    'box-shadow:0 20px 44px rgb(0 0 0 / .5);text-align:left}',
    '.visit-panel[hidden]{display:none}',
    '.visit-h{margin:0 0 11px;font-family:var(--font-text,system-ui,sans-serif);font-size:.6rem;font-weight:500;',
    'letter-spacing:.18em;text-transform:uppercase;color:var(--text-3,#8b8797)}',
    '.visit-rows{margin:0;padding:0;display:grid;gap:7px}',
    '.visit-row{display:flex;align-items:baseline;justify-content:space-between;gap:14px}',
    '.visit-row[hidden]{display:none}',
    '.visit-row dt{margin:0;font-family:var(--font-text,system-ui,sans-serif);font-size:.76rem;color:var(--text-3,#8b8797)}',
    '.visit-row dd{margin:0;font-family:var(--font-text,system-ui,sans-serif);font-size:.92rem;font-weight:500;',
    'color:var(--text,#edebf2);font-variant-numeric:tabular-nums}',
    '.visit-chart{display:flex;align-items:flex-end;gap:6px;height:44px;margin:15px 0 0;border-bottom:1px solid var(--line-soft,#1b1b21)}',
    '.visit-chart[hidden],.visit-days[hidden]{display:none}',
    '.visit-col{flex:1;display:flex;align-items:flex-end;height:100%}',
    '.visit-bar{display:block;width:100%;border-radius:2px 2px 0 0;background:rgb(124 99 232 / .18)}',
    '.visit-bar.is-on{background:rgb(124 99 232 / .5)}',
    '.visit-bar.is-today{background:var(--purple-soft,#b9a7ff)}',
    '.visit-days{display:flex;gap:6px;margin:6px 0 0}',
    '.visit-days span{flex:1;text-align:center;font-family:var(--font-text,system-ui,sans-serif);font-size:.55rem;',
    'letter-spacing:.06em;text-transform:uppercase;color:var(--text-3,#8b8797)}',
    '.visit-days span.is-today{color:var(--text-2,#b9b6c4)}',
    '.visit-off{margin:11px 0 0;font-family:var(--font-text,system-ui,sans-serif);font-size:.72rem;color:var(--text-3,#8b8797)}',
    '.visit-off[hidden]{display:none}',
    '.visit-note{margin:12px 0 0;font-family:var(--font-text,system-ui,sans-serif);font-size:.65rem;line-height:1.55;',
    'color:var(--text-3,#8b8797)}',
    '@media (max-width:420px){.site-head-in{gap:12px}.visit-eye{padding:8px 9px}}',
    '@media print{.visit-wrap{display:none!important}}'
  ].join('');

  const wrap = document.createElement('div');
  wrap.className = 'visit-wrap';
  wrap.innerHTML =
    '<button class="visit-eye" type="button" aria-expanded="false" aria-controls="visit-panel" hidden>' +
      '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path d="M2.8 12s3.5-6.1 9.2-6.1S21.2 12 21.2 12s-3.5 6.1-9.2 6.1S2.8 12 2.8 12z"/>' +
        '<circle cx="12" cy="12" r="2.8"/>' +
      '</svg><span class="visit-eye-n">0</span>' +
    '</button>' +
    '<div class="visit-panel" id="visit-panel" role="dialog" aria-label="Visitor numbers" hidden>' +
      '<p class="visit-h">Visitors</p>' +
      '<dl class="visit-rows">' +
        '<div class="visit-row" data-row="dev"><dt>Devices</dt><dd>0</dd></div>' +
        '<div class="visit-row" data-row="vis"><dt>Visits</dt><dd>0</dd></div>' +
        '<div class="visit-row" data-row="avg"><dt>Visits per device</dt><dd>0</dd></div>' +
        '<div class="visit-row" data-row="mine"><dt>This device</dt><dd>0</dd></div>' +
      '</dl>' +
      '<div class="visit-chart" aria-hidden="true"></div>' +
      '<div class="visit-days" aria-hidden="true"></div>' +
      '<p class="visit-off" hidden>Numbers are unavailable right now.</p>' +
      '<p class="visit-note">A device is counted once; a visit is one page opened here. Not the number of people.</p>' +
    '</div>';

  const btn = wrap.querySelector('.visit-eye');
  const num = wrap.querySelector('.visit-eye-n');
  const panel = wrap.querySelector('.visit-panel');
  const chart = wrap.querySelector('.visit-chart');
  const daysRow = wrap.querySelector('.visit-days');
  const off = wrap.querySelector('.visit-off');
  const rows = {};
  wrap.querySelectorAll('.visit-row').forEach((r) => { rows[r.getAttribute('data-row')] = r; });

  const cols = [];
  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  for (let i = 0; i < 7; i++) {
    const col = document.createElement('div');
    col.className = 'visit-col';
    const bar = document.createElement('i');
    bar.className = 'visit-bar';
    bar.style.height = '3px';
    col.appendChild(bar);
    chart.appendChild(col);
    const day = document.createElement('span');
    daysRow.appendChild(day);
    cols.push({ bar, day });
  }

  const menu = document.getElementById('menu-open');
  if (menu && menu.parentNode === head) head.insertBefore(wrap, menu);
  else head.appendChild(wrap);
  document.head.appendChild(style);

  const put = (name, text) => {
    const row = rows[name];
    if (!row) return;
    if (text === null) { row.hidden = true; return; }
    row.hidden = false;
    row.querySelector('dd').textContent = text;
  };

  const show = (n) => {
    const text = n.toLocaleString('en-GB');
    num.textContent = text;
    btn.hidden = false;
    btn.setAttribute('aria-label', 'Visitor numbers, ' + text + ' devices');
    btn.title = 'Visitor numbers';
  };

  /* numbers this page load already learned, so the panel need not ask again */
  const known = {};

  /* the per-visit writes: two requests, fired and forgotten */
  if (!isSelf) {
    const todayKey = dayKey(new Date());
    ask(VISITS, 'hit').then((n) => { if (n !== null) known.vis = n; });
    ask(todayKey, 'hit').then((n) => { if (n !== null) { known.today = n; known.todayKey = todayKey; } });
  }

  /* the number on the eye is the device count */
  let devices;
  if (!isSelf && !counted) {
    write(SEEN, '1');
    devices = ask(DEVICES, 'hit').then((n) => { if (n === null) drop(SEEN); else known.dev = n; return n; });
  } else {
    devices = ask(DEVICES, 'get').then((n) => { if (n !== null) known.dev = n; return n; });
  }
  devices.then((n) => { if (n !== null) show(n); });

  const today = new Date();
  const keys = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    keys.push({ d, k: dayKey(d) });
  }

  let at = 0;
  let cache = null;
  const load = async () => {
    if (cache && Date.now() - at < CACHE) return cache;
    const out = await Promise.all([
      known.dev === undefined ? ask(DEVICES, 'get') : known.dev,
      known.vis === undefined ? ask(VISITS, 'get') : known.vis
    ].concat(keys.map((x) => (known.todayKey === x.k ? known.today : ask(x.k, 'get')))));
    cache = { dev: out[0], vis: out[1], days: out.slice(2) };
    at = Date.now();
    return cache;
  };

  const render = (d) => {
    put('dev', d.dev === null ? null : d.dev.toLocaleString('en-GB'));
    put('vis', d.vis === null ? null : d.vis.toLocaleString('en-GB'));
    put('avg', d.dev === null || d.vis === null ? null : (d.dev > 0 ? (d.vis / d.dev).toFixed(1) : '0'));
    put('mine', mine.toLocaleString('en-GB'));

    const vals = d.days.map((v) => (v === null ? 0 : v));
    const top = Math.max(1, Math.max.apply(null, vals));
    const known = d.days.some((v) => v !== null);
    chart.hidden = !known;
    daysRow.hidden = !known;
    if (known) {
      for (let i = 0; i < 7; i++) {
        cols[i].bar.style.height = (vals[i] > 0 ? 4 + Math.round(36 * vals[i] / top) : 2) + 'px';
        cols[i].bar.className = 'visit-bar' + (vals[i] > 0 ? ' is-on' : '') + (i === 6 && vals[i] > 0 ? ' is-today' : '');
        cols[i].day.className = i === 6 ? 'is-today' : '';
        cols[i].day.textContent = labels[keys[i].d.getDay()];
      }
    }
    off.hidden = d.dev !== null || d.vis !== null || known;
  };

  /* sit under the eye on a wide screen, across the page on a phone */
  const place = () => {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const margin = 12;
    const w = vw < 480 ? vw - margin * 2 : Math.min(286, vw - margin * 2);
    const box = wrap.getBoundingClientRect();
    let left = Math.min(box.right, vw - margin) - w;
    if (left < margin) left = margin;
    panel.style.width = Math.round(w) + 'px';
    panel.style.right = 'auto';
    panel.style.left = Math.round(left - box.left) + 'px';
  };

  const close = () => {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  };

  const open = () => {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    place();
    put('mine', mine.toLocaleString('en-GB'));
    load().then(render, () => { off.hidden = false; });
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.hidden) open(); else close();
  });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  window.addEventListener('resize', () => { if (!panel.hidden) place(); });
})();
