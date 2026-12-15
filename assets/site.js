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
