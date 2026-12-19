/* IELTS section: checks, scored practice sets, progress, band calculator, timer.
   No requests, no storage beyond this browser. */
(function () {
  'use strict';

  var KEY = 'menna-ielts:' + location.pathname;
  var store = { right: {} };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) store = JSON.parse(raw);
    if (!store || typeof store.right !== 'object' || !store.right) store = { right: {} };
  } catch (e) { store = { right: {} }; }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  }

  function norm(s) {
    return String(s).toLowerCase().trim()
      .replace(/[.,;:!?"'’‘“”()\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var checks = [];
  function register(el, i) {
    var id = el.id || ('chk-' + i);
    el.id = id;
    checks.push(el);
  }

  function markRight(el) {
    el.classList.add('is-right');
    el.classList.remove('is-wrong');
    store.right[el.id] = 1;
    save();
    paintProgress();
  }
  function markWrong(el) {
    el.classList.add('is-wrong');
    el.classList.remove('is-right');
  }

  function feedback(el, text, kind) {
    var fb = el.querySelector('.chk-fb');
    if (!fb) return;
    fb.textContent = text;
    fb.className = 'chk-fb ' + (kind || '');
  }

  function correctOf(el) {
    var answer = (el.getAttribute('data-answer') || '').trim();
    var accept = (el.getAttribute('data-accept') || '').split('|');
    var given;
    if (el.getAttribute('data-type') === 'text') {
      var input = el.querySelector('input[type="text"]');
      given = norm(input ? input.value : '');
      if (!given) return null;
      return accept.concat(answer ? [answer] : []).some(function (a) { return norm(a) === given; });
    }
    var picked = el.querySelector('input[type="radio"]:checked');
    if (!picked) return null;
    given = picked.value;
    return given === answer;
  }

  function judge(el, immediate) {
    var ok = correctOf(el);
    if (ok === null) {
      if (immediate) feedback(el, 'Pick one first.', 'is-hint');
      return null;
    }
    if (ok) {
      markRight(el);
      if (immediate) feedback(el, el.getAttribute('data-right') || 'Right.', 'is-ok');
    } else {
      markWrong(el);
      if (immediate) feedback(el, el.getAttribute('data-wrong') || 'Not this one. Read the idea again, then try once more.', 'is-no');
    }
    return ok;
  }

  function paintProgress() {
    var total = checks.length;
    var right = checks.filter(function (c) { return store.right[c.id]; }).length;
    document.querySelectorAll('[data-progress]').forEach(function (node) {
      node.textContent = right + ' of ' + total + (total === 1 ? ' check right' : ' checks right');
    });
    document.querySelectorAll('[data-progress-big]').forEach(function (node) {
      node.textContent = right + ' / ' + total;
    });
    document.querySelectorAll('[data-progress-bar]').forEach(function (node) {
      node.style.width = total ? Math.round((right / total) * 100) + '%' : '0%';
    });
  }

  function wireChecks() {
    checks.forEach(function (el) {
      if (el.getAttribute('data-mode') === 'test') return;
      if (el.getAttribute('data-type') === 'text') {
        var btn = el.querySelector('.chk-go');
        var input = el.querySelector('input[type="text"]');
        if (btn) btn.addEventListener('click', function () { judge(el, true); });
        if (input) input.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') { ev.preventDefault(); judge(el, true); }
        });
      } else {
        el.querySelectorAll('input[type="radio"]').forEach(function (r) {
          r.addEventListener('change', function () { judge(el, true); });
        });
      }
    });
  }

  function wirePapers() {
    document.querySelectorAll('[data-paper]').forEach(function (paper) {
      var items = Array.prototype.slice.call(paper.querySelectorAll('.chk'));
      var btn = paper.querySelector('.paper-check');
      var again = paper.querySelector('.paper-again');
      var out = paper.querySelector('.paper-out');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var right = 0, answered = 0;
        items.forEach(function (el) {
          var ok = correctOf(el);
          if (ok !== null) answered++;
          if (ok) { right++; markRight(el); } else { markWrong(el); }
          var fb = el.querySelector('.chk-fb');
          if (fb) {
            fb.textContent = (ok ? 'Right. ' : 'Answer: ' + (el.getAttribute('data-shown') || el.getAttribute('data-answer')) + '. ')
              + (el.getAttribute('data-why') || '');
            fb.className = 'chk-fb ' + (ok ? 'is-ok' : 'is-no');
          }
        });
        if (out) {
          out.textContent = right + ' of ' + items.length + ' correct' + (answered < items.length ? ' (' + (items.length - answered) + ' left blank)' : '') + '.';
        }
        paintProgress();
      });
      if (again) again.addEventListener('click', function () {
        items.forEach(function (el) {
          el.classList.remove('is-right', 'is-wrong');
          el.querySelectorAll('input').forEach(function (i) { if (i.type === 'radio') i.checked = false; else i.value = ''; });
          var fb = el.querySelector('.chk-fb');
          if (fb) { fb.textContent = ''; fb.className = 'chk-fb'; }
        });
        if (out) out.textContent = '';
      });
    });
  }

  function wireCalculator() {
    var calc = document.querySelector('[data-calc]');
    if (!calc) return;
    var out = calc.querySelector('.calc-band');
    var mean = calc.querySelector('.calc-mean');
    var sels = calc.querySelectorAll('select');
    function update() {
      var vals = Array.prototype.map.call(sels, function (s) { return parseFloat(s.value); });
      if (vals.some(isNaN)) { out.textContent = '–'; mean.textContent = 'Pick all four.'; return; }
      var avg = vals.reduce(function (a, b) { return a + b; }, 0) / 4;
      var band = Math.round(avg * 2) / 2;
      out.textContent = band.toFixed(1);
      mean.innerHTML = 'Average <b>' + avg.toFixed(2) + '</b>, rounded to the nearest half band. The official rule: the overall band is the average of the four section scores, rounded to the nearest half band.';
    }
    sels.forEach(function (s) { s.addEventListener('change', update); });
    update();
  }

  function wireTimers() {
    document.querySelectorAll('[data-timer]').forEach(function (box) {
      var label = box.querySelector('.timer-time');
      var status = box.querySelector('.timer-status');
      var start = box.querySelector('[data-timer-start]');
      var stop = box.querySelector('[data-timer-stop]');
      var id = null, end = 0, phase = '';
      function show(ms) {
        var s = Math.max(0, Math.round(ms / 1000));
        label.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      }
      function run(seconds, name) {
        phase = name;
        status.textContent = name;
        end = Date.now() + seconds * 1000;
        clearInterval(id);
        id = setInterval(function () {
          var left = end - Date.now();
          show(left);
          if (left <= 0) {
            clearInterval(id); id = null;
            if (name.indexOf('Prepare') === 0) { run(120, 'Speak now'); }
            else { status.textContent = 'Time. Stop talking.'; }
          }
        }, 200);
        show(seconds * 1000);
      }
      if (start) start.addEventListener('click', function () { run(60, 'Prepare: one minute'); });
      if (stop) stop.addEventListener('click', function () { clearInterval(id); id = null; status.textContent = 'Stopped.'; });
    });
  }

  function init() {
    document.querySelectorAll('.chk').forEach(register);
    wireChecks();
    wirePapers();
    wireCalculator();
    wireTimers();
    paintProgress();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
