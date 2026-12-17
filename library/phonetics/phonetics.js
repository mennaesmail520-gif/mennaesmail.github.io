/* ============================================================
   Phonetics — the page's own machinery.
   Every sound on this page is made here, in the browser, with
   Web Audio. Nothing is downloaded and nothing is recorded.
   ============================================================ */
(function () {
    'use strict';

    var PH = window.PH;
    var QUIZ = window.PH_QUIZ;
    var NS = 'http://www.w3.org/2000/svg';
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Nothing on this page may make a sound until the visitor presses something.
       Every entry path loads the same code, so one flag guards them all. */
    var allowSound = false;
    function armSound() { allowSound = true; }
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
        window.addEventListener(ev, armSound, { passive: true });
    });

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
    function svg(tag, attrs, parent) {
        var e = document.createElementNS(NS, tag);
        for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(e);
        return e;
    }
    function h(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }
    function setText(node, text) { if (node) node.textContent = text; }

    /* ---------- the sound engine ---------- */
    var actx = null, master = null, noiseBuf = null;

    function ctx() {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!actx) {
            try {
                actx = new AC();
                master = actx.createGain();
                master.gain.value = 0.8;
                master.connect(actx.destination);
            } catch (e) { return null; }
        }
        if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
        return actx;
    }

    function noise(c) {
        if (!noiseBuf) {
            var len = Math.floor(c.sampleRate * 1.5);
            noiseBuf = c.createBuffer(1, len, c.sampleRate);
            var d = noiseBuf.getChannelData(0);
            for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        return noiseBuf;
    }

    /* a short noise burst: the release of a stop */
    function burst(t, dur, freq, q, peak) {
        var c = ctx(); if (!c) return;
        var s = c.createBufferSource(); s.buffer = noise(c);
        var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
        var g = c.createGain();
        s.connect(bp); bp.connect(g); g.connect(master);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.start(t); s.stop(t + dur + 0.03);
    }

    /* noise that rubs or hisses */
    function fric(t, dur, freq, q, peak, voiced) {
        var c = ctx(); if (!c) return;
        var s = c.createBufferSource(); s.buffer = noise(c);
        var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
        var g = c.createGain();
        s.connect(bp); bp.connect(g); g.connect(master);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.02);
        g.gain.setValueAtTime(peak, t + dur - 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.start(t); s.stop(t + dur + 0.03);
        if (voiced) buzz(t, dur, 104, peak * 0.5);
    }

    /* the buzz of the vocal folds */
    function buzz(t, dur, freq, peak) {
        var c = ctx(); if (!c) return;
        var base = freq || 108;
        var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 0.5;
        var g = c.createGain();
        [[1, 1], [2, 0.25]].forEach(function (p) {
            var o = c.createOscillator();
            o.type = 'sine';
            o.frequency.value = base * p[0];
            var gg = c.createGain(); gg.gain.value = p[1];
            o.connect(gg); gg.connect(lp);
            o.start(t); o.stop(t + dur + 0.05);
        });
        lp.connect(g); g.connect(master);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.02);
        g.gain.setValueAtTime(peak, t + Math.max(0.03, dur - 0.03));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }

    /* a vowel: three resonances over a voiced source */
    function vowel(t, dur, f1, f2, f3, glide, pitch) {
        var c = ctx(); if (!c) return;
        var f0 = pitch || 116;
        var src = c.createGain();
        src.gain.value = 1;
        /* a soft harmonic series: enough partials for the formants to shape,
           each one quiet, so the result is a vowel and not a buzz */
        for (var hn = 1; hn <= 26; hn++) {
            var o = c.createOscillator();
            o.type = 'sine';
            o.frequency.value = f0 * hn;
            var g = c.createGain();
            g.gain.value = Math.pow(hn, -1.45);
            o.connect(g); g.connect(src);
            o.start(t); o.stop(t + dur + 0.05);
        }
        var o = src;
        var out = c.createGain();
        out.gain.setValueAtTime(0.0001, t);
        out.gain.linearRampToValueAtTime(1.5, t + 0.03);
        out.gain.setValueAtTime(1.5, t + dur - 0.06);
        out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        out.connect(master);
        var bands = [[f1, 1, 7], [f2, 0.62, 9], [f3, 0.24, 11]];
        bands.forEach(function (b, i) {
            var bp = c.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = b[0];
            bp.Q.value = b[2];
            var g = c.createGain();
            g.gain.value = b[1];
            o.connect(bp); bp.connect(g); g.connect(out);
            if (glide) {
                bp.frequency.setValueAtTime(b[0], t + 0.02);
                bp.frequency.linearRampToValueAtTime(glide[i] || b[0], t + dur - 0.04);
            }
        });
    }

    /* The hum: a quiet sung "ahh" that follows the drawn line.
       Additive sines only, no noise, no sawtooth, a slow attack and release,
       and a flat middle, so nothing clicks and nothing wobbles. */
    function hum(points, dur) {
        if (!allowSound) return 0;
        var c = ctx(); if (!c) return 0;
        dur = dur || 1.5;
        var t = c.currentTime + 0.08;
        var lo = 146, hi = 232;                 /* a comfortable voice, an octave above a man's hum */
        function pitch(y) { return hi - (hi - lo) * Math.max(0, Math.min(1, y)); }
        var out = c.createGain();
        var soft = c.createBiquadFilter();
        soft.type = 'lowpass';
        soft.frequency.value = 1600;
        soft.Q.value = 0.4;
        out.connect(soft); soft.connect(master);
        var parts = [[1, 1.0], [2, 0.22], [3, 0.08], [4, 0.03]];
        var last = points.length - 1;
        parts.forEach(function (p) {
            var o = c.createOscillator();
            o.type = 'sine';
            o.frequency.setValueAtTime(pitch(points[0][1]) * p[0], t);
            for (var i = 1; i <= last; i++) {
                o.frequency.linearRampToValueAtTime(pitch(points[i][1]) * p[0], t + dur * (i / last));
            }
            var g = c.createGain();
            g.gain.value = p[1];
            o.connect(g); g.connect(out);
            o.start(t); o.stop(t + dur + 0.3);
        });
        var peak = 0.13;
        out.gain.setValueAtTime(0, t);
        out.gain.linearRampToValueAtTime(peak, t + 0.13);
        out.gain.setValueAtTime(peak, t + dur - 0.22);
        out.gain.linearRampToValueAtTime(0, t + dur);
        return dur;
    }

    /* the browser's own English voice, when it has one */
    var voice = null;
    var NICE = ['samantha', 'serena', 'daniel', 'moira', 'karen', 'libby', 'sonia', 'tessa',
                'fiona', 'kate', 'stephanie', 'allison', 'ava', 'susan', 'google uk english female',
                'google us english', 'microsoft sonia', 'microsoft libby', 'microsoft natasha'];
    function scoreVoice(v) {
        var n = (v.name || '').toLowerCase(), lang = (v.lang || '').toLowerCase(), s = 0;
        if (/natural|neural|premium|enhanced/.test(n)) s += 6;
        if (/google|microsoft/.test(n)) s += 3;
        if (NICE.some(function (x) { return n.indexOf(x) >= 0; })) s += 5;
        if (/^en-gb/.test(lang)) s += 4;
        else if (/^en-au|^en-ie|^en-nz/.test(lang)) s += 3;
        else if (/^en-us/.test(lang)) s += 2;
        else if (/^en/.test(lang)) s += 1;
        if (/espeak|compact|robot|novelty|zarvox|albert|bad news|bells|bubbles/.test(n)) s -= 8;
        if (/^en/.test(lang) && s < 1) s = 1;
        return /^en/.test(lang) ? s : -99;
    }
    function pickVoice() {
        if (!('speechSynthesis' in window)) return null;
        var vs = (window.speechSynthesis.getVoices() || []).slice();
        if (!vs.length) return null;
        vs.sort(function (a, b) { return scoreVoice(b) - scoreVoice(a); });
        return vs[0] && scoreVoice(vs[0]) > 0 ? vs[0] : null;
    }
    if ('speechSynthesis' in window) {
        voice = pickVoice();
        window.speechSynthesis.onvoiceschanged = function () { voice = pickVoice(); };
    }
    function voiceName() { return voice ? voice.name : 'the device voice'; }

    function saySeq(lines, rate) {
        if (!allowSound) return;
        if (!('speechSynthesis' in window)) return;
        try {
            if (!voice) voice = pickVoice();
            window.speechSynthesis.cancel();
            lines.forEach(function (t) {
                var u = new SpeechSynthesisUtterance(t);
                if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-GB'; }
                u.rate = rate || 0.94;
                window.speechSynthesis.speak(u);
            });
        } catch (e) {}
    }

    /* the sentence is spoken by the device's own English voice, and it is the
       punctuation that carries the tune: a full stop falls, a question mark rises */
    function sayTune(text, rate) {
        return say(text, rate || 0.94);
    }

    function say(text, rate, pitch) {
        if (!allowSound) return false;
        if (!('speechSynthesis' in window)) return false;
        try {
            var u = new SpeechSynthesisUtterance(text);
            if (!voice) voice = pickVoice();
            if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-GB'; }
            u.rate = rate || 0.95;
            if (pitch) u.pitch = pitch;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(u);
            return true;
        } catch (e) { return false; }
    }

    /* ============================================================
       1. The sound lab: the front view, /p/ against /b/
       ============================================================ */
    var lab = (function () {
        var face = $('#ph-face');
        if (!face) return null;
        var upper = $('#ph-upper'), lower = $('#ph-lower');
        var interior = $('#ph-interior'), clipE = $('#ph-clip-e'), teeth = $('#ph-teeth');
        var airLayer = $('#ph-air'), statusEl = $('#ph-status');
        var plays = $$('.ph-play');
        var both = $('#ph-both');
        var LEAD = 20, CLOSE = 80, TOTAL = 780;
        var OPEN_P = 10, OPEN_B = 6;
        var raf = 0, airEls = [], pressure = null;
        var t1 = 0, t2 = 0, t3 = 0;

        function clearAir() {
            airEls.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
            airEls.length = 0; pressure = null;
        }
        function make(tag, attrs) {
            var e = svg(tag, attrs, airLayer); airEls.push(e); return e;
        }
        function easeOut(p) { return 1 - Math.pow(1 - p, 2.1); }
        function openAmount(kind, dt) {
            var max = kind === 'p' ? OPEN_P : OPEN_B;
            var rise = 45, hold = kind === 'p' ? 80 : 45, fall = kind === 'p' ? 175 : 130;
            if (dt < 0) return 0;
            if (dt < rise) return max * (dt / rise);
            if (dt < rise + hold) return max;
            if (dt < rise + hold + fall) return max * (1 - (dt - rise - hold) / fall);
            return 0;
        }
        function applyMouth(open) {
            lower.setAttribute('transform', 'translate(0,' + (open * 0.86).toFixed(2) + ')');
            upper.setAttribute('transform', 'translate(0,' + (-open * 0.14).toFixed(2) + ')');
            var ry = open * 0.62;
            interior.setAttribute('ry', ry.toFixed(2));
            clipE.setAttribute('ry', ry.toFixed(2));
            teeth.setAttribute('y', (309 - ry).toFixed(2));
        }
        /* the sound is a real word in the device's own voice; the drawing is
           what the class watches, so the two start on the same beat */
        function soundP() { say('pea', 0.9); }
        function soundB() { say('bee', 0.9); }
        function runAir(kind, rel) {
            var big = kind === 'p';
            var rings = big
                ? [{ d: 0, max: 94, w: 6, op: 1, dur: 430 }, { d: 65, max: 72, w: 4, op: 0.55, dur: 390 }]
                : [{ d: 0, max: 46, w: 2.4, op: 0.5, dur: 220 }];
            var puff = big ? { max: 98, dur: 440, op: 1 } : { max: 40, dur: 260, op: 0.5 };
            var streakCount = big ? (reduced ? 0 : 12) : 0;
            var flashDur = big ? 150 : 110;

            var els = { rings: [], puff: null, dots: [], flash: null }, i;
            rings.forEach(function (r) {
                els.rings.push({
                    spec: r,
                    el: make('circle', { cx: 210, cy: 308, r: 20, fill: 'none', stroke: '#6e55db', 'stroke-width': r.w, 'stroke-linecap': 'round', opacity: 0 })
                });
            });
            els.flash = make('circle', { cx: 210, cy: 308, r: 6, fill: '#8b74f0', opacity: 0 });
            els.puff = make('circle', { cx: 210, cy: 308, r: 20, fill: 'url(#ph-puff-grad)', opacity: 0 });
            for (i = 0; i < streakCount; i++) {
                els.dots.push({
                    angle: (i / streakCount) * Math.PI * 2 + 0.3,
                    dist: 0.55 + (i % 3) * 0.2,
                    delay: (i % 3) * 26,
                    dur: 360 + (i % 3) * 80,
                    el: make('line', { x1: 210, y1: 308, x2: 210, y2: 308, stroke: '#6e55db', 'stroke-width': 4.5, 'stroke-linecap': 'round', opacity: 0 })
                });
            }
            pressure = make('ellipse', { cx: 210, cy: 308, rx: 12, ry: 7, fill: '#6e55db', opacity: 0 });

            function frame() {
                var now = performance.now(), dt = now - rel, p, i2;
                applyMouth(openAmount(kind, dt));

                if (dt < 0) {
                    var build = (dt + CLOSE) / CLOSE;
                    pressure.setAttribute('opacity', (0.45 * build).toFixed(3));
                    pressure.setAttribute('rx', (12 + 8 * build).toFixed(2));
                    pressure.setAttribute('ry', (7 + 4 * build).toFixed(2));
                } else {
                    pressure.setAttribute('opacity', '0');
                }

                if (dt < flashDur) {
                    var fp = dt / flashDur;
                    els.flash.setAttribute('r', (7 + 22 * fp).toFixed(2));
                    els.flash.setAttribute('opacity', (0.55 * (1 - fp)).toFixed(3));
                } else {
                    els.flash.setAttribute('opacity', 0);
                }

                els.rings.forEach(function (r) {
                    var q = (dt - r.spec.d) / r.spec.dur;
                    if (q < 0 || q > 1) { r.el.setAttribute('opacity', 0); return; }
                    r.el.setAttribute('r', (26 + (r.spec.max - 26) * easeOut(q)).toFixed(2));
                    r.el.setAttribute('opacity', (r.spec.op * Math.sin(Math.PI * Math.min(1, q * 1.08))).toFixed(3));
                });

                p = dt / puff.dur;
                if (p < 0 || p > 1) {
                    els.puff.setAttribute('opacity', 0);
                } else {
                    els.puff.setAttribute('r', (34 + (puff.max - 34) * easeOut(p)).toFixed(2));
                    els.puff.setAttribute('opacity', (puff.op * 0.8 * Math.sin(Math.PI * Math.min(1, p * 1.08))).toFixed(3));
                }

                els.dots.forEach(function (d) {
                    var dp = (dt - d.delay) / d.dur;
                    if (dp < 0 || dp > 1) { d.el.setAttribute('opacity', 0); return; }
                    var r0 = 38 + d.dist * 30 * easeOut(dp);
                    var len = 10 + 14 * dp;
                    var ca = Math.cos(d.angle), sa = Math.sin(d.angle) * 0.84;
                    d.el.setAttribute('x1', (210 + ca * r0).toFixed(2));
                    d.el.setAttribute('y1', (308 + sa * r0).toFixed(2));
                    d.el.setAttribute('x2', (210 + ca * (r0 + len)).toFixed(2));
                    d.el.setAttribute('y2', (308 + sa * (r0 + len)).toFixed(2));
                    d.el.setAttribute('opacity', (0.7 * Math.sin(Math.PI * Math.min(1, dp * 1.05))).toFixed(3));
                });

                if (dt < TOTAL) {
                    raf = requestAnimationFrame(frame);
                } else {
                    applyMouth(0);
                    clearAir();
                }
            }
            raf = requestAnimationFrame(frame);
        }

        function setStatus(kind, btn) {
            if (statusEl) {
                statusEl.classList.add('is-live');
                setText(statusEl, kind === 'p' ? 'Lips shut · air building' : 'Lips shut · folds buzzing');
                clearTimeout(t1); clearTimeout(t2);
                t1 = setTimeout(function () {
                    setText(statusEl, kind === 'p' ? 'Air out · strong puff' : 'Out · small puff');
                }, LEAD + CLOSE);
                t2 = setTimeout(function () {
                    setText(statusEl, 'Press a sound');
                    statusEl.classList.remove('is-live');
                }, 2400);
            }
            plays.forEach(function (b) { b.classList.remove('is-live'); });
            if (btn) btn.classList.add('is-live');
            clearTimeout(t3);
            t3 = setTimeout(function () { plays.forEach(function (b) { b.classList.remove('is-live'); }); }, 780);
        }
        function press(kind, btn) {
            var now = performance.now();
            var t0 = now + LEAD, rel = t0 + CLOSE;
            cancelAnimationFrame(raf); clearAir();
            if (kind === 'p') soundP(); else soundB();
            runAir(kind, rel);
            setStatus(kind, btn);
        }
        plays.forEach(function (btn) {
            btn.addEventListener('click', function () { press(btn.getAttribute('data-sound'), btn); });
        });
        if (both) {
            both.addEventListener('click', function () {
                press('p', plays[0]);
                setTimeout(function () { press('b', plays[1]); }, 980);
            });
        }
        document.addEventListener('keydown', function (e) {
            if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
            var t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
            if (document.body.dataset.phLab !== 'on') return;
            var k = (e.key || '').toLowerCase();
            if (k === 'p') press('p', plays[0]);
            else if (k === 'b') press('b', plays[1]);
        });
        applyMouth(0);
        return { press: press };
    })();

    /* ============================================================
       2. The vocal tract: eight places, one moving tongue
       ============================================================ */
    var FORMANT = {
        'i:': [285, 2250, 3000], 'i': [400, 1920, 2600], 'e': [550, 1770, 2500],
        'ae': [690, 1660, 2450], 'v': [620, 1200, 2400], 'o': [590, 920, 2350],
        'u': [450, 1020, 2300], 'schwa': [500, 1500, 2400], 'a:': [750, 1050, 2350],
        'o:': [450, 800, 2300], 'u:': [300, 870, 2250], 'er:': [500, 1350, 2350]
    };
    var DIPH = {
        'ei': ['e', 'i'], 'ai': ['a:', 'i'], 'oi': ['o:', 'i'], 'au': ['a:', 'u'],
        'eu': ['schwa', 'u'], 'ie': ['i', 'schwa'], 'ee': ['e', 'schwa'], 'ue': ['u', 'schwa']
    };
    function vowelSound(id, dur) {
        if (!allowSound) return;
        var c = ctx(); if (!c) return;
        var t = c.currentTime + 0.04;
        if (DIPH[id]) {
            var a = FORMANT[DIPH[id][0]], b = FORMANT[DIPH[id][1]];
            vowel(t, dur || 0.42, a[0], a[1], a[2], [b[0], b[1], b[2]]);
        } else {
            var f = FORMANT[id] || FORMANT.schwa;
            vowel(t, dur || 0.36, f[0], f[1], f[2]);
        }
    }

    var tract = (function () {
        var host = $('#ph-tract');
        if (!host) return null;
        var tongue = $('#ph-tongue'), contact = $('#ph-contact'), tipDot = $('#ph-tipdot');
        var air = $('#ph-tract-air');
        var chips = $$('.ph-chip[data-place]');
        var outName = $('#ph-place-name'), outAr = $('#ph-place-ar'), outSounds = $('#ph-place-sounds');
        var outActive = $('#ph-place-active'), outWhere = $('#ph-place-where');
        var outPart = $('#ph-place-part');
        var current = PH.places[3];

        function setPlace(p, play) {
            current = p;
            var cx = (p.contact && p.contact[0]) || 316;
            var cy = (p.contact && p.contact[1]) || 204;
            var part = p.part || 'tip';
            /* the words first, so the panel is never left describing another place */
            setText(outName, p.en);
            setText(outAr, p.ar);
            setText(outSounds, p.sounds);
            setText(outActive, p.active);
            setText(outPart, part.charAt(0).toUpperCase() + part.slice(1));
            setText(outWhere, p.where);
            /* then the drawing, which cannot take the words down with it */
            try {
                chips.forEach(function (c) { c.classList.toggle('is-on', c.getAttribute('data-place') === p.id); });
                $$('[id^="ph-part-"]', document).forEach(function (el) {
                    var on = el.id === 'ph-part-' + part;
                    el.setAttribute('fill', on ? 'rgb(110 85 219 / .26)' : 'transparent');
                    el.setAttribute('stroke', on ? 'rgb(110 85 219 / .55)' : 'none');
                    el.setAttribute('stroke-width', on ? '1.4' : '0');
                });
                $$('[id^="ph-lbl-"]', document).forEach(function (el) {
                    var on = el.id === 'ph-lbl-' + part;
                    el.setAttribute('font-weight', on ? '700' : '400');
                    el.setAttribute('fill', on ? '#4a35b8' : '#8a6f68');
                });
                if (contact) { contact.setAttribute('cx', cx); contact.setAttribute('cy', cy); contact.setAttribute('r', p.id === 'glottal' ? 8 : 6); }
                if (air) {
                    var dAir = (p.id === 'glottal')
                        ? 'M128,380 C124,364 122,352 124,340 C124,334 126,330 126,326'
                        : 'M128,380 C122,356 118,330 116,304 C114,278 116,252 122,230 C128,212 138,196 152,184 C170,168 200,158 240,156 C272,155 296,160 ' + (cx - 10) + ',' + (cy + 10);
                    air.setAttribute('d', dAir);
                }
            } catch (e) {}
            if (play) playPlace(p);
        }
        function playPlace(p) {
            say(p.word, 0.88);
            if (air) {
                air.classList.remove('is-run');
                void air.getBoundingClientRect();
                air.classList.add('is-run');
                setTimeout(function () { air.classList.remove('is-run'); }, 900);
            }
        }
        chips.forEach(function (c) {
            c.addEventListener('click', function () {
                var p = PH.places.filter(function (x) { return x.id === c.getAttribute('data-place'); })[0];
                if (p) setPlace(p, true);
            });
        });
        setTimeout(function () { setPlace(current, false); }, 0);
        $$('[data-place-link]').forEach(function (b) {
            b.addEventListener('click', function () {
                var p = PH.places.filter(function (x) { return x.id === b.getAttribute('data-place-link'); })[0];
                if (p) setPlace(p, true);
            });
        });
        setPlace(current, false);
        return { setPlace: setPlace };
    })();

    /* ============================================================
       3. The vowel chart
       ============================================================ */
    (function () {
        var host = $('#ph-vchart');
        if (!host) return;
        var W = 520, H = 300;
        var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'The vowel chart: front on the left, close at the top' }, host);
        var pad = { l: 54, r: 24, t: 26, b: 46 };
        function px(x) { return pad.l + x * (W - pad.l - pad.r); }
        function py(y) { return pad.t + y * (H - pad.t - pad.b); }
        /* the trapezoid */
        var trap = 'M ' + px(0.02) + ' ' + py(0.02) + ' L ' + px(0.98) + ' ' + py(0.02) +
                   ' L ' + px(0.8) + ' ' + py(0.98) + ' L ' + px(0.2) + ' ' + py(0.98) + ' Z';
        svg('path', { d: trap, fill: 'rgb(110 85 219 / .05)', stroke: '#c9bdf2', 'stroke-width': 1.6 }, s);
        [['Close', 0.06], ['Half-close', 0.34], ['Half-open', 0.66], ['Open', 0.94]].forEach(function (r) {
            svg('text', { x: pad.l - 10, y: py(r[1]) + 4, 'text-anchor': 'end', fill: '#8d8799', 'font-family': "'Instrument Sans',sans-serif", 'font-size': 10.5 }, s).textContent = r[0];
        });
        [['Front', 0.1], ['Central', 0.5], ['Back', 0.9]].forEach(function (c) {
            svg('text', { x: px(c[1]), y: H - 18, 'text-anchor': 'middle', fill: '#8d8799', 'font-family': "'Instrument Sans',sans-serif", 'font-size': 10.5 }, s).textContent = c[0];
        });

        var groups = { mono: svg('g', {}, s), dip: svg('g', {}, s) };
        var active = null;
        var outIpa = $('#ph-v-ipa'), outMeta = $('#ph-v-meta'), outTongue = $('#ph-v-tongue'), outLips = $('#ph-v-lips'), outWords = $('#ph-v-words');
        var dipWrap = $('#ph-v-dip');

        function show(v) {
            active = v.id;
            $$('.ph-vdot', s).forEach(function (d) { d.classList.toggle('is-on', d.getAttribute('data-v') === v.id); });
            $$('.ph-vdip button', document).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v') === v.id); });
            setText(outIpa, v.ipa);
            setText(outMeta, (v.kind === 'diphthong' ? 'Diphthong · ' + v.glide : (v.kind === 'long' ? 'Long vowel' : 'Short vowel') + ' · ' + v.height + ' ' + v.backness + (v.rounded ? ' · rounded' : ' · unrounded')));
            setText(outTongue, v.tongue);
            setText(outLips, v.lips);
            if (outWords) {
                outWords.innerHTML = '';
                v.examples.forEach(function (ex) {
                    var w = h('span', 'ph-word');
                    w.innerHTML = '<span class="b">' + ex.before + '</span><span class="t">' + ex.target + '</span><span class="a">' + ex.after + '</span>';
                    w.style.cssText = 'display:inline-flex;gap:1px;padding:5px 9px;border:1px solid #e2dbca;border-radius:8px;background:#fff;font:400 14px/1 var(--font-text);cursor:pointer';
                    w.addEventListener('click', function () { say(ex.before + ex.target + ex.after, 0.9); });
                    outWords.appendChild(w);
                });
            }
            if (v.examples && v.examples[0]) say(v.examples[0].before + v.examples[0].target + v.examples[0].after, 0.88);
        }

        PH.vowels.forEach(function (v) {
            var g = svg('g', { 'data-v': v.id, class: 'ph-vdot', style: 'cursor:pointer' }, v.kind === 'diphthong' ? groups.dip : groups.mono);
            var x = px(v.chart[0]), y = py(v.chart[1]);
            if (v.kind === 'diphthong' && v.chartTo) {
                svg('line', { x1: x, y1: y, x2: px(v.chartTo[0]), y2: py(v.chartTo[1]), stroke: '#b3a8f0', 'stroke-width': 1.6, 'stroke-dasharray': '3 4' }, g);
                svg('circle', { cx: px(v.chartTo[0]), cy: py(v.chartTo[1]), r: 2.6, fill: '#b3a8f0' }, g);
            }
            svg('circle', { cx: x, cy: y, r: 13, fill: 'transparent' }, g);
            var dot = svg('circle', { cx: x, cy: y, r: v.kind === 'long' ? 6.5 : 5, fill: '#fff', stroke: '#6e55db', 'stroke-width': 2 }, g);
            var label = svg('text', {
                x: x + (v.chart[0] > 0.7 ? -16 : 16), y: y + 5,
                'text-anchor': v.chart[0] > 0.7 ? 'end' : 'start',
                fill: '#241d1d', 'font-family': "'Instrument Serif',Georgia,serif", 'font-size': 15
            }, g);
            label.textContent = v.ipa;
            g.addEventListener('click', function () { show(v); });
            g.addEventListener('mouseenter', function () { dot.setAttribute('r', 8); });
            g.addEventListener('mouseleave', function () { dot.setAttribute('r', v.kind === 'long' ? 6.5 : 5); });
        });

        if (dipWrap) {
            PH.vowels.filter(function (v) { return v.kind === 'diphthong'; }).forEach(function (v) {
                var b = h('button', '', v.ipa);
                b.setAttribute('data-v', v.id);
                var g = h('span', 'g', v.glide);
                b.appendChild(g);
                b.addEventListener('click', function () { show(v); });
                dipWrap.appendChild(b);
            });
        }
        show(PH.vowels[0]);
    })();

    /* ============================================================
       4. The chart inside the mouth
       ============================================================ */
    (function () {
        var host = $('#ph-mouth-chart');
        if (!host) return;
        var W = 460, H = 340;
        var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'The vowel trapezoid drawn inside a side view of the mouth, with a dot you can drag' }, host);
        /* the mouth: palate above, tongue below, the space between is the chart */
        svg('path', { d: 'M 60 96 C 130 64 250 58 330 74 C 372 82 396 96 404 112', fill: 'none', stroke: '#3b2f2b', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, s);
        svg('path', { d: 'M 60 240 C 120 262 220 268 300 252 C 344 244 376 230 396 212', fill: 'none', stroke: '#c99a92', 'stroke-width': 9, 'stroke-linecap': 'round' }, s);
        svg('path', { d: 'M 404 112 C 412 130 412 152 404 176', fill: 'none', stroke: '#3b2f2b', 'stroke-width': 2.4 }, s);
        svg('text', { x: 60, y: 40, fill: '#8d8799', 'font-family': "'Instrument Sans',sans-serif", 'font-size': 10.5, 'letter-spacing': 1 }, s).textContent = 'PALATE';
        svg('text', { x: 60, y: 300, fill: '#b08c86', 'font-family': "'Instrument Sans',sans-serif", 'font-size': 10.5, 'letter-spacing': 1 }, s).textContent = 'TONGUE';

        var pad = { l: 96, r: 92, t: 96, b: 96 };
        function px(x) { return pad.l + x * (W - pad.l - pad.r); }
        function py(y) { return pad.t + y * (H - pad.t - pad.b); }
        var trap = 'M ' + px(0.02) + ' ' + py(0.04) + ' L ' + px(0.96) + ' ' + py(0.04) +
                   ' L ' + px(0.8) + ' ' + py(0.96) + ' L ' + px(0.22) + ' ' + py(0.96) + ' Z';
        svg('path', { d: trap, fill: 'rgb(110 85 219 / .06)', stroke: '#c9bdf2', 'stroke-width': 1.6 }, s);

        var dots = [];
        PH.vowels.filter(function (v) { return v.kind !== 'diphthong'; }).forEach(function (v) {
            var g = svg('g', { style: 'cursor:pointer' }, s);
            var c = svg('circle', { cx: px(v.chart[0]), cy: py(v.chart[1]), r: 5, fill: '#fff', stroke: '#6e55db', 'stroke-width': 1.8 }, g);
            var t = svg('text', { x: px(v.chart[0]) + 9, y: py(v.chart[1]) + 4, fill: '#514746', 'font-family': 'Georgia,serif', 'font-size': 12 }, g);
            t.textContent = v.ipa;
            g.addEventListener('click', function () { place(px(v.chart[0]), py(v.chart[1])); });
            dots.push({ v: v, c: c, x: px(v.chart[0]), y: py(v.chart[1]) });
        });

        var handle = svg('circle', { cx: px(0.05), cy: py(0.06), r: 8, fill: '#6e55db', stroke: '#fff', 'stroke-width': 2, style: 'cursor:grab' }, s);
        var label = $('#ph-mouth-read');
        var current = null;

        function nearest(x, y) {
            var best = dots[0], d = Infinity;
            dots.forEach(function (o) { var dd = Math.hypot(o.x - x, o.y - y); if (dd < d) { d = dd; best = o; } });
            return best;
        }
        function place(x, y, play) {
            handle.setAttribute('cx', x); handle.setAttribute('cy', y);
            var n = nearest(x, y);
            dots.forEach(function (o) { o.c.setAttribute('r', o === n ? 7 : 5); o.c.setAttribute('fill', o === n ? '#6e55db' : '#fff'); });
            if (label) label.textContent = n.v.ipa + ' · ' + n.v.height + ' ' + n.v.backness + (n.v.rounded ? ' · rounded' : ' · unrounded');
            if (play && (!current || current !== n.v.id)) { current = n.v.id; }
            else if (!play) current = n.v.id;
        }
        function toSvg(e) {
            var r = s.getBoundingClientRect();
            var x = (e.clientX - r.left) / r.width * W;
            var y = (e.clientY - r.top) / r.height * H;
            return [Math.max(pad.l - 20, Math.min(W - pad.r + 20, x)), Math.max(pad.t - 20, Math.min(H - pad.b + 20, y))];
        }
        var dragging = false;
        function down(e) { dragging = true; var p = toSvg(e); place(p[0], p[1], true); e.preventDefault(); }
        function move(e) { if (!dragging) return; var p = toSvg(e); place(p[0], p[1], true); e.preventDefault(); }
        function up() {
            if (!dragging) return;
            dragging = false;
            var n = nearest(parseFloat(handle.getAttribute('cx')), parseFloat(handle.getAttribute('cy')));
            if (n && n.v.examples && n.v.examples[0]) say(n.v.examples[0].before + n.v.examples[0].target + n.v.examples[0].after, 0.88);
        }
        s.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        place(px(0.05), py(0.06), false);

        var slide = $('#ph-slide');
        if (slide) {
            slide.addEventListener('click', function () {
                var a = FORMANT['i:'], b = FORMANT['u:'];
                var c = ctx(); if (!c) return;
                vowel(c.currentTime + 0.05, 1.1, a[0], a[1], a[2], [b[0], b[1], b[2]]);
                var t0 = performance.now();
                function step() {
                    var p = Math.min(1, (performance.now() - t0) / 1100);
                    var x = px(0.05 + (0.95 - 0.05) * p), y = py(0.06 + (0.06 - 0.06) * p);
                    handle.setAttribute('cx', x); handle.setAttribute('cy', y);
                    if (p < 1) requestAnimationFrame(step); else place(x, y, false);
                }
                requestAnimationFrame(step);
            });
        }
    })();

    /* ============================================================
       5. Intonation: the line, the hum, the meaning
       ============================================================ */
    (function () {
        var host = $('#ph-contour');
        if (!host) return;
        var W = 560, H = 210, pad = { l: 26, r: 26, t: 22, b: 34 };
        var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'The melody: a line you can move, one point per word' }, host);
        function px(x) { return pad.l + x * (W - pad.l - pad.r); }
        function py(y) { return pad.t + y * (H - pad.t - pad.b); }
        svg('line', { x1: pad.l, y1: py(0.5), x2: W - pad.r, y2: py(0.5), stroke: '#efe8d7', 'stroke-width': 1 }, s);
        var path = svg('path', { d: '', fill: 'none', stroke: '#6e55db', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s);
        var pts = PH.tunes[0].points.map(function (p) { return [p[0], p[1]]; });
        var circles = [];
        var words = ['I’d', 'like', 'a', 'cup', 'of', 'tea'];
        var outLabel = $('#ph-tune-label'), outLong = $('#ph-tune-long');
        var chips = $$('.ph-tunes .ph-btn');

        words.forEach(function (w, i) {
            svg('text', { x: px((i + 0.5) / words.length), y: H - 12, 'text-anchor': 'middle', fill: '#8d8799', 'font-family': "'Instrument Sans',sans-serif", 'font-size': 12 }, s).textContent = w;
        });
        function draw() {
            var d = 'M ' + px(pts[0][0]) + ' ' + py(pts[0][1]);
            for (var i = 1; i < pts.length; i++) {
                var x0 = px(pts[i - 1][0]), y0 = py(pts[i - 1][1]), x1 = px(pts[i][0]), y1 = py(pts[i][1]);
                d += ' Q ' + ((x0 + x1) / 2) + ' ' + y0 + ' ' + ((x0 + x1) / 2) + ' ' + ((y0 + y1) / 2) +
                     ' Q ' + ((x0 + x1) / 2) + ' ' + y1 + ' ' + x1 + ' ' + y1;
            }
            path.setAttribute('d', d);
            circles.forEach(function (c, i) {
                c.setAttribute('cx', px(pts[i][0])); c.setAttribute('cy', py(pts[i][1]));
            });
        }
        pts.forEach(function (p, i) {
            var c = svg('circle', { class: 'pt', r: 7 }, s);
            c.addEventListener('pointerdown', function (e) {
                e.preventDefault();
                function mv(ev) {
                    var r = s.getBoundingClientRect();
                    var y = (ev.clientY - r.top) / r.height * H;
                    pts[i][1] = Math.max(0.04, Math.min(0.96, (y - pad.t) / (H - pad.t - pad.b)));
                    draw(); describe();
                }
                function up() { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }
                window.addEventListener('pointermove', mv);
                window.addEventListener('pointerup', up);
            });
            circles.push(c);
        });
        function describe() {
            /* which preset is it closest to? */
            var best = null, bd = Infinity;
            PH.tunes.forEach(function (t) {
                var d = 0;
                t.points.forEach(function (p, i) { d += Math.abs(p[1] - pts[i][1]); });
                if (d < bd) { bd = d; best = t; }
            });
            var peak = 0;
            pts.forEach(function (p, i) { if (p[1] < pts[peak][1]) peak = i; });
            var end = pts[pts.length - 1][1];
            var shape = end - pts[0][1];
            setText(outLabel, bd < 0.12 ? best.label : 'Your own shape');
            setText(outLong, bd < 0.12 ? best.long : 'The line peaks on "' + words[peak] + '" and lands ' +
                (end > 0.66 ? 'low, so it closes' : (end < 0.3 ? 'high, so it stays open' : 'in the middle, so it hangs')) + '.');
        }
        chips.forEach(function (b) {
            b.addEventListener('click', function () {
                var t = PH.tunes.filter(function (x) { return x.id === b.getAttribute('data-tune'); })[0];
                if (!t) return;
                pts = t.points.map(function (p) { return [p[0], p[1]]; });
                currentTune = t.id;
                chips.forEach(function (x) { x.classList.toggle('is-on', x === b); });
                draw(); describe();
                hum(pts, 1.5);
            });
        });
        var TUNE_SAY = {
            falling: 'I’d like a cup of tea.',
            rising: 'I’d like a cup of tea?',
            fallrise: 'I’d like a cup of tea, if that’s all right.',
            risefall: 'I’d like a cup of tea!',
            level: 'I’d like a cup of tea.'
        };
        var currentTune = 'falling';
        var playHum = $('#ph-play-hum'), playVoice = $('#ph-play-voice');
        if (playHum) playHum.addEventListener('click', function () { hum(pts, 1.5); });
        if (playVoice) playVoice.addEventListener('click', function () { sayTune(TUNE_SAY[currentTune] || TUNE_SAY.falling); });
        var sayPair = $('#ph-say-pair');
        if (sayPair) sayPair.addEventListener('click', function () { saySeq(['You’re coming.', 'You’re coming?'], 0.94); });
        draw(); describe();

        /* the four meanings */
        var fourHost = $('#ph-four');
        if (fourHost) {
            PH.fourMeanings.forEach(function (m) {
                var card = h('div', 'ph-card');
                var k = h('p', 'ph-h3', m.kicker);
                var lab = h('p', 'ph-h4', m.label);
                var says = h('p', 'ph-p-sm', m.says);
                var when = h('p', 'ph-p-sm');
                when.innerHTML = '<b>Say it when:</b> ' + m.when;
                var row = h('div', 'ph-tunes');
                var btn = h('button', 'ph-btn', 'Hum it');
                var tune = PH.tunes.filter(function (t) { return t.id === m.id; })[0];
                btn.addEventListener('click', function () { if (tune) hum(tune.points, 1.2); });
                var spoken = h('button', 'ph-btn', 'Say it');
                var SAY4 = {
                    falling: 'You’re coming.',
                    rising: 'You’re coming?',
                    fallrise: 'You’re coming, I hope.',
                    risefall: 'You’re coming!'
                };
                spoken.addEventListener('click', function () { sayTune(SAY4[m.id] || 'You’re coming.'); });
                row.appendChild(btn); row.appendChild(spoken);
                card.appendChild(k); card.appendChild(lab); card.appendChild(says); card.appendChild(when); card.appendChild(row);
                fourHost.appendChild(card);
            });
        }

        /* move the stress */
        var stressHost = $('#ph-stress');
        if (stressHost) {
            var row = h('div', 'ph-wordrow');
            var meaning = h('p', 'ph-p-sm');
            var peak = 4;
            PH.stressWords.forEach(function (sw, i) {
                var b = h('button', '', sw.w);
                b.addEventListener('click', function () {
                    peak = i;
                    $$('button', row).forEach(function (x, j) { x.classList.toggle('is-on', j === i); });
                    setText(meaning, 'Peak on "' + sw.w + '": ' + sw.meaning);
                    var n = PH.stressWords.length;
                    var p = [];
                    for (var j = 0; j < n; j++) {
                        var y = j === peak ? 0.12 : 0.62 + Math.abs(j - peak) * 0.03;
                        p.push([j / (n - 1), Math.min(0.9, y)]);
                    }
                    p.push([1, 0.9]);
                    hum(p, 1.6);
                    var before = PH.stressWords.slice(0, i).map(function (x) { return x.w; }).join(' ');
                    var after = PH.stressWords.slice(i + 1).map(function (x) { return x.w; }).join(' ');
                    saySeq([before, sw.w, after ? after + '.' : ''].filter(function (x) { return x && x.trim(); }), 0.92);
                });
                row.appendChild(b);
            });
            stressHost.appendChild(row);
            stressHost.appendChild(meaning);
            row.children[4].click();
        }

        /* the tag */
        var tagHost = $('#ph-tag');
        if (tagHost) {
            var says = h('p', 'ph-p-sm', 'The words of the tag never change. The tune decides whether you are telling me or asking me.');
            var btns = h('div', 'ph-tunes');
            [['Falling: telling', [[0, 0.18], [0.45, 0.34], [0.7, 0.5], [1, 0.9]], 'I am telling you. I have just come in from outside, so take my word for it and you do not need to answer.', 'It’s cold, isn’t it.'],
             ['Rising: asking', [[0, 0.22], [0.45, 0.4], [0.7, 0.6], [1, 0.16]], 'I am asking you. You have not been out yet, so I need an answer.', 'It’s cold, isn’t it?']].forEach(function (t) {
                var b = h('button', 'ph-btn', t[0]);
                b.addEventListener('click', function () {
                    $$('button', btns).forEach(function (x) { x.classList.toggle('is-on', x === b); });
                    setText(says, t[2]);
                    hum(t[1], 1.3);
                    sayTune(t[3], 0.92);
                });
                btns.appendChild(b);
            });
            tagHost.appendChild(btns);
            tagHost.appendChild(says);
        }
    })();

    /* ============================================================
       6. The sarcasm lab
       ============================================================ */
    (function () {
        var host = $('#ph-sarcasm');
        if (host) {
            PH.sarcasm.forEach(function (m) {
                var card = h('div', 'ph-card');
                card.appendChild(h('p', 'ph-h3', m.kicker));
                card.appendChild(h('p', 'ph-h4', m.label + ' · “' + m.line + '”'));
                card.appendChild(h('p', 'ph-p-sm', m.says));
                card.appendChild(h('p', 'ph-p-sm', m.detail));
                var box = h('div', '');
                card.appendChild(box);
                var s = svg('svg', { viewBox: '0 0 300 120', style: 'display:block;width:100%;height:auto;margin:6px 0 10px' }, box);
                var d = 'M ' + (m.points[0][0] * 300) + ' ' + (m.points[0][1] * 120);
                for (var i = 1; i < m.points.length; i++) {
                    var x0 = m.points[i - 1][0] * 300, y0 = m.points[i - 1][1] * 120;
                    var x1 = m.points[i][0] * 300, y1 = m.points[i][1] * 120;
                    d += ' Q ' + ((x0 + x1) / 2) + ' ' + y0 + ' ' + ((x0 + x1) / 2) + ' ' + ((y0 + y1) / 2) +
                         ' Q ' + ((x0 + x1) / 2) + ' ' + y1 + ' ' + x1 + ' ' + y1;
                }
                svg('path', { d: d, fill: 'none', stroke: '#6e55db', 'stroke-width': 3, 'stroke-linecap': 'round' }, s);
                var row = h('div', 'ph-tunes');
                var b = h('button', 'ph-btn', 'Hum it');
                b.addEventListener('click', function () { hum(m.points, 1.4); });
                var sp = h('button', 'ph-btn', 'Say it');
                sp.addEventListener('click', function () { sayTune(m.id === 'sincere' ? 'Oh, brilliant!' : 'Oh, brilliant.', 0.9); });
                row.appendChild(b); row.appendChild(sp);
                card.appendChild(row);
                host.appendChild(card);
            });
        }
        var five = $('#ph-sarcasm-five');
        if (five) {
            PH.sarcasmFive.forEach(function (f) {
                var box = h('div', 'ph-habit');
                box.appendChild(h('p', 'ph-h4', f.phrase));
                var g = h('div', 'ph-wrongright');
                var a = h('div', 'ph-wr good');
                a.innerHTML = '<span class="k">Sincere</span><span class="v">' + f.sincere + '</span>';
                var b = h('div', 'ph-wr bad');
                b.innerHTML = '<span class="k">Sarcastic</span><span class="v">' + f.sarcastic + '</span>';
                g.appendChild(a); g.appendChild(b);
                box.appendChild(g);
                var when = h('p', 'ph-p-sm');
                when.innerHTML = '<b>Say it when:</b> ' + f.when;
                box.appendChild(when);
                five.appendChild(box);
            });
        }
    })();

    /* ============================================================
       7. Connected speech
       ============================================================ */
    (function () {
        /* linking */
        var host = $('#ph-linking');
        if (host) {
            var chips = h('div', 'ph-linkrow');
            var panel = h('div', '');
            var outWords = h('div', 'ph-linkwords');
            var outNote = h('p', 'ph-p-sm');
            var sayBtn = h('button', 'ph-btn', 'Say it');
            PH.linking.forEach(function (L, i) {
                var b = h('button', 'ph-chip', L.phrase);
                b.addEventListener('click', function () {
                    $$('button', chips).forEach(function (x) { x.classList.toggle('is-on', x === b); });
                    outWords.innerHTML = '';
                    L.words.forEach(function (w) {
                        var d = h('div', 'ph-linkword');
                        d.innerHTML = '<span class="w">' + w[0] + '</span><span class="ipa">' + w[1] + '</span>';
                        outWords.appendChild(d);
                    });
                    var joined = h('div', 'ph-linkword');
                    joined.innerHTML = '<span class="w" style="color:#4a35b8">' + L.joined + '</span><span class="ipa">in one breath</span>';
                    outWords.appendChild(joined);
                    setText(outNote, L.moved);
                    sayBtn.onclick = function () { say(L.phrase, 0.95); };
                });
                chips.appendChild(b);
                if (!i) setTimeout(function () { b.click(); }, 0);
            });
            panel.appendChild(outWords);
            panel.appendChild(outNote);
            panel.appendChild(sayBtn);
            host.appendChild(chips);
            host.appendChild(panel);
        }

        /* weak forms */
        var weakHost = $('#ph-weak');
        if (weakHost) {
            var row = h('div', 'ph-weak');
            var toggles = h('div', 'ph-tunes');
            var note = h('p', 'ph-p-sm', '');
            function render(weak) {
                row.innerHTML = '';
                PH.weakLine.forEach(function (w) {
                    var box = h('div', 'ph-weak-word' + (weak && w.weak ? ' is-weak' : ''));
                    box.innerHTML = '<span class="w">' + w.w + '</span><span class="ipa">/' + (weak && w.weak ? w.weak : w.strong) + '/</span>';
                    box.addEventListener('click', function () {
                        say(weak && w.weak ? w.w : w.w, 0.9);
                        if (w.why) setText(note, w.w + ': ' + w.why);
                    });
                    row.appendChild(box);
                });
                setText(note, weak ? 'Six of these words have a second, weaker form. Five never change. Press one to read why.' : 'A dictionary gives every word its full form. Press a word to see the strong form.');
            }
            [['Dictionary', false], ['Real speech', true]].forEach(function (t, i) {
                var b = h('button', 'ph-btn' + (i ? '' : ' is-on'), t[0]);
                b.addEventListener('click', function () {
                    $$('button', toggles).forEach(function (x) { x.classList.toggle('is-on', x === b); });
                    render(t[1]);
                });
                toggles.appendChild(b);
            });
            weakHost.appendChild(toggles);
            weakHost.appendChild(row);
            weakHost.appendChild(note);
            render(false);
        }

        /* coalescence */
        var coHost = $('#ph-coalescence');
        if (coHost) {
            var row = h('div', 'ph-linkrow');
            var out = h('p', 'ph-p-sm', '');
            PH.coalescence.forEach(function (c, i) {
                var b = h('button', 'ph-chip', c.a + ' ' + c.b);
                b.addEventListener('click', function () {
                    $$('button', row).forEach(function (x) { x.classList.toggle('is-on', x === b); });
                    setText(out, c.a + ' ' + c.b + ': ' + c.from + ' become ' + c.to + ' — said fast it is "' + c.fast + '" ' + c.ipa + '.');
                    say(c.a + ' ' + c.b, 0.8);
                    setTimeout(function () { say(c.fast, 1.0); }, 700);
                });
                row.appendChild(b);
                if (!i) setTimeout(function () { b.click(); }, 0);
            });
            coHost.appendChild(row);
            coHost.appendChild(out);
        }

        /* elision */
        var elHost = $('#ph-elision');
        if (elHost) {
            PH.elision.forEach(function (e) {
                var box = h('div', 'ph-habit');
                box.appendChild(h('p', 'ph-h4', e.phrase + ' · ' + e.note));
                var g = h('div', 'ph-wrongright');
                var a = h('div', 'ph-wr');
                a.innerHTML = '<span class="k">Slow</span><span class="v">' + e.slow + '</span>';
                var b = h('div', 'ph-wr good');
                b.innerHTML = '<span class="k">Fast</span><span class="v">' + e.fast + '</span>';
                g.appendChild(a); g.appendChild(b);
                box.appendChild(g);
                box.appendChild(h('p', 'ph-p-sm', e.why));
                var btn = h('button', 'ph-btn', 'Say it');
                btn.addEventListener('click', function () { say(e.phrase, 1.05); setTimeout(function () { say(e.phrase, 0.85); }, 900); });
                box.appendChild(btn);
                elHost.appendChild(box);
            });
        }

        /* thought groups */
        var tgHost = $('#ph-thought');
        if (tgHost) {
            var row = h('div', 'ph-tunes');
            var out = h('div', '');
            PH.thoughtGroups.forEach(function (g, i) {
                var b = h('button', 'ph-btn' + (i ? '' : ' is-on'), g.label);
                b.addEventListener('click', function () {
                    $$('button', row).forEach(function (x) { x.classList.toggle('is-on', x === b); });
                    out.innerHTML = '';
                    g.parts.forEach(function (p) {
                        var line = h('p', 'ph-p');
                        line.innerHTML = p + ' <span style="color:#b3a8f0">‖</span>';
                        out.appendChild(line);
                    });
                    out.appendChild(h('p', 'ph-p-sm', g.means));
                    say(g.parts.join(', '), 0.9);
                });
                row.appendChild(b);
                if (!i) setTimeout(function () { b.click(); }, 0);
            });
            tgHost.appendChild(row);
            tgHost.appendChild(out);
        }

        /* twisters */
        var twHost = $('#ph-twisters');
        if (twHost) {
            PH.twisters.forEach(function (t) {
                var box = h('div', 'ph-habit');
                box.appendChild(h('p', 'ph-h4', t.line));
                var meta = h('p', 'ph-p-sm');
                meta.innerHTML = '<b>' + t.name + '</b> · trains ' + t.trains + ' — ' + t.a[0] + ' ' + t.a[1] + '; ' + t.b[0] + ' ' + t.b[1] + '.';
                box.appendChild(meta);
                var row = h('div', 'ph-tunes');
                [['Slow', 0.72], ['Normal', 0.95], ['Fast', 1.2]].forEach(function (sp) {
                    var b = h('button', 'ph-btn', sp[0]);
                    b.addEventListener('click', function () { say(t.line, sp[1]); });
                    row.appendChild(b);
                });
                box.appendChild(row);
                box.appendChild(h('p', 'ph-p-sm', t.cue));
                twHost.appendChild(box);
            });
        }
    })();

    /* ============================================================
       8. The Arabic drills
       ============================================================ */
    (function () {
        function habit(id) { return PH.arabic.filter(function (a) { return a.id === id; })[0]; }

        $$('[data-drills]').forEach(function (host) {
            var a = habit(host.getAttribute('data-drills'));
            if (!a || !a.drills) return;
            var row = h('div', 'ph-drill');
            a.drills.forEach(function (pair) {
                var box = h('span', 'ph-drill-pair');
                var b1 = h('button', '', pair[0]);
                var sl = h('span', 'slash', '/');
                var b2 = h('button', '', pair[1]);
                b1.addEventListener('click', function () { say(pair[0], 0.9); });
                b2.addEventListener('click', function () { say(pair[1], 0.9); });
                box.appendChild(b1); box.appendChild(sl); box.appendChild(b2);
                row.appendChild(box);
            });
            var all = h('button', 'ph-btn', 'Play all pairs');
            all.addEventListener('click', function () {
                var i = 0;
                (function next() {
                    if (i >= a.drills.length) return;
                    var p = a.drills[i++];
                    say(p[0], 0.9);
                    setTimeout(function () { say(p[1], 0.9); }, 700);
                    setTimeout(next, 1500);
                })();
            });
            row.appendChild(all);
            host.appendChild(row);
        });

        var clusterHost = $('#ph-clusters');
        if (clusterHost) {
            var a = habit('clusters');
            a.clusters.forEach(function (c) {
                var box = h('div', 'ph-habit');
                box.appendChild(h('p', 'ph-h4', c.cluster + ' + ' + c.vowel + ' → ' + c.target));
                box.appendChild(h('p', 'ph-p-sm', c.note));
                var b = h('button', 'ph-btn', 'Say it');
                b.addEventListener('click', function () { say(c.target, 0.85); });
                box.appendChild(b);
                clusterHost.appendChild(box);
            });
        }

        var spHost = $('#ph-stresspairs');
        if (spHost) {
            var a = habit('stress');
            a.stressPairs.forEach(function (p) {
                var box = h('div', 'ph-habit');
                box.appendChild(h('p', 'ph-h4', p.a + ' · ' + p.b));
                box.appendChild(h('p', 'ph-p-sm', p.note));
                var row = h('div', 'ph-tunes');
                var b1 = h('button', 'ph-btn', p.a);
                var b2 = h('button', 'ph-btn', p.b);
                b1.addEventListener('click', function () { say(p.a.toLowerCase(), 0.85); });
                b2.addEventListener('click', function () { say(p.b.toLowerCase(), 0.85); });
                row.appendChild(b1); row.appendChild(b2);
                box.appendChild(row);
                spHost.appendChild(box);
            });
            var sch = h('div', 'ph-drill');
            a.schwaWords.forEach(function (w) {
                var b = h('button', 'ph-chip', w);
                b.addEventListener('click', function () { say(w.replace(/ə/g, 'a'), 0.85); });
                sch.appendChild(b);
            });
            spHost.appendChild(sch);
        }
    })();

    /* ============================================================
       9. The quizzes
       ============================================================ */
    (function () {
        $$('[data-quiz]').forEach(function (host) {
            var key = host.getAttribute('data-quiz');
            var set = QUIZ[key];
            if (!set) return;
            var answered = {}, score = 0;
            var head = h('div', 'ph-quiz-head');
            head.appendChild(h('span', 'ph-quiz-count', set.length + ' questions'));
            var scoreEl = h('span', 'ph-quiz-score', '0 of ' + set.length + ' right so far');
            var reveal = h('button', 'ph-btn ph-btn-quiet', 'Show the answers');
            head.appendChild(scoreEl);
            head.appendChild(reveal);
            host.appendChild(head);

            set.forEach(function (q, qi) {
                var box = h('div', 'ph-q');
                var ask = h('p', 'ph-q-ask');
                ask.innerHTML = '<span class="ph-q-n">' + (qi + 1) + '</span><span>' + q.ask + '</span>';
                box.appendChild(ask);
                var opts = h('div', 'ph-q-opts');
                var why = h('p', 'ph-why', '');
                q.options.forEach(function (opt, oi) {
                    var b = h('button', 'ph-opt');
                    b.innerHTML = '<span class="l">' + 'ABCD'[oi] + '</span><span>' + opt + '</span>';
                    b.addEventListener('click', function () {
                        if (answered[qi]) return;
                        answered[qi] = true;
                        var right = oi === q.answer;
                        b.classList.add(right ? 'is-right' : 'is-wrong');
                        if (!right) opts.children[q.answer].classList.add('is-right');
                        if (right) score++;
                        setText(scoreEl, score + ' of ' + set.length + ' right so far');
                        why.innerHTML = '<b>' + (right ? 'Right.' : 'Not quite.') + '</b> ' + q.why;
                    });
                    opts.appendChild(b);
                });
                box.appendChild(opts);
                box.appendChild(why);
                host.appendChild(box);
            });

            reveal.addEventListener('click', function () {
                set.forEach(function (q, qi) {
                    if (answered[qi]) return;
                    answered[qi] = true;
                    var box = host.querySelectorAll('.ph-q')[qi];
                    var opts = box.querySelector('.ph-q-opts');
                    opts.children[q.answer].classList.add('is-right');
                    box.querySelector('.ph-why').innerHTML = '<b>Answer ' + 'ABCD'[q.answer] + '.</b> ' + q.why;
                });
                setText(scoreEl, 'answers shown');
            });
        });
    })();

    /* ============================================================
       10. The small handlers the static markup asks for
       ============================================================ */
    $$('[data-say]').forEach(function (b) {
        b.addEventListener('click', function () {
            say(b.getAttribute('data-say'), parseFloat(b.getAttribute('data-rate') || '0.9'));
        });
    });
    $$('[data-pair]').forEach(function (b) {
        b.addEventListener('click', function () {
            var w = b.getAttribute('data-pair').split('|');
            say(w[0], 0.85);
            setTimeout(function () { say(w[1], 0.85); }, 800);
        });
    });

    /* ---------- the clips ---------- */
    (function () {
        var host = document.getElementById('ph-clips');
        if (!host) return;
        PH.clips.forEach(function (c) {
            var row = h('div', 'ph-clip');
            row.appendChild(h('span', 'ph-clip-n', String(c.n)));
            var body = h('div', '');
            var head = h('p', 'ph-clip-h');
            head.appendChild(document.createTextNode(c.title));
            head.appendChild(h('span', 'ph-clip-dur', c.dur));
            body.appendChild(head);
            body.appendChild(h('p', 'ph-clip-watch', c.watch));
            var words = h('div', 'ph-clip-words');
            var a = h('div', '');
            a.innerHTML = '<span class="k">Usually</span>' + c.usually;
            var b = h('div', '');
            b.innerHTML = '<span class="k">In the clip</span>' + c.inClip;
            words.appendChild(a); words.appendChild(b);
            body.appendChild(words);
            if (c.url) {
                var link = document.createElement('a');
                link.className = 'ph-btn';
                link.href = c.url;
                link.target = '_blank';
                link.rel = 'noreferrer';
                link.textContent = 'Play on YouTube · ' + c.dur;
                body.appendChild(link);
            }
            if (c.local) {
                var v = document.createElement('video');
                v.controls = true;
                v.playsInline = true;
                v.preload = 'metadata';
                v.style.cssText = 'display:block;width:100%;max-width:420px;border-radius:10px;border:1px solid #e2dbca;margin:2px 0 8px';
                var src = document.createElement('source');
                src.src = c.local; src.type = 'video/mp4';
                v.appendChild(src);
                body.appendChild(v);
            }
            var cr = h('p', 'ph-credit', c.credit);
            body.appendChild(cr);
            if (c.creditUrl) {
                var cl = document.createElement('a');
                cl.href = c.creditUrl; cl.target = '_blank'; cl.rel = 'noreferrer';
                cl.textContent = ' CC BY 3.0';
                cr.appendChild(cl);
            }
            row.appendChild(body);
            host.appendChild(row);
        });
    })();

})();
