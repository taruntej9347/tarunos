// Study numbers: classes, pace, revision, today's plan, sleep and phone time.
const DAY = 864e5, NAME = 'Tarun';
const GOALS0 = { pre: '2027-05-23', mains: '2027-08-20', buffer: 45, steps: 10000, sleep: 7, classes: 3 };
const goals = () => ({ ...GOALS0, ...kv('goals', {}) });
const DATES = [['2027-01-13', 'UPSC notification'], ['2027-02-02', 'Last date to apply']];
const CUT = { 2015: { GEN: 107.34 }, 2016: { GEN: 116 }, 2017: { GEN: 105.34 }, 2018: { GEN: 98 }, 2019: { GEN: 98 }, 2020: { GEN: 92.51 }, 2021: { GEN: 87.54 }, 2022: { GEN: 88.22 }, 2023: { GEN: 75.41 }, 2024: { GEN: 87.98, OBC: 87.28, EWS: 85.92, SC: 79.03, ST: 74.23 }, 2025: { GEN: 92.66, OBC: 92, EWS: 89.34, SC: 84, ST: 82.66 } };
const WEIGHT = [['Polity', 14.5, 15], ['History & Culture', 15.6, 14], ['Geography', 11.5, 12], ['Economy', 15.7, 16], ['Environment & Ecology', 15.1, 15], ['Science & Tech', 11.7, 13], ['Current Affairs & Misc', 15.9, 15]];
const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()), today = () => day0(new Date());
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const from = s => { const [y, m, d] = String(s).split('-'); return new Date(+y, m - 1, +d) };
const dd = (a, b) => Math.round((day0(a) - day0(b)) / DAY), plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nice = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), niceY = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : w.endsWith('s') ? 'es' : 's');
const tm = s => { const [h, m] = String(s).split(':'); return +h * 60 + +m }, hm = m => Math.floor(m / 60) + 'h ' + String(Math.round(m % 60)).padStart(2, '0') + 'm';
const clock12 = m => { m = (Math.round(m) + 1440) % 1440; const h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm') };
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const avg = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;

// ---------- classes ----------
// one class: [date, class no, module, subject, topic, hours, running, short, mastered, id]
const logs = () => state.classes.map(r => [r.day, r.class_no, r.module, r.subject, r.topic || '', +r.hours, r.running, r.short, r.mastered, r.id]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
function study() {
  const L = logs(), course = kv('course', []), G = goals(), asOf = today();
  const mods = course.map(m => { const r = L.filter(x => x[2] === m.code); return { ...m, done: Math.min(m.n, new Set(r.map(x => x[1])).size), rows: r, run: r.filter(x => x[6]).length, sh: r.filter(x => x[7]).length } });
  const total = mods.reduce((a, m) => a + m.n, 0), done = mods.reduce((a, m) => a + m.done, 0), first = L.length ? from(L[0][0]) : asOf;
  const inLast = n => L.filter(x => { const k = dd(asOf, from(x[0])); return k >= 0 && k < n }).length, days = new Set(L.map(x => x[0]));
  const left = total - done, dP = Math.max(1, dd(from(G.pre), asOf)); let act = 0; for (let i = 0; i < 30; i++) if (days.has(iso(plus(asOf, -i)))) act++;
  return { G, L, mods, total, done, left, asOf, first, days, act, p7: inLast(7) / 7, p30: inLast(30) / 30, pAll: L.length / (dd(asOf, first) + 1), hours: L.reduce((a, x) => a + x[5], 0), dP, dM: Math.max(0, dd(from(G.mains), asOf)), need: left / dP, needRev: left / Math.max(1, dP - G.buffer) };
}
const currentMod = S => { const l = S.L.filter(x => S.mods.some(m => m.code === x[2] && m.done < m.n)).at(-1); return (l && S.mods.find(m => m.code === l[2])) || S.mods.find(m => m.done && m.done < m.n) || S.mods.find(m => !m.done) };
const nextClass = m => { const d = new Set(m.rows.map(x => x[1])); for (let n = m.start; n <= m.end; n++) if (!d.has(n)) return n; return m.end };
function streak() {
  const days = new Set(logs().map(x => x[0]).concat(attempts.map(a => iso(new Date(a.end))))); let d = today(), n = 0;
  if (!days.has(iso(d))) d = plus(d, -1); while (days.has(iso(d))) { n++; d = plus(d, -1) } return n;
}

// ---------- revision, mistakes, plan ----------
function dueList() {
  const S = study(), t0 = today(), done = kv('rev', {}), out = [], last = {};
  for (const x of S.L) { const n = x[4] || x[3]; last[n] = { n, sub: x[3], d: x[0], id: x[9] } }
  for (const x of Object.values(last)) for (const g of [1, 7, 30]) { const w = plus(from(x.d), g), k = x.n + '|' + x.d + '|' + g; if (!done[k] && dd(w, t0) >= -7) { out.push({ k, title: x.n, sub: x.sub === x.n ? 'Class notes' : x.sub, g, w, kind: 'Topic', subs: covText(x.id, 8) }); break } }
  for (const a of attempts) { const ids = Object.keys(a.ans).filter(i => a.ans[i] && byId[i] && a.ans[i] !== byId[i].a); if (!ids.length) continue; for (const g of [1, 7, 30]) { const w = plus(new Date(a.end), g), k = a.id + '|' + g; if (!done[k] && dd(w, t0) >= -7) { out.push({ k, title: pl(ids.length, 'question') + ' you got wrong', sub: 'From your ' + nice(new Date(a.end)) + ' attempt', g, w, kind: 'Quiz', ids }); break } } }
  return out.sort((a, b) => a.w - b.w);
}
const WHY = ["Didn't know", 'Confused', 'Silly mistake'];
function mistakes() {
  const m = {}, why = kv('why', {});
  for (const a of attempts) for (const id in a.ans) { const q = byId[id]; if (!q || !a.ans[id]) continue; if (a.ans[id] === q.a) delete m[id]; else m[id] = { q, mine: a.ans[id], at: a.end } }
  return Object.values(m).sort((a, b) => b.at - a.at).map(x => ({ ...x, why: why[x.q.id] || '' }));
}
const topicName = k => k.slice(k.indexOf('/') + 1);
const weakest = () => group(q => q.subject + '/' + q.topic).filter(x => x.wrong && !x.k.startsWith('Current affairs') && Q.some(q => q.subject + '/' + q.topic === x.k)).sort((a, b) => a.acc - b.acc || b.n - a.n);
function planItems() {
  const S = study(), cur = currentMod(S), due = dueList().filter(x => dd(x.w, new Date()) <= 0), weak = weakest()[0], l = [], logged = S.L.filter(x => x[0] === iso(new Date())).length;
  if (cur) l.push({ k: 'class', t: `Watch class ${nextClass(cur)} of ${cur.name}`, s: `${(T => T ? 'Next topic: ' + T.n + '. ' : '')(nextTopic(cur.code))}${logged} of ${S.G.classes} classes logged today`, m: 180, go: 'log', b: 'Log it' });
  if (due.length) l.push({ k: 'rev', t: `Revise ${pl(due.length, 'item')} due today`, s: due.slice(0, 2).map(x => x.title).join(', '), m: 40, go: 'revision', b: 'Open' });
  l.push({ k: 'quiz', t: weak ? '10-question quiz, starting with ' + topicName(weak.k) : '10-question mixed quiz', s: weak ? `Your accuracy there is ${weak.acc}%` : 'From every subject, to see where you stand', m: 20, quiz: 1, b: 'Start' });
  l.push({ k: 'news', t: "Read today's newspapers", s: 'The Hindu and The Indian Express', m: 90, go: 'news', b: 'Open' });
  l.push({ k: 'mains', t: 'Write one Mains answer', s: cur ? cur.paper + ', 150 words' : '150 words', m: 15, go: 'mains', b: 'Open' });
  const bib = window.BW?.item(); if (bib) l.splice(new Date().getHours() < 10 ? 0 : 1, 0, bib);
  if (sleepPlan()?.short) l.sort((a, b) => (b.k === 'rev') - (a.k === 'rev'));
  return l.concat(kv('tasks', []).filter(x => x.d === iso(new Date())).map(x => ({ k: x.k, t: x.t, s: 'Added by you', m: x.m || 30, own: 1 })));
}
const ticks = () => { const t = kv('ticks-' + iso(new Date()), {}); return window.BW ? { ...t, bible: BW.done() } : t };
const planRows = l => { const t = ticks(); return `<div class="todo">${l.map(x => `<div class="${t[x.k] ? 'done' : ''}"><label><input type="checkbox" data-tick="${esc(x.k)}" ${t[x.k] ? 'checked' : ''}><span><b>${esc(x.t)}</b><br><span class="soft small">${esc(x.s)}, ${x.m} min</span></span></label>${x.b ? `<button class="btn" ${x.quiz ? 'data-weak="1"' : `data-go="${x.go}"`}>${x.b}</button>` : ''}${x.own ? `<button class="btn" data-untask="${esc(x.k)}">Remove</button>` : ''}</div>`).join('')}</div>` };
function weakQuiz() {
  const w = weakest().map(x => x.k), rank = q => { const i = w.indexOf(q.subject + '/' + q.topic); return i < 0 ? 999 : i }, last = lastAnswers();
  const pool = Q.filter(q => q.subject !== 'Current affairs' && last[q.id] !== q.a).map(q => [Math.floor(rank(q)), Math.random(), q.id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const pick = pool.filter(x => x[0] < 999).slice(0, 6), rest = pool.filter(x => !pick.includes(x)).sort((a, b) => a[1] - b[1]).slice(0, 10 - pick.length);
  startSet([...pick, ...rest].map(x => x[2]), w.length ? 'Weak topics' : 'Mixed practice');
}

// ---------- sleep and steps ----------
const nights = () => state.health.map(r => ({ d: r.day, bed: r.bed?.slice(0, 5), wake: r.wake?.slice(0, 5), steps: r.steps, water: r.water, ex: r.exercise })).sort((a, b) => a.d < b.d ? -1 : 1).map(x => ({ ...x, len: x.bed && x.wake ? (tm(x.wake) - tm(x.bed) + 1440) % 1440 : null }));
// Target: the average of your previous 7 nights, never under the minimum in Settings (7 hours). After a short night, bedtime moves earlier by half of what was missed, 1 hour at most.
function sleepPlan() {
  const H = nights(), N = H.filter(x => x.len), min = goals().sleep * 60; if (!N.length) return null;
  const last = N.at(-1), w = N.slice(-8, -1).length ? N.slice(-8, -1) : N, mean = avg(w.map(x => x.len)), target = Math.max(min, Math.round(mean / 5) * 5), wake = Math.round(avg(w.map(x => tm(x.wake))) / 5) * 5, miss = Math.max(0, target - last.len), extra = Math.min(60, Math.round(miss / 10) * 5);
  const beds = w.map(x => (tm(x.bed) + 720) % 1440), mb = avg(beds), fresh = last.d === iso(new Date());
  return { H, N, last, fresh, mean, target, wake, miss, bed: wake - target - extra, extra, short: fresh && last.len < 360, spread: Math.round(avg(beds.map(b => Math.abs(b - mb)))), n: w.length };
}
const stepsOf = d => state.health.find(r => r.day === d)?.steps ?? 0;

// ---------- timetable ----------
const routine = () => kv('routine', []);
const KIND = { class: 'c', quiz: 'q', revise: 'r', news: 'n', gym: 'g', break: 'b' };

// ---------- phone ----------
// Screen Time totals where you have them; otherwise minutes in the apps your shortcuts report.
function phoneDays() {
  const out = {}, open = {}, add = (app, a, b) => { const m = (b - a) / 6e4; if (m <= 0) return; const d = iso(new Date(a)), o = out[d] ??= { d, total: 0, apps: {}, opens: 0 }; const x = Math.min(m, 180); o.total += x; o.apps[app] = (o.apps[app] || 0) + x };
  for (const e of [...state.phone_events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const t = Date.parse(e.at);
    if (e.event === 'open') { for (const k in open) { if (k !== e.app) add(k, open[k], t); delete open[k] } open[e.app] = t; const d = iso(new Date(t)); (out[d] ??= { d, total: 0, apps: {}, opens: 0 }).opens++ }
    else if (open[e.app]) { add(e.app, open[e.app], t); delete open[e.app] }
  }
  for (const [d, total, social] of kv('screen', [])) out[d] = { d, total, social, apps: {}, whole: 1, opens: 0 };
  return Object.values(out).sort((a, b) => a.d < b.d ? -1 : 1);
}
const appName = a => ({ BWhatsApp: 'WhatsApp Business' })[a] || a;
