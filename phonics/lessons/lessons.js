/* ============================================================
   The child's path: fifteen lessons, each the same five moves.
   Meet the sound, find it, blend it, build it, read it.

   One click handler on the board routes everything, so a step can
   be redrawn at any time without leaving listeners behind.
   ============================================================ */
(function () {
  'use strict';
  var PC = window.PC, D = PC.D, ART = PC.ART;
  if (!D) return;

  var pathView = document.getElementById('ph-path-view');
  var playView = document.getElementById('ph-play-view');
  var board = document.getElementById('ph-board');
  var dotsEl = document.getElementById('ph-dots');
  var lnEl = document.getElementById('ph-ln');
  var esc = PC.esc;

  var ICON = {
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.6L13 5.4v13.2L7.6 14.5H4z"/><path d="M16.6 9.2a4 4 0 0 1 0 5.6"/><path d="M19.2 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M12.5 5.5 19 12l-6.5 6.5"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.9l6.1-.9z"/></svg>',
    undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7H15a5 5 0 0 1 0 10H7"/><path d="M11 3.5 7.5 7 11 10.5"/></svg>'
  };

  var S = { lesson: null, steps: [], i: 0, sub: 0, step: null, ctx: {} };

  function soundsOf(n) { return D.sounds.filter(function (s) { return s.lv === n; }); }
  function taughtUpTo(n) { return D.sounds.filter(function (s) { return s.lv <= n; }); }
  function artWords(L) { return L.words.filter(function (w) { return !!ART[w]; }); }

  /* ---------- what a lesson is made of ---------- */
  function buildSteps(L) {
    var steps = [];
    var fresh = soundsOf(L.n);
    if (fresh.length) steps.push({ t: 'meet', sounds: fresh });

    var pool = taughtUpTo(L.n);
    var rounds = [];
    for (var i = 0; i < 6; i++) {
      var target = (i < 3 && fresh.length) ? fresh[i % fresh.length]
                 : pool[Math.floor(Math.random() * pool.length)];
      var others = PC.shuffle(pool.filter(function (s) { return s.g !== target.g; }));
      var opts = [target.g];
      for (var k = 0; k < others.length && opts.length < 4; k++) {
        if (opts.indexOf(others[k].g) < 0) opts.push(others[k].g);
      }
      rounds.push({ target: target, opts: PC.shuffle(opts) });
    }
    steps.push({ t: 'find', rounds: rounds });

    steps.push({ t: 'blend', words: PC.pick(L.words, Math.min(6, L.words.length)) });

    var art = artWords(L);
    if (art.length >= 3) steps.push({ t: 'picture', words: PC.pick(art, 2), pool: art });

    steps.push({ t: 'build', words: PC.pick(L.words, 3) });

    if (L.sentences && L.sentences.length) steps.push({ t: 'read', items: L.sentences.slice(0, 2) });
    if (L.tricky && L.tricky.length) steps.push({ t: 'tricky', items: L.tricky });
    steps.push({ t: 'done' });
    return steps;
  }

  function sizeOf(step) {
    if (!step) return 1;
    switch (step.t) {
      case 'meet': return step.sounds.length;
      case 'find': return step.rounds.length;
      case 'blend': case 'build': case 'picture': return step.words.length;
      case 'read': case 'tricky': return step.items.length;
      default: return 1;
    }
  }

  /* ---------- the path ---------- */
  function drawPath() {
    var p = PC.getProgress();
    var next = PC.nextLesson();
    var host = document.getElementById('ph-path');
    var html = '';
    D.lessons.forEach(function (L) {
      var cls = 'ph-tile';
      if (p.done[L.n]) cls += ' is-done';
      if (L.n === next) cls += ' is-now';
      var sub = /^Phase/.test(L.set) ? esc(L.set) : ('Phase ' + L.phase + ' &middot; ' + esc(L.set));
      html += '<a class="' + cls + '" href="?l=' + L.n + '" data-n="' + L.n + '">' +
              '<span class="n">' + L.n + '</span>' +
              '<span class="tt">' + esc(L.title) + '</span>' +
              '<span class="sub">' + sub + '</span></a>';
    });
    host.innerHTML = html;

    var doneCount = Object.keys(p.done).length;
    var L1 = D.lessons.filter(function (l) { return l.n === next; })[0] || D.lessons[0];
    document.getElementById('ph-continue-k').textContent = doneCount ? 'Carry on' : 'Start';
    document.getElementById('ph-continue-t').textContent = 'Lesson ' + L1.n + ' \u00b7 ' + L1.title;
    document.getElementById('ph-continue-l').textContent = L1.focus;
    document.getElementById('ph-continue').setAttribute('href', '?l=' + L1.n);
  }

  /* ---------- the board ---------- */
  function head(title, right) {
    return '<div class="ph-board-h"><b>' + esc(title) + '</b><span>' + esc(right || '') + '</span></div>';
  }
  function foot(extra) {
    return '<div class="ph-foot"><span id="ph-count"></span><div class="ph-actions">' + (extra || '') + '</div></div>';
  }
  function say(html, cls) {
    var el = document.getElementById('ph-say');
    if (!el) return;
    el.className = 'ph-say' + (cls ? ' ' + cls : '');
    el.innerHTML = html;
  }
  function drawDots() {
    var html = '';
    for (var i = 0; i < S.steps.length; i++) {
      var c = 'ph-dot';
      if (i < S.i) c += ' done'; else if (i === S.i) c += ' on';
      html += '<i class="' + c + '"></i>';
    }
    dotsEl.innerHTML = html;
  }

  function render() {
    if (!S.step) return;
    drawDots();
    S.ctx = {};
    switch (S.step.t) {
      case 'meet': meet(); break;
      case 'find': find(); break;
      case 'blend': blend(); break;
      case 'picture': picture(); break;
      case 'build': build(); break;
      case 'read': read(); break;
      case 'tricky': tricky(); break;
      case 'done': done(); break;
    }
    var c = document.getElementById('ph-count');
    if (c && S.step.t !== 'done') c.textContent = (S.sub + 1) + ' of ' + sizeOf(S.step);
  }

  function advance() {
    S.sub++;
    if (S.sub >= sizeOf(S.step)) {
      S.i++;
      S.sub = 0;
      if (S.i >= S.steps.length) S.i = S.steps.length - 1;
      S.step = S.steps[S.i];
    }
    render();
  }

  /* --- meet the sound --- */
  function meet() {
    var s = S.step.sounds[S.sub];
    var pic = PC.art(s.art);
    S.ctx.snd = s;
    board.innerHTML = head('A new sound', 'sound ' + (S.sub + 1) + ' of ' + S.step.sounds.length) +
      '<div class="ph-stage"><div class="ph-big">' +
      '<div class="g">' + esc(s.g) + '</div>' +
      '<div class="i">' + esc(s.ipa) + '</div>' +
      (pic ? '<div class="pic">' + pic + '</div>' : '') +
      '<div class="k">as in <b>' + esc(s.key) + '</b></div>' +
      '</div>' +
      '<div class="ph-actions">' +
      '<button class="ph-btn ph-btn--go" data-act="hear">' + ICON.speaker + ' Hear it</button>' +
      '<button class="ph-btn" data-act="key">Hear the word</button>' +
      '</div><p class="ph-say" id="ph-say">The sound on its own, then the word it hides in.</p></div>' +
      foot('<button class="ph-btn ph-btn--go" data-act="next">Next ' + ICON.next + '</button>');
    PC.play(s);
  }

  /* --- hear it, find it --- */
  function find() {
    var r = S.step.rounds[S.sub];
    S.ctx.target = r.target;
    S.ctx.answered = false;
    var html = head('Hear it, find it', '') +
      '<div class="ph-stage"><p class="ph-ask">Which one says <b>' + esc(r.target.ipa) + '</b>?</p>' +
      '<div class="ph-grid4">';
    r.opts.forEach(function (g) {
      html += '<button type="button" class="ph-choice" data-g="' + esc(g) + '">' + esc(g) + '</button>';
    });
    html += '</div><div class="ph-actions"><button class="ph-btn" data-act="hear">' + ICON.speaker + ' Play it again</button></div>' +
      '<p class="ph-say" id="ph-say">Listen, then tap the letters.</p></div>' + foot();
    board.innerHTML = html;
    PC.play(r.target);
  }

  /* --- blend it --- */
  function blend() {
    var w = S.step.words[S.sub];
    var lvl = S.lesson.n;
    S.ctx.word = w;
    board.innerHTML = head('Blend the sounds', (S.sub + 1) + ' of ' + S.step.words.length) +
      '<div class="ph-stage"><p class="ph-ask">Tap each sound, then push them together.</p>' +
      '<div class="ph-word" id="ph-word">' + PC.buttons(w, lvl) + '</div>' +
      '<div class="ph-actions">' +
      '<button class="ph-btn ph-btn--go" data-act="blend">Blend it</button>' +
      '<button class="ph-btn ph-btn--quiet" data-act="say-word">Hear the word</button></div>' +
      '<p class="ph-say" id="ph-say">Say it out loud yourself before you tap Blend.</p></div>' +
      foot('<button class="ph-btn" data-act="next">Next ' + ICON.next + '</button>');
  }

  /* --- which word is this picture --- */
  function picture() {
    var w = S.step.words[S.sub];
    var others = PC.shuffle(S.step.pool.filter(function (x) { return x !== w; })).slice(0, 2);
    var opts = PC.shuffle([w].concat(others));
    S.ctx.word = w;
    var html = head('Which word is it?', (S.sub + 1) + ' of ' + S.step.words.length) +
      '<div class="ph-stage"><div class="ph-big"><div class="pic">' + PC.art(w) + '</div></div>' +
      '<div class="ph-grid3">';
    opts.forEach(function (o) {
      html += '<button type="button" class="ph-choice" data-w="' + esc(o) + '" style="font-size:1.3rem">' + esc(o) + '</button>';
    });
    html += '</div><p class="ph-say" id="ph-say">Read each word, then choose.</p></div>' + foot();
    board.innerHTML = html;
  }

  /* --- build it: hear the word, make it --- */
  function build() {
    var w = S.step.words[S.sub];
    var lvl = S.lesson.n;
    var segs = PC.segment(w, lvl);
    var taught = D.sounds.filter(function (s) { return s.lv <= lvl; })
      .map(function (s) { return s.g; })
      .filter(function (g) { return segs.indexOf(g) < 0; });
    var extra = PC.shuffle(taught).slice(0, 2);
    var bank = PC.shuffle(segs.concat(extra));
    S.ctx.word = w;
    S.ctx.segs = segs;
    S.ctx.picked = [];

    var html = head('Build the word', (S.sub + 1) + ' of ' + S.step.words.length) +
      '<div class="ph-stage"><div class="ph-actions" style="padding:0 0 6px">' +
      '<button class="ph-btn" data-act="say-word">' + ICON.speaker + ' Hear the word</button></div>' +
      '<div class="ph-word" id="ph-slots">';
    segs.forEach(function () {
      html += '<span class="ph-g" style="min-width:52px;cursor:default"><b>&nbsp;</b><i class="dot" style="opacity:0"></i></span>';
    });
    html += '</div><p class="ph-ask">Which letters make it?</p><div class="ph-word" id="ph-bank">';
    bank.forEach(function (g) {
      html += '<button type="button" class="ph-g" data-g="' + esc(g) + '"><b>' + esc(g) + '</b><i class="dot" style="opacity:0"></i></button>';
    });
    html += '</div><div class="ph-actions"><button class="ph-btn ph-btn--quiet" data-act="undo">' + ICON.undo + ' Take one back</button></div>' +
      '<p class="ph-say" id="ph-say">Say the sounds in order, as you tap.</p></div>' + foot();
    board.innerHTML = html;
    PC.say(w, 0.75);
  }

  function paintSlots() {
    var slots = board.querySelectorAll('#ph-slots .ph-g b');
    Array.prototype.forEach.call(slots, function (b, i) {
      b.innerHTML = S.ctx.picked[i] ? esc(S.ctx.picked[i]) : '&nbsp;';
    });
  }

  /* --- read it --- */
  function read() {
    var item = S.step.items[S.sub];
    var words = item.s.split(/\s+/);
    S.ctx.sentence = item.s;
    var html = head('Read it out loud', (S.sub + 1) + ' of ' + S.step.items.length) +
      '<div class="ph-stage"><p class="ph-sent">';
    words.forEach(function (w) {
      var clean = w.replace(/[^A-Za-z]/g, '');
      html += '<span class="ph-w" data-w="' + esc(clean) + '">' + esc(w) + '</span> ';
    });
    html += '</p><div class="ph-actions">' +
      '<button class="ph-btn" data-act="say-sentence">' + ICON.speaker + ' Hear the sentence</button></div>' +
      '<p class="ph-say" id="ph-say">Read it out loud first. Tap any word to hear it.</p></div>' +
      foot('<button class="ph-btn ph-btn--go" data-act="next">I read it ' + ICON.next + '</button>');
    board.innerHTML = html;
  }

  /* --- the tricky words --- */
  function tricky() {
    var t = S.step.items[S.sub];
    var word = t.w, part = t.part || '';
    var shown = (part && word.indexOf(part) === 0)
      ? '<em>' + esc(part) + '</em><span>' + esc(word.slice(part.length)) + '</span>'
      : '<span>' + esc(word) + '</span>';

    var pool = [];
    D.lessons.forEach(function (l) {
      if (l.n <= S.lesson.n) (l.tricky || []).forEach(function (x) {
        if (pool.indexOf(x.w) < 0) pool.push(x.w);
      });
    });
    var others = PC.shuffle(pool.filter(function (x) { return x !== word; })).slice(0, 2);
    var opts = PC.shuffle([word].concat(others));
    S.ctx.word = word;
    S.ctx.phase = 'show';

    board.innerHTML = head('A tricky word', (S.sub + 1) + ' of ' + S.step.items.length) +
      '<div class="ph-stage"><div class="ph-trick"><div class="w">' + shown + '</div>' +
      '<p class="ph-ask" style="margin:0">' + (part ? 'The letters in purple say what they look like. The rest has to be learned by sight.' : 'This one cannot be sounded out yet. Learn it by sight.') + '</p>' +
      '<div class="ph-actions">' +
      '<button class="ph-btn" data-act="say-word">' + ICON.speaker + ' Hear it</button>' +
      '<button class="ph-btn ph-btn--go" data-act="find-tricky">Find it ' + ICON.next + '</button>' +
      '</div></div><p class="ph-say" id="ph-say"></p></div>' + foot();
    PC.say(word, 0.72);

    S.ctx.showFind = function () {
      S.ctx.phase = 'find';
      var html = head('A tricky word', (S.sub + 1) + ' of ' + S.step.items.length) +
        '<div class="ph-stage"><p class="ph-ask">Which one is <b>' + esc(word) + '</b>?</p><div class="ph-grid3">';
      opts.forEach(function (o) {
        html += '<button type="button" class="ph-choice" data-w="' + esc(o) + '" style="font-size:1.25rem">' + esc(o) + '</button>';
      });
      html += '</div><div class="ph-actions"><button class="ph-btn" data-act="say-word">' + ICON.speaker + ' Hear it again</button></div>' +
        '<p class="ph-say" id="ph-say"></p></div>' + foot();
      board.innerHTML = html;
      PC.say(word, 0.72);
    };
  }

  /* --- the end --- */
  function done() {
    var L = S.lesson;
    PC.markDone(L.n);
    var next = D.lessons.filter(function (l) { return l.n === L.n + 1; })[0];
    board.innerHTML = head('Lesson ' + L.n + ' finished', '') +
      '<div class="ph-stage"><div class="ph-done">' +
      '<div class="stars">' + ICON.star + ICON.star + ICON.star + '</div>' +
      '<h3>That is lesson ' + L.n + ' done.</h3>' +
      '<p class="ph-ask">' + esc(L.focus) + '</p>' +
      '<div class="ph-actions">' +
      (next ? '<a class="ph-btn ph-btn--go" href="?l=' + next.n + '">Lesson ' + next.n + ': ' + esc(next.title) + ' ' + ICON.next + '</a>' : '') +
      '<a class="ph-btn" href="/phonics/lessons/">All lessons</a>' +
      '</div>' +
      '<p class="ph-note" style="border:0;padding:0;margin:6px 0 0">' + (next ? 'Next up: ' + esc(next.focus) : 'That is the whole path. Read anything.') + '</p>' +
      '</div></div>';
    drawDots();
    PC.chime(true);
    drawPath();
  }

  /* ---------- one handler for the whole board ---------- */
  board.addEventListener('click', function (ev) {
    var act = ev.target.closest('[data-act]');
    if (act) {
      var a = act.getAttribute('data-act');
      if (a === 'next') { advance(); return; }
      if (a === 'hear') {
        if (S.ctx.target) PC.play(S.ctx.target);
        else if (S.ctx.snd) PC.play(S.ctx.snd);
        return;
      }
      if (a === 'key') { PC.say(S.ctx.snd.key, 0.8); return; }
      if (a === 'blend') {
        var word = document.getElementById('ph-word');
        if (word) word.classList.add('is-blended');
        setTimeout(function () { PC.say(S.ctx.word, 0.75); }, 420);
        say('Push them together: <b>' + esc(S.ctx.word) + '</b>.');
        return;
      }
      if (a === 'say-word') { PC.say(S.ctx.word, 0.75); return; }
      if (a === 'find-tricky') { if (S.ctx.showFind) S.ctx.showFind(); return; }
      if (a === 'say-sentence') { PC.say(S.ctx.sentence, 0.8); return; }
      if (a === 'undo') {
        if (S.ctx.picked && S.ctx.picked.length) { S.ctx.picked.pop(); paintSlots(); }
        return;
      }
      return;
    }

    var choice = ev.target.closest('.ph-choice');
    if (choice) {
      if (S.step.t === 'find') {
        if (S.ctx.answered) return;
        var g = choice.getAttribute('data-g');
        if (g === S.ctx.target.g) {
          S.ctx.answered = true;
          choice.classList.add('is-right');
          PC.chime(true);
          say('Yes. <b>' + esc(g) + '</b> says ' + esc(S.ctx.target.ipa) + '.', 'is-right');
          Array.prototype.forEach.call(board.querySelectorAll('.ph-choice'), function (b) { b.disabled = true; });
          setTimeout(advance, 850);
        } else {
          choice.classList.add('is-wrong');
          PC.chime(false);
          say('Not that one. Listen again.', 'is-wrong');
          setTimeout(function () { choice.classList.remove('is-wrong'); PC.play(S.ctx.target); }, 700);
        }
        return;
      }
      /* picture and tricky words: choose the word */
      if (S.step.t === 'tricky' && S.ctx.phase !== 'find') return;
      var w = choice.getAttribute('data-w');
      if (w === S.ctx.word) {
        choice.classList.add('is-right');
        PC.chime(true);
        PC.say(S.ctx.word, 0.78);
        say('Yes. ' + esc(S.ctx.word) + '.', 'is-right');
        Array.prototype.forEach.call(board.querySelectorAll('.ph-choice'), function (b) { b.disabled = true; });
        setTimeout(advance, 950);
      } else {
        choice.classList.add('is-wrong');
        PC.chime(false);
        say('Not that one. Look again.', 'is-wrong');
        setTimeout(function () { choice.classList.remove('is-wrong'); }, 700);
      }
      return;
    }

    var tile = ev.target.closest('.ph-g');
    if (tile) {
      var gr = tile.getAttribute('data-g');
      if (!gr) return;
      if (tile.closest('#ph-bank')) {
        if (!S.ctx.segs || S.ctx.picked.length >= S.ctx.segs.length) return;
        S.ctx.picked.push(gr);
        paintSlots();
        var snd = PC.soundFor(gr, S.lesson.n);
        if (snd) PC.play(snd);
        if (S.ctx.picked.length === S.ctx.segs.length) {
          if (S.ctx.picked.join('') === S.ctx.segs.join('')) {
            PC.chime(true);
            say('That is it. <b>' + esc(S.ctx.word) + '</b>.', 'is-right');
            setTimeout(function () { PC.say(S.ctx.word, 0.75); }, 250);
            setTimeout(advance, 1500);
          } else {
            PC.chime(false);
            say('Not quite. Take one back and listen again.', 'is-wrong');
            setTimeout(function () { S.ctx.picked = []; paintSlots(); }, 900);
          }
        }
        return;
      }
      if (tile.closest('#ph-word')) {
        var s2 = PC.soundFor(gr, S.lesson.n);
        tile.classList.add('is-on');
        setTimeout(function () { tile.classList.remove('is-on'); }, 400);
        if (s2) PC.play(s2); else PC.say(gr, 0.8);
        return;
      }
      return;
    }

    var wspan = ev.target.closest('.ph-w');
    if (wspan) { PC.say(wspan.getAttribute('data-w'), 0.75); }
  });

  /* ---------- opening a lesson ---------- */
  function open(n) {
    var L = D.lessons.filter(function (l) { return l.n === n; })[0];
    if (!L) return;
    S.lesson = L;
    S.steps = buildSteps(L);
    S.i = 0;
    S.sub = 0;
    var sp = /[?&]s=(\d+)/.exec(location.search);
    if (sp) S.i = Math.min(parseInt(sp[1], 10), S.steps.length - 1);
    S.step = S.steps[S.i];
    pathView.hidden = true;
    playView.hidden = false;
    lnEl.textContent = 'Lesson ' + n + ' of ' + D.lessons.length + ' \u00b7 ' + L.title;
    render();
    window.scrollTo(0, 0);
  }

  document.getElementById('ph-path').addEventListener('click', function (ev) {
    var a = ev.target.closest('.ph-tile');
    if (!a) return;
    ev.preventDefault();
    var n = parseInt(a.getAttribute('data-n'), 10);
    history.pushState({}, '', '?l=' + n);
    open(n);
  });
  document.getElementById('ph-continue').addEventListener('click', function (ev) {
    ev.preventDefault();
    var n = parseInt(this.getAttribute('href').replace('?l=', ''), 10);
    history.pushState({}, '', '?l=' + n);
    open(n);
  });
  window.addEventListener('popstate', function () {
    var m = /[?&]l=(\d+)/.exec(location.search);
    if (m) open(parseInt(m[1], 10));
    else { playView.hidden = true; pathView.hidden = false; drawPath(); }
  });

  drawPath();
  var m = /[?&]l=(\d+)/.exec(location.search);
  if (m) open(parseInt(m[1], 10));

  /* a small hook so the flow can be walked through automatically in a test */
  window.PHONICS_DEBUG = { state: S, open: open, advance: advance };
})();
