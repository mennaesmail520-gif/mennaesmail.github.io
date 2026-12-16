/* Timing from the film's own sound track.

   Whisper runs in this tab through transformers.js, fetched from a CDN the
   first time. The model downloads once and is then kept in this browser, so
   after that it works offline. The film, its audio and the transcript never
   leave the device: everything below is local computation.

   The point of this file is the timing, not the transcription. Whisper is
   asked for a time on every word, the sound track's own silences are measured,
   and the cues are cut on real word boundaries and snapped to those silences,
   so a line starts when the speaking starts instead of somewhere inside the
   phrase. What comes back is still a first pass to correct. */

import { cuesFromWords, cuesFromSegments, snapCues, energyFrames } from './timing.js';

const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5';
const DIST = CDN + '/dist/';

/* Both are multilingual, so one download serves an English, Spanish or Arabic
   sound track. The _timestamped exports are the ones that carry the cross
   attention the word times are read from; the ordinary exports do not, and
   asking them for word times fails. */
export const SIZES = {
  base: {
    id: 'base',
    model: 'onnx-community/whisper-base_timestamped',
    label: 'Better',
    mb: 82,
    note: 'About 82 MB, once. Names and quiet dialogue come through better.',
  },
  tiny: {
    id: 'tiny',
    model: 'onnx-community/whisper-tiny_timestamped',
    label: 'Faster',
    mb: 44,
    note: 'About 44 MB, once. Roughly twice as fast, and it loses more words.',
  },
};

export function sizeInfo(id) {
  return SIZES[id] || SIZES.base;
}

export function modelFor(lang, size) {
  return sizeInfo(size).model;
}

