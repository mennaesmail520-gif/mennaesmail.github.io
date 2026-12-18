/* ============================================================
   The teacher's page: the sequence table, the check, the record.
   ============================================================ */
(function () {
  'use strict';
  var PC = window.PC, D = PC.D;
  if (!D) return;
  var esc = PC.esc;

  /* ---------- the sequence table ---------- */
  var SETS = [
    { phase: 2, set: 1 }, { phase: 2, set: 2 }, { phase: 2, set: 3 },
    { phase: 2, set: 4 }, { phase: 2, set: 5 },
    { phase: 3, set: 6 }, { phase: 3, set: 7 }, { phase: 3, set: 8 },
    { phase: 3, set: 9 }, { phase: 3, set: 10 }, { phase: 3, set: 11 }, { phase: 3, set: 12 }
  ];

  (function table() {
    var body = document.querySelector('#ph-seq tbody');
    if (!body) return;
    var html = '';
    SETS.forEach(function (spec) {
      var sounds = D.sounds.filter(function (s) { return s.phase === spec.phase && s.set === spec.set; });
      if (!sounds.length) return;
      var lv = sounds[0].lv;
      var lesson = D.lessons.filter(function (l) { return l.n === lv; })[0];
      var counts = {};
      sounds.forEach(function (s) { counts[s.g] = (counts[s.g] || 0) + 1; });
      var gl = sounds.map(function (s) {
        var alts = (s.alt || []).filter(function (a) { return a !== s.g + s.g; });
        var extra = alts.length ? '<small>(' + esc(alts.join(', ')) + ')</small>' : '';
        if (counts[s.g] > 1) extra = '<small>(' + esc(s.key) + ')</small>';
        return '<span class="gl">' + esc(s.g) + '</span>' + extra;
      }).join(' &nbsp;');
      var words = lesson ? lesson.words.slice(0, 4).join(', ') : '';
      html += '<tr><td>Phase ' + spec.phase + '</td><td>Set ' + spec.set + '</td>' +
              '<td>' + gl + '</td><td><i>' + esc(words) + '</i></td>' +
              '<td>' + (lesson ? 'Lesson ' + lesson.n : '') + '</td></tr>';
    });
    body.innerHTML = html;
  })();

  /* ---------- the check ---------- */
  var state = {};   /* key -> 1 (knows) | 2 (not yet) */

  function item(part, key, label, sub) {
    return '<button type="button" class="ph-item" data-part="' + part + '" data-k="' + esc(key) + '">' +
           '<span class="' + (part === 'sounds' ? 'g' : 'w') + '">' + esc(label) +
           (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
           '<span class="mk" aria-hidden="true"></span></button>';
  }

  function buildCheck() {
    var s = document.getElementById('ph-c-sounds');
    var w = document.getElementById('ph-c-words');
    var t = document.getElementById('ph-c-tricky');
    if (!s) return;
    s.innerHTML = D.check.sounds.map(function (g) {
      var snd = D.sounds.filter(function (x) { return x.g === g; })[0];
      return item('sounds', g, g, snd ? snd.ipa : '');
    }).join('');
    w.innerHTML = D.check.words.map(function (o) {
      return item('words', o.w, o.w, o.real ? '' : 'not a word');
    }).join('');
    t.innerHTML = D.check.trickyCheck.map(function (x) { return item('tricky', x, x, ''); }).join('');
  }

  function paint(btn) {
    var k = btn.getAttribute('data-k');
    var v = state[k] || 0;
    btn.classList.toggle('is-yes', v === 1);
    btn.classList.toggle('is-no', v === 2);
    var mk = btn.querySelector('.mk');
    if (mk) mk.textContent = v === 1 ? '\u2713' : (v === 2 ? '\u2715' : '');
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.ph-item');
    if (!btn) return;
    var k = btn.getAttribute('data-k');
    state[k] = ((state[k] || 0) + 1) % 3;
    paint(btn);
    updateCounts();
  });

  function counts(part, list) {
    var yes = 0, no = 0;
    list.forEach(function (k) {
      if (state[k] === 1) yes++;
      if (state[k] === 2) no++;
    });
    return { yes: yes, no: no, total: yes + no, all: list.length };
  }

  function updateCounts() {
    var c1 = counts('sounds', D.check.sounds);
    var c2 = counts('words', D.check.words.map(function (x) { return x.w; }));
    var c3 = counts('tricky', D.check.trickyCheck);
    set('ph-n1', c1); set('ph-n2', c2); set('ph-n3', c3);
    function set(id, c) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = c.total ? c.yes + ' of ' + c.total + ' so far' : '';
    }
  }

  /* which sounds are not secure */
  function missed(part, list) {
    return list.filter(function (k) { return state[k] === 2; });
  }

  function placement(noSounds, wordScore) {
    var start = 1;
    D.lessons.forEach(function (L) {
      var ss = D.sounds.filter(function (s) { return s.lv === L.n; });
      for (var i = 0; i < ss.length; i++) {
        if (noSounds.indexOf(ss[i].g) >= 0) { start = Math.max(start, L.n); break; }
      }
    });
    if (wordScore !== null && wordScore < 0.6 && start > 2) start -= 2;
    return start;
  }

  function result() {
    var c1 = counts('sounds', D.check.sounds);
    var c2 = counts('words', D.check.words.map(function (x) { return x.w; }));
    var c3 = counts('tricky', D.check.trickyCheck);
    if (!c1.total && !c2.total && !c3.total) {
      document.getElementById('ph-result').innerHTML =
        '<div class="ph-result"><h3>Nothing marked yet</h3><p>Tap a card once when the child knows it, twice when they do not.</p></div>';
      return;
    }
    var noSounds = missed('sounds', D.check.sounds);
    var noWords = missed('words', D.check.words.map(function (x) { return x.w; }));
    var noTricky = missed('tricky', D.check.trickyCheck);
    var wordScore = c2.total ? c2.yes / c2.total : null;
    var start = placement(noSounds, wordScore);
    var L = D.lessons.filter(function (l) { return l.n === start; })[0];

    var lines = [];
    lines.push('<div class="ph-result"><h3>Where this child is</h3>');
    lines.push('<p class="big">' + (c1.total ? c1.yes + ' of ' + c1.total : '0') + ' sounds &middot; ' +
               (c2.total ? c2.yes + ' of ' + c2.total : '0') + ' words &middot; ' +
               (c3.total ? c3.yes + ' of ' + c3.total : '0') + ' tricky words</p>');
    if (noSounds.length) lines.push('<p><b>Not secure yet:</b> ' + esc(noSounds.join(', ')) + '.</p>');
    else if (c1.total) lines.push('<p><b>Every sound checked is secure.</b></p>');
    if (noWords.length) lines.push('<p><b>Words to read again:</b> ' + esc(noWords.join(', ')) + '.</p>');
    if (noTricky.length) lines.push('<p><b>Tricky words to revisit:</b> ' + esc(noTricky.join(', ')) + '.</p>');
    lines.push('<p><b>Start at lesson ' + start + (L ? ': ' + esc(L.title) : '') + '.</b> ' +
               (L ? esc(L.focus) : '') + '</p>');
    lines.push('<p class="ph-note" style="border:0;padding:0">A check is a snapshot, not a verdict. If a sound was missed twice in a row, teach it again in the next session and check it again in a fortnight.</p>');
    lines.push('</div>');
    document.getElementById('ph-result').innerHTML = lines.join('');

    /* the printable record */
    var name = (document.getElementById('ph-name').value || '').trim();
    var today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    var rec = '<h2 style="font-size:14pt;margin:0 0 10px">Phonics check</h2>' +
      '<table><tr><td style="width:34%">Child</td><td>' + esc(name) + '</td></tr>' +
      '<tr><td>Date</td><td>' + esc(today) + '</td></tr>' +
      '<tr><td>Sounds known</td><td>' + c1.yes + ' of ' + c1.total + '</td></tr>' +
      '<tr><td>Words read</td><td>' + c2.yes + ' of ' + c2.total + '</td></tr>' +
      '<tr><td>Tricky words read</td><td>' + c3.yes + ' of ' + c3.total + '</td></tr>' +
      '<tr><td>Not secure yet</td><td>' + esc(noSounds.concat(noTricky).join(', ')) + '</td></tr>' +
      '<tr><td>Words to practise</td><td>' + esc(noWords.join(', ')) + '</td></tr>' +
      '<tr><td>Start at</td><td>Lesson ' + start + (L ? ', ' + esc(L.title) : '') + '</td></tr>' +
      '<tr><td>Notes</td><td style="height:70px"></td></tr>' +
      '</table>' +
      '<p style="font-family:var(--font-text);font-size:9pt;margin-top:8px">Menna Ismail Abdelmoneam Elfiky &middot; systematic synthetic phonics, sequence after Letters and Sounds (DfES, 2007)</p>';
    document.getElementById('ph-record').innerHTML = rec;
  }

  var scoreBtn = document.getElementById('ph-score');
  if (scoreBtn) scoreBtn.addEventListener('click', result);

  var resetBtn = document.getElementById('ph-reset');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    state = {};
    Array.prototype.forEach.call(document.querySelectorAll('.ph-item'), function (b) { paint(b); });
    updateCounts();
    document.getElementById('ph-result').innerHTML = '';
    document.getElementById('ph-record').innerHTML = '';
  });

  var printBtn = document.getElementById('ph-print');
  if (printBtn) printBtn.addEventListener('click', function () {
    result();
    document.body.classList.add('is-print-record');
    window.print();
  });
  window.addEventListener('afterprint', function () {
    document.body.classList.remove('is-print-record');
  });

  buildCheck();
  updateCounts();
})();
