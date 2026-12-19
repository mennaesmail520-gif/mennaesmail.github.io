/* The front page of the phonics section: the chart of sounds. */
(function () {
  'use strict';
  var PC = window.PC, D = PC.D;
  var host = document.getElementById('ph-chart');
  if (!host || !D) return;

  var SETS = [
    { phase: 2, set: 1, note: 'The four that make words on the first day: at, sat, pat, tap.' },
    { phase: 2, set: 2, note: 'And the first word a child reads alone: in.' },
    { phase: 2, set: 3, note: 'c and k say the same sound.' },
    { phase: 2, set: 4, note: 'ck only comes after a short vowel, at the end of a word.' },
    { phase: 2, set: 5, note: 'ff, ll and ss at the end of a short word.' },
    { phase: 3, set: 6, note: 'x is two sounds in one letter: k and s.' },
    { phase: 3, set: 7, note: 'qu is k and w together.' },
    { phase: 3, set: 8, note: 'Two letters, one sound. th is the only one with two sounds.' },
    { phase: 3, set: 9, note: 'Vowel sounds written with two or three letters.' },
    { phase: 3, set: 10, note: 'oo has a long sound and a short one.' },
    { phase: 3, set: 11, note: 'Three more vowel sounds.' },
    { phase: 3, set: 12, note: 'The last four vowel sounds.' }
  ];

  var PLAY_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6h3l4-3v10L6 10H3z"/><path d="M12 6.5a2.5 2.5 0 0 1 0 3"/></svg>';

  function lessonFor(snd) {
    return D.lessons.filter(function (l) { return l.n === snd.lv; })[0];
  }

  function build() {
    var html = '<div class="ph-sets">';
    SETS.forEach(function (spec) {
      var sounds = D.sounds.filter(function (x) { return x.phase === spec.phase && x.set === spec.set; });
      if (!sounds.length) return;
      var lesson = lessonFor(sounds[0]);
      var label = sounds.map(function (x) { return x.g; }).join(' ');
      html += '<div class="ph-set">';
      html += '<div class="ph-set-h"><b>Phase ' + spec.phase + ' &middot; Set ' + spec.set + ' &nbsp;&nbsp;' +
              PC.esc(label) + '</b><span>' + (lesson ? 'Lesson ' + lesson.n : '') + '</span></div>';
      html += '<div class="ph-snds">';
      sounds.forEach(function (x) {
        html += '<button type="button" class="ph-snd" data-g="' + PC.esc(x.g) + '"' +
                ' aria-label="Hear the sound ' + PC.esc(x.ipa) + ' as in ' + PC.esc(x.key) + '">' +
                '<span class="sp">' + PLAY_SVG + '</span>' +
                '<span class="g">' + PC.esc(x.g) + '</span>' +
                '<span class="i">' + PC.esc(x.ipa) + '</span>' +
                '<span class="k">' + PC.esc(x.key) + '</span>' +
                '</button>';
      });
      html += '</div>';
      html += '<div class="ph-set-f"><p class="ph-set-n">' + PC.esc(spec.note) + '</p>' +
              '<button type="button" class="ph-hear" data-set="' + spec.phase + '-' + spec.set + '">' +
              '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5 13 8 4 13.5z" fill="currentColor" stroke="none"/></svg>' +
              'Hear the set</button></div>';
      html += '</div>';
    });
    html += '</div>';
    host.innerHTML = html;
  }

  host.addEventListener('click', function (ev) {
    var setBtn = ev.target.closest('.ph-hear');
    if (setBtn) {
      var parts = setBtn.getAttribute('data-set').split('-');
      var list = D.sounds.filter(function (x) { return x.phase === +parts[0] && x.set === +parts[1]; });
      list.forEach(function (s, i) { setTimeout(function () { PC.play(s); }, i * 620); });
      return;
    }
    var btn = ev.target.closest('.ph-snd');
    if (!btn) return;
    var g = btn.getAttribute('data-g');
    var s = D.sounds.filter(function (x) { return x.g === g; })[0];
    if (!s) return;
    PC.play(s);
    btn.classList.add('is-on');
    setTimeout(function () { btn.classList.remove('is-on'); }, 420);
  });

  build();
})();