/* Empty string when this browser can do it, otherwise the reason. */
export function cannotRun() {
  if (typeof WebAssembly !== 'object') {
    return 'This browser has no WebAssembly, and the speech model needs it. Chrome, Edge, Firefox or Safari on a recent version will work.';
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (typeof AC !== 'function') {
    return 'This browser cannot open the sound track of a video here. Try Chrome or Safari.';
  }
  return '';
}

let libPromise = null;
function lib() {
  if (!libPromise) libPromise = import(DIST + 'transformers.min.js');
  return libPromise;
}

const ready = new Map();

/* One pipeline per model, kept for the life of the tab. */
async function recogniser(model, expectMb, onProgress) {
  if (ready.has(model)) return ready.get(model);
  const { pipeline, env } = await lib();
  env.allowLocalModels = false;
  env.useBrowserCache = true;
  if (env.backends && env.backends.onnx && env.backends.onnx.wasm) {
    env.backends.onnx.wasm.wasmPaths = DIST;
  }
  const seen = new Map();
  const pipe = await pipeline('automatic-speech-recognition', model, {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (p) => {
      if (!onProgress || !p || p.status !== 'progress' || !p.file) return;
      seen.set(p.file, p.loaded || 0);
      let bytes = 0;
      for (const v of seen.values()) bytes += v;
      const mb = bytes / 1048576;
      onProgress({
        phase: 'model',
        pct: Math.max(0.01, Math.min(0.99, mb / Math.max(1, expectMb))),
        label: 'Downloading the speech model, once: ' + Math.round(mb) + ' of about ' + Math.round(expectMb) + ' MB.',
      });
    },
  });
  ready.set(model, pipe);
  return pipe;
}

/* ---------- the sound track ---------- */

const decoded = new Map();   // file key -> { mono, rate, duration, energy }

const keyOf = (file) => [file.name, file.size, file.lastModified].join('|');

/* The browser decodes the sound track at 16 kHz, which is what Whisper wants,
   mixes it to one channel, and keeps the frame energies used for snapping.
   A film is decoded once per session and shared by the waveform and the
   transcription. */
export async function decodeAudio(file, onProgress) {
  const key = keyOf(file);
  if (decoded.has(key)) return decoded.get(key);
  if (onProgress) onProgress({ phase: 'audio', pct: 0.03, label: 'Reading the sound track of the film.' });
  const bytes = await file.arrayBuffer();
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx;
  try {
    ctx = new AC({ sampleRate: 16000 });
  } catch (e) {
    ctx = new AC();
  }
  let audio;
  try {
    audio = await ctx.decodeAudioData(bytes);
  } finally {
    if (ctx && ctx.close) ctx.close().catch(() => {});
  }
  const channels = audio.numberOfChannels;
  const length = audio.length;
  const mono = new Float32Array(length);
  for (let c = 0; c < channels; c++) {
    const data = audio.getChannelData(c);
    for (let i = 0; i < length; i++) mono[i] += data[i] / channels;
  }
  let rate = audio.sampleRate;
  let out = mono;
  if (rate !== 16000) { out = resample(mono, rate, 16000); rate = 16000; }
  const energy = energyFrames(out, rate, 20);
  const record = { mono: out, rate, duration: out.length / rate, energy, hopMs: 20 };
  decoded.set(key, record);
  if (onProgress) {
    onProgress({ phase: 'audio', pct: 0.12, label: 'The sound track is ' + Math.round(record.duration) + ' seconds long.' });
  }
  return record;
}

export function audioIfReady(file) {
  return decoded.get(keyOf(file)) || null;
}

function resample(data, from, to) {
  const ratio = to / from;
  const out = new Float32Array(Math.max(1, Math.round(data.length * ratio)));
  for (let i = 0; i < out.length; i++) {
    const at = i / ratio;
    const i0 = Math.floor(at);
    const i1 = Math.min(data.length - 1, i0 + 1);
    const f = at - i0;
    out[i] = data[i0] * (1 - f) + data[i1] * f;
  }
  return out;
}

/* ---------- where to cut the audio ---------- */

const WIN_MS = 30000;

/* Cut near the 30 second mark, but at the quietest moment within a couple of
   seconds of it, so a word is not sawn in half at the join. */
export function planWindows(energy, hopMs, totalMs) {
  if (!energy || !energy.length) {
    const out = [];
    for (let at = 0; at < totalMs; at += WIN_MS) out.push({ from: at, to: Math.min(totalMs, at + WIN_MS) });
    return out;
  }
  const out = [];
  let from = 0;
  while (from < totalMs - 400) {
    const target = from + WIN_MS;
    let to = Math.min(totalMs, target);
    if (target < totalMs) {
      const centre = Math.round(target / hopMs);
      const span = Math.round(2000 / hopMs);
      let best = centre;
      let bestV = Infinity;
      for (let i = centre - span; i <= centre + span; i++) {
        if (i <= 0 || i >= energy.length) continue;
        if (energy[i] < bestV) { bestV = energy[i]; best = i; }
      }
      to = Math.max(from + 5000, Math.min(totalMs, best * hopMs));
    }
    out.push({ from, to });
    from = to;
  }
  return out;
}

/* ---------- the job ---------- */

export async function transcribeFile({ file, lang = 'en', size = 'base', audio, onProgress, shouldStop }) {
  const stop = () => !!(shouldStop && shouldStop());
  const info = sizeInfo(size);
  const say = (p) => { if (onProgress) onProgress(p); };
  const started = Date.now();

  const pipe = await recogniser(info.model, info.mb, say);
  if (stop()) return { cues: [], model: info.model, stopped: true };

  const sound = audio || await decodeAudio(file, say);
  const totalMs = Math.round(sound.duration * 1000);
  const windows = planWindows(sound.energy, sound.hopMs, totalMs);

  const words = [];
  const segments = [];
  let usedWords = true;
  let heard = 0;
  let lastEnd = -1;

  for (let n = 0; n < windows.length; n++) {
    if (stop()) break;
    const w = windows[n];
    const fromSample = Math.round((w.from / 1000) * sound.rate);
    const toSample = Math.round((w.to / 1000) * sound.rate);
    const slice = sound.mono.subarray(fromSample, toSample);
    if (slice.length < 1600) continue;

    const done = heard;
    const elapsed = (Date.now() - started) / 1000;
    const rate = done > 0 ? elapsed / done : 0;
    const left = rate > 0 ? Math.max(0, Math.round(rate * (totalMs - done) / 1000)) : 0;
    say({
      phase: 'text',
      pct: 0.15 + 0.85 * (done / Math.max(1, totalMs)),
      label: 'Listening: ' + Math.floor(done / 1000) + ' s of ' + Math.round(totalMs / 1000) + ' s heard'
        + (left ? ', about ' + (left > 90 ? Math.round(left / 60) + ' minutes' : left + ' seconds') + ' to go' : '')
        + '.',
    });

    let result = null;
    try {
      result = await pipe(slice, {
        return_timestamps: usedWords ? 'word' : true,
        chunk_length_s: 30,
        stride_length_s: 0,
        language: lang || 'en',
        task: 'transcribe',
      });
    } catch (err) {
      // a browser or export that cannot give word times: take phrase times,
      // which are coarser but still timed, rather than fail the whole film
      if (usedWords) {
        usedWords = false;
        say({ phase: 'text', pct: 0.15 + 0.85 * (done / Math.max(1, totalMs)), label: 'This browser cannot give a time on every word, so the lines are timed by phrase instead. Slightly coarser, still usable.' });
        try {
          result = await pipe(slice, {
            return_timestamps: true,
            chunk_length_s: 30,
            stride_length_s: 0,
            language: lang || 'en',
            task: 'transcribe',
          });
        } catch (err2) {
          throw new Error('The speech model stopped: ' + ((err2 && err2.message) || 'unknown error'));
        }
      } else {
        throw new Error('The speech model stopped: ' + ((err && err.message) || 'unknown error'));
      }
    }

    const chunks = (result && result.chunks) || [];
    if (!chunks.length && result && result.text) {
      chunks.push({ text: result.text, timestamp: [0, (w.to - w.from) / 1000] });
    }
    for (const c of chunks) {
      const ts = c.timestamp || [];
      const s = (Number(ts[0]) || 0) * 1000 + w.from;
      const e = (Number(ts[1]) || (Number(ts[0]) || 0) + 0.3) * 1000 + w.from;
      if (usedWords) {
        if (lastEnd >= 0 && s < lastEnd - 120) continue;   // already covered
        words.push({ text: c.text, timestamp: [s / 1000, e / 1000] });
        lastEnd = Math.max(lastEnd, e);
      } else {
        segments.push({ text: c.text, timestamp: [s / 1000, e / 1000] });
      }
    }
    heard = w.to;
  }

  // normally one or the other; if a browser gives word times for the first
  // windows and not the later ones, both lists are kept and joined in order
  const raw = (words.length ? cuesFromWords(words) : []).concat(segments.length ? cuesFromSegments(segments) : []);
  const cues = snapCues(raw, sound.energy, sound.hopMs);
  say({ phase: 'text', pct: 1, label: 'Done listening.' });

  return {
    cues,
    words,
    usedWords,
    model: info.model,
    seconds: (Date.now() - started) / 1000,
    audioSeconds: totalMs / 1000,
    stopped: stop(),
  };
}
