// Data layer: Supabase, plus a copy on this device so the site opens fast and a dropped connection loses nothing.
// Every change is shown at once, put in an outbox, and sent. The outbox is emptied only after Supabase confirms.
const sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY, { auth: { storageKey: 'neet-login' } });
const KEYS = { classes: ['id'], questions: ['id'], attempts: ['id'], health: ['day'], phone_events: ['at', 'app', 'event'], mains: ['id'], notes: ['id'], settings: ['key'], library: ['name', 'part'], activities: ['id'], money: ['id'] };
const LIVE = ['classes', 'attempts', 'health', 'phone_events', 'mains', 'notes', 'settings'];   // fetched at every start
const NEWER = ['activities', 'money'];                                                              // added later: the site still works if their database step was not run
let needsSetup = false;
const noTable = e => /PGRST205|42P01/.test(e?.code || '') || /schema cache|does not exist/i.test(e?.message || '');
const state = Object.fromEntries(Object.keys(KEYS).map(t => [t, []]));
const rowKey = (t, r) => KEYS[t].map(k => r[k]).join('|');
let uid = '', unsent = 0, sendError = '', edits = 0;

// ---------- device copy (IndexedDB, or plain memory where the browser blocks it) ----------
const mem = new Map();
const idb = new Promise(ok => { try { const r = indexedDB.open('neet-os', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null) } catch { ok(null) } });
async function dev(mode, fn) {
  const d = await idb; if (!d) return null;
  return new Promise((ok, no) => { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error) });
}
const devGet = async k => (await dev('readonly', s => s.get(k)).catch(() => null)) ?? mem.get(k);
const devSet = async (k, v) => { mem.set(k, v); await dev('readwrite', s => s.put(v, k)).catch(() => {}) };
const devDel = async k => { mem.delete(k); await dev('readwrite', s => s.delete(k)).catch(() => {}) };
async function devList(prefix) {
  const all = new Map([...mem].filter(([k]) => k.startsWith(prefix)));
  const range = IDBKeyRange.bound(prefix, prefix + '\uffff'), keys = await dev('readonly', s => s.getAllKeys(range)).catch(() => []) || [], vals = await dev('readonly', s => s.getAll(range)).catch(() => []) || [];
  keys.forEach((k, i) => all.set(k, vals[i])); return [...all];
}
async function devClear() { mem.clear(); await dev('readwrite', s => s.clear()).catch(() => {}) }

// ---------- reading ----------
async function fetchAll(table, shape = q => q) {
  const out = [], size = 1000;
  for (let from = 0; ; from += size) {
    let q = shape(sb.from(table).select('*')); for (const k of KEYS[table]) q = q.order(k);
    const { data, error } = await q.range(from, from + size - 1); if (error) throw error;
    for (const r of data) { delete r.user_id; out.push(r) }
    if (data.length < size) return out;
  }
}
const cached = t => uid + ':table:' + t;
async function loadCached() { let any = false; for (const t of [...LIVE, ...NEWER, 'questions']) { const r = await devGet(cached(t)); if (r) { state[t] = r; any = true } } await applyOutbox(); return any }
async function loadLive() {
  await flush();
  const since = new Date(Date.now() - 45 * 864e5).toISOString();
  const got = await Promise.all(LIVE.map(t => fetchAll(t, t === 'phone_events' ? q => q.gte('at', since) : undefined)));
  LIVE.forEach((t, i) => { state[t] = got[i] });
  await loadNewer();
  await applyOutbox();
  LIVE.forEach(t => devSet(cached(t), state[t]));
  const v = kv('questions-version', 0);
  if (!state.questions.length || await devGet(uid + ':qv') !== v) await loadQuestions(v);
}
const ACT_DAYS = 120;                                                                              // older days are fetched when you open them
async function loadNewer() {
  const since = new Date(Date.now() - ACT_DAYS * 864e5).toISOString();
  try { const [a, m] = await Promise.all([fetchAll('activities', q => q.gte('start_at', since)), fetchAll('money')]); state.activities = a; state.money = m; needsSetup = false }
  catch (e) { if (!noTable(e)) throw e; needsSetup = true }
  await applyOutbox(); NEWER.forEach(t => devSet(cached(t), state[t]));
}
async function loadQuestions(v = kv('questions-version', 0)) { state.questions = await fetchAll('questions'); await applyOutbox(); await devSet(cached('questions'), state.questions); await devSet(uid + ':qv', v) }

