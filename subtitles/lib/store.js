/* Everything she translates lives in this browser, one record per subtitle file
   name. A browser cannot keep a video file, so only its name is remembered. */

const KEY = 'menna.subs.v1';

function blank() { return { version: 1, projects: {}, last: '', shift: 0 }; }

export function loadAll() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !data.projects) return blank();
    return Object.assign(blank(), data);
  } catch (e) { return blank(); }
}

let writeTimer = 0;
let pending = null;

function flush() {
  writeTimer = 0;
  if (!pending) return;
  const data = pending;
  pending = null;
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { /* quota or private mode: the page keeps working in memory */ }
}

export function saveAll(data, now) {
  pending = data;
  if (now) { flush(); return; }
  clearTimeout(writeTimer);
  writeTimer = setTimeout(flush, 600);
}

export function listProjects() {
  const data = loadAll();
  return Object.keys(data.projects).map((k) => {
    const p = data.projects[k];
    const cues = p.cues || [];
    return {
      key: k,
      name: p.name || k,
      videoName: p.videoName || '',
      count: cues.length,
      done: cues.filter((c) => c.tgt && c.tgt.trim()).length,
      at: p.at || 0,
    };
  }).sort((a, b) => b.at - a.at);
}

export function getProject(key) {
  const data = loadAll();
  return data.projects[key] || null;
}

export function putProject(project) {
  const data = loadAll();
  data.projects[project.key] = project;
  data.last = project.key;
  saveAll(data);
  return data;
}

export function deleteProject(key) {
  const data = loadAll();
  delete data.projects[key];
  if (data.last === key) data.last = '';
  saveAll(data, true);
}

export function setLast(key) {
  const data = loadAll();
  data.last = key;
  saveAll(data);
}

export function backup() {
  return JSON.stringify(loadAll(), null, 1);
}

export function restore(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || !data.projects) throw new Error('Not a backup file');
  const clean = blank();
  for (const k of Object.keys(data.projects)) {
    const p = data.projects[k];
    if (!p || !Array.isArray(p.cues)) continue;
    clean.projects[k] = {
      key: k,
      name: String(p.name || k),
      videoName: String(p.videoName || ''),
      cues: p.cues.map((c) => ({
        start: Math.max(0, Math.round(+c.start || 0)),
        end: Math.max(0, Math.round(+c.end || 0)),
        src: String(c.src || ''),
        tgt: String(c.tgt || ''),
      })),
      at: +p.at || 0,
    };
  }
  clean.last = data.last && clean.projects[data.last] ? data.last : '';
  saveAll(clean, true);
  return Object.keys(clean.projects).length;
}
