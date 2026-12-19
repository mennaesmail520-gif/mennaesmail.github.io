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
     visitors-rN    one per browser, ever
     visits-rN      one per page opened here
     d-rN-YYYY-MM-DD  one per page opened that day, so the last seven can be read
     bot-devices-rN the same two counts for automated browsers, kept apart so
     bot-visits-rN  the numbers above stay people only
   The rN is a generation: bumping it starts every number again at zero.
   Menna's own browsers are left out: she opens /?me=1 once on each device.

   The service is free and sometimes slow, so the last good numbers are kept in
   this browser and painted before any request goes out. The eye is always
   there: a dash if this browser has never had a number, the remembered number
   with a quiet dot while a refresh is still out, and the fresh number once it
   answers. Nothing here is allowed to break a page. */
(() => {
  const API = 'https://abacus.jasoncameron.dev';
  const NS = 'mennaesmail520-gif.github.io';
  /* A counter cannot be reset on the service: a key made by a hit has no admin
     key, and /set and /reset are refused without one. So starting over means new
     key names, and this one word is the switch. Bump it and every number begins
     again at zero. The browser's own flags carry it too, so each browser counts
     as one device again under the new names; ?me=1 does not, because her own
     browsers must stay out of the count either way. */
  const GEN = 'r2';
  const DEVICES = 'visitors-' + GEN;
  const VISITS = 'visits-' + GEN;
  const BOT_VISITS = 'bot-visits-' + GEN;
  const BOT_DEVICES = 'bot-devices-' + GEN;
  const SELF = 'mi.visits.self';              /* this browser is Menna's */
  const SEEN = 'mi.visits.counted.' + GEN;    /* this browser is in the device count */
  const BOT_SEEN = 'mi.visits.bot.' + GEN;    /* this browser is a check, counted once */
  const MINE = 'mi.visits.mine';              /* pages opened on this browser */
  const LAST = 'mi.visits.last.' + GEN;       /* the last numbers this browser saw */
  const YEAR = 31536000;
  const CACHE = 60000;
  const WAIT = 4000;                  /* one request may take this long */
  const RETRY = 700;                  /* then wait this long and ask once more */
  const QUIET = 1500;                 /* mark the number stale after this */

  /* An automated browser must never move the people numbers. A check made by an
     agent writes to its own pair of keys, bot-devices and bot-visits, and the
     panel shows those on one quiet line. Only strong signals count here, so a
     real visitor is never mistaken for a check. */
  const looksAutomated = () => {
    try {
      if (navigator.webdriver === true) return true;
      if (/headless|instinct/i.test(String(navigator.userAgent || ''))) return true;
      const el = document.documentElement;
      if (el && el.getAttribute('webdriver')) return true;
      if (document.body && document.body.getAttribute('webdriver')) return true;
      const w = window;
      return !!(w.__playwright || w.__puppeteer_evaluation_script__ || w.__webdriver_evaluate ||
        w.__selenium_evaluate || w.__driver_evaluate || w.__fxdriver_evaluate || w.callPhantom ||
        w._phantom || w.__nightmare || w.Cypress || w._Selenium_IDE_Recorder);
    } catch (e) { return false; }
  };
  const automated = looksAutomated();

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
  const botCounted = read(BOT_SEEN) === '1';
  const head = document.querySelector('.site-head-in');
  if (!head) return;

  /* this browser's own tally, kept here rather than asked for. A check does
     not move it, so "This device" stays the count of pages a person opened. */
  const mineBefore = Number(read(MINE)) || 0;
  const mine = automated ? mineBefore : mineBefore + 1;
  if (!automated) write(MINE, String(mine));

  /* the last numbers this browser saw, so something is on screen at once */
  let memo = { days: {} };
  try {
    const raw = read(LAST);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        memo = { dev: d.dev, vis: d.vis, days: d.days && typeof d.days === 'object' ? d.days : {}, at: d.at || 0 };
      }
    }
  } catch (e) {}
  const save = () => { try { write(LAST, JSON.stringify(memo)); } catch (e) {} };
  const seen = (v) => typeof v === 'number' && isFinite(v);

  const two = (n) => (n < 10 ? '0' + n : String(n));
  const dayKey = (d) => 'd-' + GEN + '-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());

  /* one request. {ok:true,n} is an answer, ok:false means no answer at all. */
  const once = async (key, mode) => {
    const ctl = 'AbortController' in window ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), WAIT) : 0;
    try {
      const r = await fetch(API + '/' + mode + '/' + NS + '/' + key, {
        cache: 'no-store', credentials: 'omit', mode: 'cors',
        signal: ctl ? ctl.signal : undefined
      });
      if (r.status === 404) return { ok: true, n: 0 };
      if (!r.ok) return { ok: false };
      const d = await r.json();
      const n = Number(d && d.value);
      return isFinite(n) && n >= 0 ? { ok: true, n } : { ok: false };
    } catch (e) {
      return { ok: false };
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  /* tries: reads may be repeated, a hit is only ever sent once (a repeat could
     count the same visit twice if the first request did reach the server) */
  const ask = async (key, mode, tries) => {
    const total = tries || 1;
    for (let i = 0; i < total; i++) {
      const r = await once(key, mode);
      if (r.ok) return r.n;
      if (i + 1 < total) await new Promise((res) => setTimeout(res, RETRY));
    }
    return null;
  };

  const style = document.createElement('style');
  style.textContent = [
    '.visit-wrap{margin-inline-start:auto;flex:none;position:relative;display:flex}',
    '.visit-eye{display:inline-flex;align-items:center;gap:7px;background:var(--surface,#111116);',
    'border:1px solid var(--line,#232329);border-radius:6px;padding:8px 11px;color:var(--text-2,#b9b6c4);',
    'cursor:pointer;font-family:var(--font-text,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif);',
    'font-size:.69rem;font-weight:500;letter-spacing:.1em;line-height:1;font-variant-numeric:tabular-nums;',
    'transition:border-color .25s var(--ease,ease),color .25s var(--ease,ease)}',
    '.visit-eye:hover,.visit-eye:focus-visible,.visit-eye[aria-expanded="true"]{border-color:#35353f;color:var(--text,#edebf2)}',
    '.visit-eye .ico{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}',
    '.visit-eye-txt{display:flex;flex-direction:column;align-items:center;gap:2px;line-height:1}',
    '.visit-eye-n{min-width:1ch;text-align:center;font-size:.74rem}',
    '.visit-eye-l{font-size:.42rem;letter-spacing:.16em;text-transform:uppercase;color:var(--text-3,#8b8797);',
    'font-weight:500;line-height:1}',
    '.visit-eye.is-stale{border-color:#26262d}',
    '.visit-eye.is-stale .visit-eye-n{color:var(--text-3,#8b8797)}',
    '.visit-eye-dot{display:none;width:4px;height:4px;border-radius:50%;background:var(--purple-soft,#b9a7ff)}',
    '.visit-eye.is-stale .visit-eye-dot{display:inline-block;opacity:.45}',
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
    '.visit-group{margin:0}',
    '.visit-group[hidden]{display:none}',
    '.visit-group + .visit-group{margin-top:13px;padding-top:12px;border-top:1px solid var(--line-soft,#1b1b21)}',
    '.visit-group-h{margin:0;display:flex;align-items:center;gap:7px;font-family:var(--font-text,system-ui,sans-serif);',
    'font-size:.6rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--text-2,#b9b6c4)}',
    '.visit-dot{width:6px;height:6px;border-radius:50%;background:var(--purple-soft,#b9a7ff);flex:none}',
    '.visit-group.is-robots .visit-dot{background:#565463}',
    '.visit-group-s{margin:5px 0 10px;font-family:var(--font-text,system-ui,sans-serif);font-size:.63rem;',
    'line-height:1.45;color:var(--text-3,#8b8797)}',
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
    '.visit-again{margin:11px 0 0;font-family:var(--font-text,system-ui,sans-serif);font-size:.72rem;color:var(--text-3,#8b8797)}',
    '.visit-again[hidden]{display:none}',
    '.visit-note{margin:12px 0 0;font-family:var(--font-text,system-ui,sans-serif);font-size:.65rem;line-height:1.55;',
    'color:var(--text-3,#8b8797)}',
    '@media (max-width:430px){.visit-eye .ico{display:none}.visit-eye{padding:8px 9px}.visit-eye-l{font-size:.4rem;letter-spacing:.1em}}',
    '@media print{.visit-wrap{display:none!important}}'
  ].join('');

  const wrap = document.createElement('div');
  wrap.className = 'visit-wrap';
  wrap.innerHTML =
    '<button class="visit-eye" type="button" aria-expanded="false" aria-controls="visit-panel">' +
      '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path d="M2.8 12s3.5-6.1 9.2-6.1S21.2 12 21.2 12s-3.5 6.1-9.2 6.1S2.8 12 2.8 12z"/>' +
        '<circle cx="12" cy="12" r="2.8"/>' +
      '</svg><i class="visit-eye-dot" aria-hidden="true"></i>' +
      '<span class="visit-eye-txt"><span class="visit-eye-n">&ndash;</span><span class="visit-eye-l">People</span></span>' +
    '</button>' +
    '<div class="visit-panel" id="visit-panel" role="dialog" aria-label="Who visited" hidden>' +
      '<p class="visit-h">Who visited</p>' +
      '<div class="visit-group is-people">' +
        '<p class="visit-group-h"><i class="visit-dot" aria-hidden="true"></i><span>People</span></p>' +
        '<p class="visit-group-s">Real visitors. Each browser counts once, however many pages it opens.</p>' +
        '<dl class="visit-rows">' +
          '<div class="visit-row" data-row="dev"><dt>Devices</dt><dd>0</dd></div>' +
          '<div class="visit-row" data-row="vis"><dt>Pages opened</dt><dd>0</dd></div>' +
          '<div class="visit-row" data-row="avg"><dt>Pages per device</dt><dd>0</dd></div>' +
          '<div class="visit-row" data-row="mine"><dt>Pages on this browser</dt><dd>0</dd></div>' +
        '</dl>' +
        '<div class="visit-chart" aria-hidden="true"></div>' +
        '<div class="visit-days" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="visit-group is-robots" hidden>' +
        '<p class="visit-group-h"><i class="visit-dot" aria-hidden="true"></i><span>Robots and checks</span></p>' +
        '<p class="visit-group-s">Automated browsers: the checks Instinct runs on the site. Never added to the people above.</p>' +
        '<dl class="visit-rows">' +
          '<div class="visit-row" data-row="bdev"><dt>Devices</dt><dd>0</dd></div>' +
          '<div class="visit-row" data-row="bvis"><dt>Pages opened</dt><dd>0</dd></div>' +
        '</dl>' +
      '</div>' +
      '<p class="visit-again" hidden>Showing the last numbers saved on this browser.</p>' +
      '<p class="visit-off" hidden>Numbers are unavailable right now.</p>' +
      '<p class="visit-note">The number beside the eye is the people count: one per browser, so one person on two browsers counts twice. Robots are never in it.</p>' +
    '</div>';

  const btn = wrap.querySelector('.visit-eye');
  const num = wrap.querySelector('.visit-eye-n');
  const panel = wrap.querySelector('.visit-panel');
  const chart = wrap.querySelector('.visit-chart');
  const daysRow = wrap.querySelector('.visit-days');
  const off = wrap.querySelector('.visit-off');
  const again = wrap.querySelector('.visit-again');
  const bots = wrap.querySelector('.visit-group.is-robots');
  const rows = {};
  wrap.querySelectorAll('.visit-row').forEach((r) => { rows[r.getAttribute('data-row')] = r; });

  const cols = [];
  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  for (let i = 0; i < 7; i++) {
    const col = document.createElement('div');
    col.className = 'visit-col';
    const bar = document.createElement('i');
    bar.className = 'visit-bar';
    bar.style.height = '2px';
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

  /* the eye: always on screen, never a broken number */
  let quiet = 0;
  const show = (n) => {
    if (seen(n)) {
      num.textContent = n.toLocaleString('en-GB');
      btn.setAttribute('aria-label', 'Who visited: ' + num.textContent + ' people, counted by browser');
    } else {
      num.textContent = '\u2013';
      btn.setAttribute('aria-label', 'Who visited: not known yet');
      btn.classList.add('is-stale');
    }
    btn.title = 'Who visited';
  };
  const settled = () => { clearTimeout(quiet); btn.classList.remove('is-stale'); };

  show(memo.dev);

  /* numbers this page load already learned, so the panel need not ask again */
  const known = {};
  /* the last Instinct numbers this page learned, kept in memory only */
  const botSeen = { dev: null, vis: null };

  /* the per-visit writes: two requests, fired and forgotten. A check writes to
     its own pair of keys instead, and never to a day, so the people numbers and
     the seven-day chart only move when a person opens the page. */
  if (!isSelf && automated) {
    ask(BOT_VISITS, 'hit', 1).then((n) => { if (n !== null) botSeen.vis = n; });
    let botDevices;
    if (botCounted) {
      botDevices = ask(BOT_DEVICES, 'get', 2);
    } else {
      write(BOT_SEEN, '1');
      botDevices = ask(BOT_DEVICES, 'hit', 1);
    }
    botDevices.then((n) => { if (n !== null) botSeen.dev = n; });
  } else if (!isSelf) {
    const todayKey = dayKey(new Date());
    ask(VISITS, 'hit', 1).then((n) => { if (n !== null) known.vis = n; });
    ask(todayKey, 'hit', 1).then((n) => { if (n !== null) { known.today = n; known.todayKey = todayKey; } });
  }

  /* the number on the eye is the device count */
  let devices;
  if (!isSelf && !automated && !counted) {
    write(SEEN, '1');
    devices = ask(DEVICES, 'hit', 1).then((n) => { if (n !== null) { memo.dev = n; save(); } return n; });
  } else {
    devices = ask(DEVICES, 'get', 2).then((n) => { if (n !== null) { memo.dev = n; save(); } return n; });
  }
  quiet = setTimeout(() => btn.classList.add('is-stale'), QUIET);
  devices.then((n) => { if (n !== null) { show(n); settled(); } });

  const today = new Date();
  const keys = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    keys.push({ d, k: dayKey(d) });
  }

  const fromMemo = () => ({
    dev: seen(memo.dev) ? memo.dev : null,
    vis: seen(memo.vis) ? memo.vis : null,
    days: keys.map((x) => (seen(memo.days[x.k]) ? memo.days[x.k] : null)),
    bdev: botSeen.dev,
    bvis: botSeen.vis
  });

  let at = 0;
  let cache = null;
  const load = async () => {
    if (cache && Date.now() - at < CACHE) return cache;
    const out = await Promise.all([
      known.dev === undefined ? ask(DEVICES, 'get', 2) : known.dev,
      known.vis === undefined ? ask(VISITS, 'get', 2) : known.vis
    ].concat(
      keys.map((x) => (known.todayKey === x.k ? known.today : ask(x.k, 'get', 2))),
      [botSeen.dev === null ? ask(BOT_DEVICES, 'get', 2) : botSeen.dev,
       botSeen.vis === null ? ask(BOT_VISITS, 'get', 2) : botSeen.vis]
    ));
    if (out.every((v) => v === null)) throw new Error('no answer');
    const end = out.length;
    cache = { dev: out[0], vis: out[1], days: out.slice(2, end - 2), bdev: out[end - 2], bvis: out[end - 1] };
    if (seen(cache.bdev)) botSeen.dev = cache.bdev;
    if (seen(cache.bvis)) botSeen.vis = cache.bvis;
    at = Date.now();
    if (cache.dev !== null) memo.dev = cache.dev;
    if (cache.vis !== null) memo.vis = cache.vis;
    keys.forEach((x, i) => { if (cache.days[i] !== null) memo.days[x.k] = cache.days[i]; });
    save();
    return cache;
  };

  const paint = (d, stale) => {
    /* a number the service did not answer this time falls back to the last one
       this browser saved, so the panel never tells half the story */
    let saved = stale;
    const keep = (fresh, old) => {
      if (fresh !== null) return fresh;
      if (seen(old)) { saved = true; return old; }
      return null;
    };
    const dev = keep(d.dev, memo.dev);
    const vis = keep(d.vis, memo.vis);
    const days = d.days.map((v, i) => keep(v, memo.days[keys[i].k]));

    put('dev', dev === null ? null : dev.toLocaleString('en-GB'));
    put('vis', vis === null ? null : vis.toLocaleString('en-GB'));
    put('avg', dev === null || vis === null ? null : (dev > 0 ? (vis / dev).toFixed(1) : '0'));
    put('mine', mine.toLocaleString('en-GB'));

    /* robots and checks: their own labelled group, never mixed into the people
       numbers above and never added to the number on the eye */
    const bdev = seen(d.bdev) ? d.bdev : botSeen.dev;
    const bvis = seen(d.bvis) ? d.bvis : botSeen.vis;
    bots.hidden = !seen(bdev) && !seen(bvis);
    put('bdev', seen(bdev) ? bdev.toLocaleString('en-GB') : null);
    put('bvis', seen(bvis) ? bvis.toLocaleString('en-GB') : null);

    const vals = days.map((v) => (v === null ? 0 : v));
    const top = Math.max(1, Math.max.apply(null, vals));
    const knownDays = days.some((v) => v !== null);
    chart.hidden = !knownDays;
    daysRow.hidden = !knownDays;
    if (knownDays) {
      for (let i = 0; i < 7; i++) {
        cols[i].bar.style.height = (vals[i] > 0 ? 4 + Math.round(36 * vals[i] / top) : 2) + 'px';
        cols[i].bar.className = 'visit-bar' + (vals[i] > 0 ? ' is-on' : '') + (i === 6 && vals[i] > 0 ? ' is-today' : '');
        cols[i].day.className = i === 6 ? 'is-today' : '';
        cols[i].day.textContent = labels[keys[i].d.getDay()];
      }
    }
    const any = dev !== null || vis !== null || knownDays;
    off.hidden = any;
    again.hidden = !any || !saved;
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
    paint(fromMemo(), true);
    load().then((d) => paint(d, false), () => paint(fromMemo(), true));
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.hidden) open(); else close();
  });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });
  window.addEventListener('resize', () => { if (!panel.hidden) place(); });
})();

/* Site search: the index first, then the magnifier that reads it. */
(() => {
  const add = (src, next) => {
    const s = document.createElement('script');
    s.src = src;
    if (next) s.onload = next;
    document.head.appendChild(s);
  };
  add('/assets/search-index.js', () => add('/assets/search.js'));
})();