// ---------- writing ----------
function place(t, row, gone) { const k = rowKey(t, row), i = state[t].findIndex(r => rowKey(t, r) === k); if (gone) { if (i >= 0) state[t].splice(i, 1) } else if (i >= 0) state[t][i] = { ...state[t][i], ...row }; else state[t].push(row) }
async function applyOutbox() { for (const [, o] of await devList(uid + ':out:')) place(o.table, o.row, o.gone) }
// soft: "end this if it is still running". If another device already ended it, that end stays.
async function queue(table, row, gone, soft = false) {
  edits++; place(table, row, gone);
  const k = uid + ':out:' + table + ':' + rowKey(table, row), old = await devGet(k);
  await devSet(k, { table, gone, soft, row: old && !old.gone && !gone ? { ...old.row, ...row } : row, stamp: Date.now() + Math.random() });
  devSet(cached(table), state[table]); unsent++; push();
}
// Something saved in the last instant of a send would miss it, so look once more after each send.
async function push() { await flush(); if (uid && !sendError && (await devList(uid + ':out:')).length) return push() }
const put = (t, row) => queue(t, row, false), endSoft = row => queue('activities', row, false, true), del = (t, row) => queue(t, row, true);
let sendingNow = null;
const flush = () => sendingNow ??= send().finally(() => { sendingNow = null });
async function send() {
  if (!uid) return; sendError = ''; let list;
  while ((list = await devList(uid + ':out:')).length && !sendError) {          // look again after each round: something may have been added meanwhile
    for (const [k, o] of list) {
      try {
        if (o.soft) {
          const { data, error } = await sb.from(o.table).select('*').eq('id', o.row.id).retry(false); if (error) { sendError = error.message || 'No connection'; continue }
          if (data[0]?.end_at) { delete data[0].user_id; if ((await devGet(k))?.stamp === o.stamp) { place(o.table, data[0]); await devDel(k) } continue }
        }
        let q = o.gone ? sb.from(o.table).delete() : sb.from(o.table).upsert(o.row, { onConflict: 'user_id,' + KEYS[o.table].join(',') });
        if (o.gone) for (const c of KEYS[o.table]) q = q.eq(c, o.row[c]);
        const { error } = await q; if (error) { if (NEWER.includes(o.table) && noTable(error)) needsSetup = true; sendError = needsSetup && NEWER.includes(o.table) ? 'the new database step has not been run. Open Money to see how' : error.message || 'No connection'; continue }
        if ((await devGet(k))?.stamp === o.stamp) await devDel(k);              // changed while sending: keep it for the next round
      } catch (e) { sendError = e.message || 'No connection' }
    }
  }
  unsent = list.length; if (sendError) unsent = (await devList(uid + ':out:')).length; window.onSync?.();
}
addEventListener('online', () => flush());
document.addEventListener('visibilitychange', () => { if (!document.hidden && unsent) flush() });

// ---------- staying in step with the other devices ----------
// Fetches only the last two days and a few settings, so it can run every 30 seconds. Answers true when something is different.
let freshBusy = false;
async function freshen(keys) {
  if (freshBusy || !uid || document.hidden) return false; freshBusy = true;
  try {
    await flush(); const c = edits, now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2), day = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-' + String(d0.getDate()).padStart(2, '0');
    const [s, h, k, a, m] = await Promise.all([sb.from('settings').select('*').in('key', keys), fetchAll('health', q => q.gte('day', day)), fetchAll('classes', q => q.gte('day', day)), needsSetup ? null : fetchAll('activities', q => q.gte('start_at', d0.toISOString())), needsSetup ? null : fetchAll('money', q => q.gte('day', day))]);
    if (s.error) throw s.error; if (c !== edits) return false;                         // you changed something meanwhile: look again next time
    const look = () => JSON.stringify([state.activities.filter(r => Date.parse(r.start_at) >= +d0).map(r => [r.id, r.kind, r.also, r.note, Date.parse(r.start_at), r.end_at && Date.parse(r.end_at)]).sort(), ...['health', 'classes', 'money'].map(t => state[t].filter(r => r.day >= day).map(r => Object.keys(r).sort().map(k => r[k])).sort()), keys.map(k => kv(k, null))]), was = look();
    if (a) { const have = new Set(a.map(r => r.id)); state.activities = [...state.activities.filter(r => Date.parse(r.start_at) < +d0 && !have.has(r.id)), ...a] } if (m) state.money = [...state.money.filter(r => r.day < day), ...m];
    state.health = [...state.health.filter(r => r.day < day), ...h]; { const have = new Set(k.map(r => r.id)); state.classes = [...state.classes.filter(r => r.day < day && !have.has(r.id)), ...k] }
    for (const r of s.data) { delete r.user_id; place('settings', r) } await applyOutbox(); for (const t of ['activities', 'money', 'health', 'classes', 'settings']) devSet(cached(t), state[t]);
    return was !== look();
  } catch { return false } finally { freshBusy = false }
}

// ---------- small synced values ----------
const kv = (k, d) => state.settings.find(r => r.key === k)?.value ?? d;
const setKv = (k, value) => put('settings', { key: k, value });
// Things that belong to this device only: filters, colour mode, the quiz in progress.
const local = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('neet-os-' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('neet-os-' + k, JSON.stringify(v)) } catch {} }
};
const DEVICE = ['filters', 'run', 'mode'];
const store = { get: (k, d) => DEVICE.includes(k) ? local.get(k, d) : kv(k, d), set: (k, v) => DEVICE.includes(k) ? local.set(k, v) : setKv(k, v) };

// ---------- the library: big compressed files, fetched once and kept on the device ----------
const lib = {};
async function library(name) {
  if (lib[name]) return lib[name];
  const v = kv('library-version', 0), k = uid + ':lib:' + name; let text = null; const had = await devGet(k);
  if (had && had.v === v) text = had.text;
  else {
    const rows = (await fetchAll('library', q => q.eq('name', name))).sort((a, b) => a.part - b.part); if (!rows.length) return null;
    const bin = Uint8Array.from(atob(rows.map(r => r.body).join('')), c => c.charCodeAt(0));
    text = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); devSet(k, { v, text });
  }
  return lib[name] = name === 'cadre' ? text : JSON.parse(text);
}

// ---------- importing ----------
// Existing rows are left alone, so importing twice, or after you have edited something, never overwrites your work.
async function importRows(table, rows, tell) {
  const size = table === 'library' ? 1 : 400;
  for (let i = 0; i < rows.length; i += size) {
    const { error } = await sb.from(table).upsert(rows.slice(i, i + size), { onConflict: 'user_id,' + KEYS[table].join(','), ignoreDuplicates: true });
    if (error) throw new Error(table + ': ' + error.message); tell?.(Math.min(rows.length, i + size), rows.length);
  }
}
