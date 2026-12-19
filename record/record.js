/* ============================================================
   The recording page.
   One row per sound. Record, listen, keep or redo. Everything
   kept goes into this browser's own storage (IndexedDB), so a
   half finished set survives closing the tab, and the section
   itself picks the takes up on this device straight away.
   The export writes one zip that the site can read as it is:
   phonics/sounds/<id>.wav plus phonics/sounds/manifest.json.
   ============================================================ */
(function () {
  'use strict';
  var PC = window.PC, D = PC.D;
  if (!D || !PC) return;
  var esc = PC.esc;
  var SOUNDS = D.sounds;
  var DB_NAME = 'phonics-sounds', STORE = 'files';

  var kept = {};       /* id -> { blob, ext } */
  var pending = {};    /* id -> { blob, ext, url } */
  var rec = null, recId = null, chunks = [], stream = null, autoStop = null;
  var list = document.getElementById('rc-list');
  var countEl = document.getElementById('rc-count');

  var ICONS = {
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5 19 12 7 19.5z" fill="currentColor" stroke="none"/></svg>',
    keep: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5 9.5 17.5 19.5 6.5"/></svg>',
    redo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h9a5.5 5.5 0 1 1-5.4 6.5"/><path d="M7.5 6 4 9.5 7.5 13"/></svg>',
    file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 16v3.5h15V16"/></svg>'
  };

  /* ---------- the store ---------- */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { rej(req.error); };
    });
    return dbp;
  }
  function put(id, blob, ext) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var tx = d.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put({ blob: blob, ext: ext, at: Date.now() }, id);
        tx.oncomplete = function () { res(); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  function drop(id) {
    return db().then(function (d) {
      return new Promise(function (res) {
        var tx = d.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = function () { res(); };
      });
    });
  }
  function loadAll() {
    return db().then(function (d) {
      return new Promise(function (res) {
        var tx = d.transaction(STORE, 'readonly');
        var st = tx.objectStore(STORE);
        var keys = st.getAllKeys();
        keys.onsuccess = function () {
          var n = keys.result.length, done = 0;
          if (!n) { res(); return; }
          keys.result.forEach(function (id) {
            var g = st.get(id);
            g.onsuccess = function () {
              var v = g.result;
              if (v) kept[id] = { blob: v.blob || v, ext: v.ext || 'wav' };
              if (++done === n) res();
            };
            g.onerror = function () { if (++done === n) res(); };
          });
        };
        keys.onerror = function () { res(); };
      });
    }).catch(function () {});
  }
  function clearAll() {
    return db().then(function (d) {
      return new Promise(function (res) {
        var tx = d.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = function () { res(); };
      });
    });
  }

  /* ---------- audio ---------- */
  function pickMime() {
    var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    if (!window.MediaRecorder) return '';
    for (var i = 0; i < list.length; i++) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
    }
    return '';
  }

  function mono(buffer) {
    var n = buffer.length, out = new Float32Array(n), ch = buffer.numberOfChannels;
    for (var c = 0; c < ch; c++) {
      var d = buffer.getChannelData(c);
      for (var i = 0; i < n; i++) out[i] += d[i] / ch;
    }
    return out;
  }

  /* cut the silence off both ends, make it as loud as it should be,
     and stop at two and a half seconds */
  function shape(data, rate) {
    var peak = 0, i;
    for (i = 0; i < data.length; i++) { var a = Math.abs(data[i]); if (a > peak) peak = a; }
    if (peak < 0.02) return null;
    var th = Math.max(0.008, peak * 0.08);
    var start = 0, end = data.length - 1;
    while (start < data.length && Math.abs(data[start]) < th) start++;
    while (end > start && Math.abs(data[end]) < th) end--;
    if (end <= start) return null;
    var pad = Math.round(rate * 0.06);
    start = Math.max(0, start - pad);
    end = Math.min(data.length - 1, end + pad);
    var max = Math.round(rate * 2.5);
    if (end - start > max) end = start + max;
    var out = data.slice(start, end + 1);
    var p2 = 0;
    for (i = 0; i < out.length; i++) { var b = Math.abs(out[i]); if (b > p2) p2 = b; }
    var gain = p2 > 0 ? 0.9 / p2 : 1;
    for (i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i] * gain));
    return out;
  }

  function encodeWav(samples, rate) {
    var bytes = samples.length * 2;
    var buf = new ArrayBuffer(44 + bytes);
    var v = new DataView(buf);
    function str(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, bytes, true);
    var off = 44;
    for (var i = 0; i < samples.length; i++, off += 2) {
      var s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  function toWav(blob) {
    return blob.arrayBuffer().then(function (ab) {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx = new AC();
      return new Promise(function (res, rej) {
        ctx.decodeAudioData(ab, function (buf) {
          var data = shape(mono(buf), buf.sampleRate);
          if (ctx.close) ctx.close();
          if (!data) { rej(new Error('There was no sound in that take. Try again, a little louder.')); return; }
          res({ blob: encodeWav(data, buf.sampleRate), ext: 'wav' });
        }, function () {
          if (ctx.close) ctx.close();
          rej(new Error('That recording could not be read. Try again.'));
        });
      });
    });
  }

  var player = null;
  function playUrl(url) {
    if (!player) player = new Audio();
    player.pause();
    player.src = url;
    player.currentTime = 0;
    var p = player.play();
    if (p && p.catch) p.catch(function () {});
  }

  /* ---------- the list ---------- */
  function stateOf(id) {
    if (recId === id) return 'rec';
    if (pending[id]) return 'pending';
    if (kept[id]) return 'saved';
    return 'empty';
  }

  function actions(st) {
    if (st === 'rec') return '<button class="rc-btn rc-btn--rec" data-act="stop">' + ICONS.stop + ' Stop</button>';
    if (st === 'pending') {
      return '<button class="rc-btn" data-act="play-pending">' + ICONS.play + ' Play it back</button>' +
             '<button class="rc-btn rc-btn--keep" data-act="keep">' + ICONS.keep + ' Keep it</button>' +
             '<button class="rc-btn" data-act="record">' + ICONS.redo + ' Record again</button>';
    }
    if (st === 'saved') {
      return '<button class="rc-btn" data-act="play-kept">' + ICONS.play + ' Play</button>' +
             '<button class="rc-btn" data-act="record">' + ICONS.redo + ' Record again</button>' +
             '<button class="rc-btn" data-act="file">' + ICONS.file + ' Replace from a file</button>';
    }
    return '<button class="rc-btn rc-btn--rec" data-act="record">' + ICONS.mic + ' Record</button>' +
           '<button class="rc-btn" data-act="file">' + ICONS.file + ' Upload a file</button>';
  }

  function label(st) {
    if (st === 'rec') return 'recording';
    if (st === 'pending') return 'listen';
    if (st === 'saved') return 'kept';
    return 'not yet';
  }

  function build() {
    var html = '';
    SOUNDS.forEach(function (s) {
      html += '<li class="rc-row" data-id="' + esc(s.id) + '">' +
        '<div class="rc-head">' +
        '<span class="rc-g">' + esc(s.g) + '</span>' +
        '<span class="rc-ipa">' + esc(s.ipa) + '</span>' +
        '<span class="rc-key">as in ' + esc(s.key) + '</span>' +
        '<span class="rc-state">not yet</span>' +
        '</div>' +
        '<p class="rc-how">' + esc(s.how || '') + '</p>' +
        '<div class="rc-acts">' + actions('empty') + '</div>' +
        '</li>';
    });
    list.innerHTML = html;
  }

  function update(id) {
    var row = list.querySelector('.rc-row[data-id="' + id + '"]');
    if (!row) return;
    var st = stateOf(id);
    row.className = 'rc-row' + (st === 'rec' ? ' is-rec' : st === 'pending' ? ' is-pending' : st === 'saved' ? ' is-saved' : '');
    row.querySelector('.rc-state').textContent = label(st);
    row.querySelector('.rc-acts').innerHTML = actions(st);
    count();
  }

  function count() {
    var n = Object.keys(kept).length;
    var total = SOUNDS.length;
    if (!n) countEl.innerHTML = 'Nothing recorded yet. ' + total + ' recordings to go.';
    else countEl.innerHTML = '<b>' + n + '</b> of ' + total + ' recordings kept' + (n === total ? '. That is the whole set.' : '.');
    var bar = document.getElementById('rc-bar');
    var t = document.getElementById('rc-bar-t');
    if (bar && t) {
      bar.hidden = !n;
      t.innerHTML = '<b>' + n + '</b> of ' + total + ' kept';
    }
  }

  function fail(msg) {
    var el = document.getElementById('rc-report');
    if (el) el.innerHTML = '<b>' + esc(msg) + '</b>';
  }

  /* ---------- recording ---------- */
  function startRec(id) {
    if (rec) return;
    var go = function () {
      var mime = pickMime();
      try {
        rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      } catch (e) {
        try { rec = new MediaRecorder(stream); } catch (e2) { fail('This browser will not record. Try Chrome on the phone.'); return; }
      }
      recId = id;
      chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        var type = rec.mimeType || 'audio/webm';
        var blob = new Blob(chunks, { type: type });
        rec = null;
        var doneId = recId;
        recId = null;
        update(doneId);
        take(doneId, blob);
      };
      rec.start();
      update(id);
      if (autoStop) clearTimeout(autoStop);
      autoStop = setTimeout(stopRec, 4000);
    };
    if (stream) { go(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      fail('This browser cannot reach the microphone. Use Chrome.');
      return;
    }
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }
    }).then(function (s) { stream = s; go(); })
      .catch(function () {
        fail('The microphone is blocked. Tap the padlock in the address bar, allow the microphone, then tap Record again.');
      });
  }

  function stopRec() {
    if (autoStop) { clearTimeout(autoStop); autoStop = null; }
    if (rec && rec.state !== 'inactive') rec.stop();
  }

  function rawExt(type) {
    var t = String(type || '');
    if (t.indexOf('mp4') > -1 || t.indexOf('aac') > -1) return 'm4a';
    if (t.indexOf('ogg') > -1) return 'ogg';
    if (t.indexOf('wav') > -1) return 'wav';
    return 'webm';
  }

  function take(id, blob) {
    if (!blob.size) { fail('Nothing was recorded. Try again.'); return; }
    if (window.REC_DEBUG) window.REC_DEBUG.lastBlob = blob;
    toWav(blob).then(function (out) {
      pending[id] = { blob: out.blob, ext: out.ext, url: URL.createObjectURL(out.blob) };
      update(id);
      playUrl(pending[id].url);
      fail('');
      var row = list.querySelector('.rc-row[data-id="' + id + '"]');
      if (row && row.scrollIntoView) row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }).catch(function () {
      /* the browser recorded something this page cannot decode, which happens
         on some phones. The take is still good, so keep it as it came. */
      pending[id] = { blob: blob, ext: rawExt(blob.type), url: URL.createObjectURL(blob) };
      update(id);
      playUrl(pending[id].url);
      fail('Kept as recorded, without the trim. Listen to it and keep it if it sounds right.');
    });
  }

  function keep(id) {
    var p = pending[id];
    if (!p) return;
    /* keep it in hand first, so a browser that refuses to store it still
       leaves her with something to export before the tab closes */
    kept[id] = { blob: p.blob, ext: p.ext };
    delete pending[id];
    update(id);
    PC.reloadRecordings();
    put(id, p.blob, p.ext).then(function () {
      var n = Object.keys(kept).length;
      fail(n === SOUNDS.length ? 'That is all of them. Export the set now.' : '');
    }).catch(function () {
      fail('Kept for this visit only: this browser would not store it. Export before you close the tab.');
    });
  }

  /* ---------- files ---------- */
  function match(name) {
    var stem = name.replace(/\.[^.]+$/, '').toLowerCase().trim();
    for (var i = 0; i < SOUNDS.length; i++) if (SOUNDS[i].id === stem) return SOUNDS[i];
    for (var j = 0; j < SOUNDS.length; j++) if (SOUNDS[j].g === stem) return SOUNDS[j];
    return null;
  }

  function fromFile(file) {
    var s = match(file.name);
    if (!s) return Promise.resolve({ file: file.name, ok: false });
    return toWav(file).then(function (out) {
      return put(s.id, out.blob, out.ext).then(function () {
        kept[s.id] = { blob: out.blob, ext: out.ext };
        update(s.id);
        return { file: file.name, ok: true, id: s.id };
      });
    }).catch(function () {
      /* not decodable here: keep the file exactly as it came */
      var ext = (file.name.split('.').pop() || 'wav').toLowerCase();
      return put(s.id, file, ext).then(function () {
        kept[s.id] = { blob: file, ext: ext };
        update(s.id);
        return { file: file.name, ok: true, id: s.id, raw: true };
      });
    });
  }

  function uploadFiles(files) {
    var arr = Array.prototype.slice.call(files);
    if (!arr.length) return;
    var el = document.getElementById('rc-report');
    el.textContent = 'Reading ' + arr.length + ' file' + (arr.length > 1 ? 's' : '') + '...';
    Promise.all(arr.map(fromFile)).then(function (res) {
      var ok = res.filter(function (r) { return r.ok; }).length;
      var no = res.filter(function (r) { return !r.ok; }).map(function (r) { return r.file; });
      PC.reloadRecordings();
      count();
      el.innerHTML = '<b>' + ok + '</b> of ' + res.length + ' used.' +
        (no.length ? ' Not recognised: ' + esc(no.slice(0, 8).join(', ')) + (no.length > 8 ? ' and ' + (no.length - 8) + ' more' : '') + '.' : '') +
        ' File names need to be the sound itself: s, sh, ai, oo-long, th-voiced.';
    });
  }

  /* ---------- the zip ---------- */
  var CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(buf) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(entries) {
    var parts = [], central = [], offset = 0;
    entries.forEach(function (e) {
      var name = new TextEncoder().encode(e.name);
      var data = e.data;
      var crc = crc32(data);
      var lh = new Uint8Array(30 + name.length);
      var lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0, true);
      lv.setUint16(8, 0, true); lv.setUint16(10, 0, true); lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true);
      lh.set(name, 30);
      parts.push(lh, data);

      var ch = new Uint8Array(46 + name.length);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true); cv.setUint16(10, 0, true); cv.setUint16(12, 0, true); cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(name, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [eocd]), { type: 'application/zip' });
  }

  var README = 'The sounds of the phonics section, in Menna Ismail\'s voice.\n\n' +
    'Where these go: the folder phonics/sounds/ in the site, exactly as they are here.\n' +
    'manifest.json lists which sound each file is; the section reads it on load and\n' +
    'plays the recording instead of the synthesised voice. A sound with no file\n' +
    'falls back to the synthesised one, so a partial set is safe to publish.\n';

  function exportZip() {
    var ids = Object.keys(kept);
    var el = document.getElementById('rc-export-note');
    if (!ids.length) { if (el) el.innerHTML = 'Nothing kept yet, so there is nothing to export.'; return; }
    if (el) el.textContent = 'Packing ' + ids.length + ' sounds...';
    var order = SOUNDS.filter(function (s) { return kept[s.id]; }).map(function (s) { return s.id; });
    var manifest = { made: new Date().toISOString().slice(0, 10), count: ids.length, sounds: {} };
    var jobs = order.map(function (id) {
      var k = kept[id];
      var name = id + '.' + k.ext;
      manifest.sounds[id] = name;
      return k.blob.arrayBuffer().then(function (ab) { return { name: 'phonics/sounds/' + name, data: new Uint8Array(ab) }; });
    });
    Promise.all(jobs).then(function (entries) {
      entries.push({ name: 'phonics/sounds/manifest.json', data: new TextEncoder().encode(JSON.stringify(manifest, null, 1)) });
      entries.push({ name: 'phonics/sounds/README.txt', data: new TextEncoder().encode(README) });
      var blob = zip(entries);
      if (window.REC_DEBUG) window.REC_DEBUG.lastZip = blob;
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'menna-phonics-sounds-' + manifest.made + '.zip';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
      if (el) el.innerHTML = '<b>' + ids.length + ' sounds</b> in menna-phonics-sounds-' + manifest.made + '.zip. ' +
        'Unzip it into the site folder and push, or send the file.';
    });
  }

  /* ---------- wiring ---------- */
  list.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    var row = b.closest('.rc-row');
    var id = row.getAttribute('data-id');
    var act = b.getAttribute('data-act');
    if (act === 'record') { startRec(id); return; }
    if (act === 'stop') { stopRec(); return; }
    if (act === 'play-pending' && pending[id]) { playUrl(pending[id].url); return; }
    if (act === 'keep') { keep(id); return; }
    if (act === 'play-kept' && kept[id]) { playUrl(URL.createObjectURL(kept[id].blob)); return; }
    if (act === 'file') {
      var input = document.getElementById('rc-upload');
      input.setAttribute('data-for', id);
      input.click();
    }
  });

  var up = document.getElementById('rc-upload');
  up.addEventListener('change', function () {
    var forId = up.getAttribute('data-for');
    if (forId && up.files.length === 1) {
      var f = up.files[0];
      var renamed = new File([f], forId + '.' + (f.name.split('.').pop() || 'wav'), { type: f.type });
      uploadFiles([renamed]);
    } else {
      uploadFiles(up.files);
    }
    up.value = '';
    up.removeAttribute('data-for');
  });
  document.getElementById('rc-upload-btn').addEventListener('click', function () { up.click(); });
  document.getElementById('rc-export').addEventListener('click', exportZip);
  var barExport = document.getElementById('rc-bar-export');
  if (barExport) barExport.addEventListener('click', exportZip);

  document.getElementById('rc-clear').addEventListener('click', function () {
    if (!window.confirm('Remove every recording from this browser? The exported file is not affected.')) return;
    clearAll().then(function () {
      kept = {}; pending = {};
      SOUNDS.forEach(function (s) { update(s.id); });
      count();
      fail('');
      document.getElementById('rc-export-note').textContent = '';
    });
  });

  build();
  loadAll().then(function () { SOUNDS.forEach(function (s) { update(s.id); }); count(); });

  /* a hook so the whole flow can be walked through in a test */
  window.REC_DEBUG = {
    kept: kept, pending: pending, startRec: startRec, stopRec: stopRec, keep: keep,
    uploadFiles: uploadFiles, exportZip: exportZip, zip: zip, toWav: toWav, encodeWav: encodeWav,
    recState: function () { return { rec: rec ? rec.state : null, recId: recId, pending: Object.keys(pending) }; }, state: function () { return { kept: Object.keys(kept).length }; }
  };
})();
