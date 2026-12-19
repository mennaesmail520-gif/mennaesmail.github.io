/* ============================================================
   Phonics - the engine shared by the three pages.
   The sounds are made in the browser with the same method the
   Library's phonetics page uses: filtered noise for the sounds
   that hiss, a buzz for the voice, and three moving resonances
   for the vowels. Real words and sentences are spoken by the
   device's own English voice.

   If Menna records the sounds herself, list them in RECORDED
   below, put the files in /phonics/sounds/, and every button
   plays her voice instead. Nothing else has to change.
   ============================================================ */
(function () {
  'use strict';

  var ART = window.PHONICS_ART || {};
  var D = window.PHONICS;

  /* ---------- where each sound is taught ---------- */
  D.sounds.forEach(function (s) {
    s.lv = null;
    for (var i = 0; i < D.lessons.length; i++) {
      if (D.lessons[i].title.split(/\s+/).indexOf(s.g) >= 0) { s.lv = D.lessons[i].n; break; }
    }
    if (s.lv === null) s.lv = 99;
  });

  function spellingsAt(n) {
    var out = [];
    D.sounds.forEach(function (s) {
      if (s.lv <= n) {
        if (out.indexOf(s.g) < 0) out.push(s.g);
        (s.alt || []).forEach(function (a) { if (out.indexOf(a) < 0) out.push(a); });
      }
    });
    return out.sort(function (a, b) { return b.length - a.length; });
  }

  /* cut a word into the graphemes a child has met, longest first */
  function segment(word, n) {
    var list = spellingsAt(n), out = [], i = 0, w = String(word).toLowerCase();
    while (i < w.length) {
      var hit = null;
      for (var k = 0; k < list.length; k++) {
        if (w.slice(i, i + list[k].length) === list[k]) { hit = list[k]; break; }
      }
      if (!hit) { out.push(w.charAt(i)); i++; continue; }
      out.push(hit); i += hit.length;
    }
    return out;
  }

  function soundFor(grapheme, n) {
    var best = null;
    D.sounds.forEach(function (s) {
      if (s.lv > n) return;
      if (s.g === grapheme && !best) best = s;
    });
    return best;
  }

  /* ---------- sound ---------- */
  var ctx = null, master = null, noise = null, muted = false;
  function ac() {
    if (ctx) return ctx;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function wake() {
    var c = ac();
    if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    return c;
  }
  function noiseBuffer() {
    var c = ac();
    if (noise) return noise;
    var len = Math.floor(c.sampleRate * 0.6);
    noise = c.createBuffer(1, len, c.sampleRate);
    var d = noise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noise;
  }
  function env(g, t, dur, peak) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.025);
    g.gain.setValueAtTime(peak, t + Math.max(0.03, dur - 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  /* a noise band: the hiss of s, sh, f, th */
  function band(t, dur, f, q, voiced, peak) {
    var c = ac();
    var s = c.createBufferSource(); s.buffer = noiseBuffer();
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    var g = c.createGain(); s.connect(bp); bp.connect(g); g.connect(master);
    env(g, t, dur, peak || 0.5);
    s.start(t); s.stop(t + dur + 0.05);
    if (voiced) buzz(t, dur, 150, (peak || 0.5) * 0.4, 300);
  }
  /* the voice: a buzz at about the pitch of a child */
  function buzz(t, dur, f0, peak, lp) {
    var c = ac();
    var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f0 || 165;
    var o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = (f0 || 165) * 1.005;
    var filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = lp || 900;
    var g = c.createGain();
    o.connect(filt); o2.connect(filt); filt.connect(g); g.connect(master);
    env(g, t, dur, peak || 0.35);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  /* the resonances that make a vowel a vowel */
  function vowel(t, dur, a, b) {
    var c = ac();
    var src = c.createOscillator(); src.type = 'sawtooth'; src.frequency.value = 165;
    var src2 = c.createOscillator(); src2.type = 'sawtooth'; src2.frequency.value = 168;
    var sum = c.createGain(); sum.gain.value = 0.42;
    src.connect(sum); src2.connect(sum);
    var out = c.createGain(); out.connect(master);
    env(out, t, dur, 0.9);
    [[0, 1, 9], [1, 0.5, 11], [2, 0.26, 13]].forEach(function (bnd) {
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = bnd[2];
      bp.frequency.setValueAtTime(a[bnd[0]], t);
      if (b) bp.frequency.linearRampToValueAtTime(b[bnd[0]], t + dur * 0.75);
      var g = c.createGain(); g.gain.value = bnd[1];
      sum.connect(bp); bp.connect(g); g.connect(out);
    });
    var low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 3400;
    src.connect(low); low.connect(out);
    src.start(t); src2.start(t); src.stop(t + dur + 0.05); src2.stop(t + dur + 0.05);
  }
  /* a stop: a moment of silence, then the release */
  function plosive(t, dur, f, q, voiced) {
    var c = ac();
    var s = c.createBufferSource(); s.buffer = noiseBuffer();
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    var g = c.createGain(); s.connect(bp); bp.connect(g); g.connect(master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.65, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    s.start(t); s.stop(t + 0.12);
    if (voiced) buzz(Math.max(0, t - 0.06), dur + 0.06, 140, 0.28, 700);
  }
  /* m, n, ng: the voice through the nose */
  function nasal(t, dur, f) {
    var c = ac();
    var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 160;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    var g = c.createGain();
    o.connect(bp); bp.connect(g); o.connect(lp); lp.connect(g); g.connect(master);
    env(g, t, dur, 0.55);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* ---------- recorded sounds ----------
     A real recording always wins over the synthesised voice. Two places are
     read, in this order:

       1. phonics/sounds/manifest.json   the published set
       2. this browser's own storage     what the recording page has kept

     The second one means she hears her own voice on her own phone the moment
     she keeps a take, before anything is published. If there is no manifest
     and nothing kept, the page synthesises as before: a missing file is not
     an error. */
  var REC = {};          /* id -> object URL */
  var player = null;

  function addRec(id, url) { if (id && url) REC[id] = url; }

  function loadManifest() {
    if (!window.fetch) return;
    try {
      fetch('/phonics/sounds/manifest.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (m) {
          if (!m) return;
          var list = (m && m.sounds) || m;
          Object.keys(list).forEach(function (id) { addRec(id, '/phonics/sounds/' + list[id]); });
        })
        .catch(function () {});
    } catch (e) {}
  }

  function idb() {
    return new Promise(function (res, rej) {
      try {
        var req = indexedDB.open('phonics-sounds', 1);
        req.onupgradeneeded = function () {
          if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files');
        };
        req.onsuccess = function () { res(req.result); };
        req.onerror = function () { rej(req.error); };
      } catch (e) { rej(e); }
    });
  }

  function loadLocal() {
    if (!window.indexedDB) return;
    idb().then(function (db) {
      var store = db.transaction('files', 'readonly').objectStore('files');
      var keys = store.getAllKeys();
      keys.onsuccess = function () {
        keys.result.forEach(function (id) {
          var got = store.get(id);
          got.onsuccess = function () {
            if (got.result) {
              var blob = got.result.blob || got.result;
              addRec(id, URL.createObjectURL(blob));
            }
          };
        });
      };
    }).catch(function () {});
  }

  function playRecorded(url) {
    try {
      if (!player) { player = new Audio(); player.preload = 'auto'; }
      player.pause();
      player.src = url;
      player.currentTime = 0;
      var p = player.play();
      if (p && p.catch) p.catch(function () {});
      return true;
    } catch (e) { return false; }
  }

  function playSound(s) {
    if (!s || muted) return;
    if (REC[s.id] && playRecorded(REC[s.id])) return;
    var c = wake(); if (!c) return;
    var t = c.currentTime + 0.06;
    switch (s.kind) {
      case 'vowel':   vowel(t, s.to ? 0.42 : 0.36, s.f, s.to); break;
      case 'fric':    band(t, 0.34, s.f, s.q, s.voiced, s.voiced ? 0.34 : 0.5); break;
      case 'plosive': plosive(t, 0.3, s.f, s.q, s.voiced); break;
      case 'nasal':   nasal(t, 0.34, s.f); break;
      case 'approx':  vowel(t, 0.3, s.f); break;
      case 'glide':   vowel(t, 0.26, s.f, [300, 900, 2400]); break;
      case 'breath':  band(t, 0.24, s.f, s.q, false, 0.3); break;
      case 'affricate':
        band(t, 0.03, s.f, 2.0, false, 0.3);
        band(t + 0.04, 0.3, s.f * 0.9, s.q, s.voiced, s.voiced ? 0.34 : 0.45);
        break;
      case 'two':
        plosive(t, 0.2, s.f, s.q, false);
        if (s.second && s.second.kind === 'fric') band(t + 0.1, 0.26, s.second.f, s.second.q, false, 0.45);
        else vowel(t + 0.08, 0.24, s.second.f);
        break;
    }
  }

  function chime(good) {
    if (muted) return;
    var c = wake(); if (!c) return;
    var t = c.currentTime + 0.02;
    (good ? [660, 880] : [300, 240]).forEach(function (f, i) {
      var o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      var g = c.createGain();
      o.connect(g); g.connect(master);
      var s = t + i * 0.09;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.18, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.22);
      o.start(s); o.stop(s + 0.25);
    });
  }

  /* ---------- the device's own voice, for real words ---------- */
  var voice = null;
  var NICE = ['serena', 'sonia', 'libby', 'kate', 'stephanie', 'moira', 'karen', 'tessa', 'fiona',
              'samantha', 'google uk english female', 'microsoft sonia', 'microsoft libby'];
  function score(v) {
    var n = (v.name || '').toLowerCase(), l = (v.lang || '').toLowerCase(), s = 0;
    if (/natural|neural|premium|enhanced/.test(n)) s += 6;
    if (/google|microsoft/.test(n)) s += 3;
    if (NICE.some(function (x) { return n.indexOf(x) >= 0; })) s += 5;
    if (/^en-gb/.test(l)) s += 4;
    else if (/^en-ie|^en-au|^en-nz/.test(l)) s += 3;
    else if (/^en-us/.test(l)) s += 2;
    else if (/^en/.test(l)) s += 1;
    if (/espeak|compact|robot|novelty/.test(n)) s -= 8;
    return /^en/.test(l) ? s : -99;
  }
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    var vs = (window.speechSynthesis.getVoices() || []).slice();
    if (!vs.length) return null;
    vs.sort(function (a, b) { return score(b) - score(a); });
    return score(vs[0]) > 0 ? vs[0] : null;
  }
  if ('speechSynthesis' in window) {
    voice = pickVoice();
    window.speechSynthesis.onvoiceschanged = function () { voice = pickVoice(); };
  }
  function say(text, rate) {
    if (muted || !('speechSynthesis' in window)) return;
    try {
      if (!voice) voice = pickVoice();
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-GB'; }
      u.rate = rate || 0.82;
      u.pitch = 1.06;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopVoice() {
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }

  /* ---------- small helpers ---------- */
  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(list, n) { return shuffle(list).slice(0, n); }
  function store(key, value) {
    try {
      if (value === undefined) { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
    return null;
  }

  /* ---------- progress ---------- */
  var PKEY = 'phonics.progress.v1';
  function getProgress() {
    var p = store(PKEY) || { done: {}, last: 0 };
    p.done = p.done || {};
    return p;
  }
  function markDone(n) {
    var p = getProgress(); p.done[n] = true; p.last = Math.max(p.last || 0, n);
    store(PKEY, p); return p;
  }
  function nextLesson() {
    var p = getProgress();
    for (var i = 0; i < D.lessons.length; i++) if (!p.done[D.lessons[i].n]) return D.lessons[i].n;
    return D.lessons.length;
  }

  /* ---------- the sound buttons ----------
     A dot under a letter that says one sound, a line under the two
     or three letters that say one. This is how the page shows a
     child where the sounds are in a word. */
  function buttons(word, level) {
    return segment(word, level).map(function (g) {
      var cls = g.length > 1 ? 'bar' : 'dot';
      return '<span class="ph-g" data-g="' + esc(g) + '"><b>' + esc(g) + '</b><i class="' + cls + '"></i></span>';
    }).join('');
  }

  function art(key) { return key && ART[key] ? ART[key] : ''; }

  loadManifest();
  loadLocal();

  window.PC = {
    D: D, ART: ART,
    segment: segment, spellingsAt: spellingsAt, soundFor: soundFor,
    play: playSound, chime: chime, say: say, stopVoice: stopVoice,
    hasRecording: function (s) { return !!(s && REC[s.id]); },
    reloadRecordings: function () { loadLocal(); },
    recordings: REC,
    setMuted: function (m) { muted = m; if (m) stopVoice(); },
    isMuted: function () { return muted; },
    el: el, esc: esc, shuffle: shuffle, pick: pick, store: store,
    getProgress: getProgress, markDone: markDone, nextLesson: nextLesson,
    buttons: buttons, art: art
  };
})();
