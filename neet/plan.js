// One plan for each day, shared by the website, the phone screen and the Tarun Box.
// A day is one of three kinds: a timetable day (blocks of time), an objective day (targets), or a no plan day, which is also what an unchosen day is.
const DY = { k: '', edit: false, hist: [], top: null };
const MODES = [['time', 'Timetable', 'Follow blocks of time that you arrange'], ['goal', 'Objectives', 'Set targets, such as 3 study sessions, and finish them in any order'], ['free', 'No plan', 'Only record what you do']];
const dyToday = () => iso(new Date()), dyNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60 };
const dayRec = k => kv('day-' + k, null) || {};
const dayMode = k => dayRec(k).m || (kv('box-plan-' + k, null)?.length ? 'time' : 'free');
const chosen = k => !!dayRec(k).m;
const setDay = (k, o) => setKv('day-' + k, { ...dayRec(k), ...o });

// ---------- blocks of time ----------
const FROM = { class: 'class', quiz: 'quiz', revise: 'revise', news: 'news', gym: 'walk', pray: 'prayer' };
const FITS = { class: ['class', 'self'], self: ['self', 'class', 'revise'], revise: ['revise', 'self'], quiz: ['quiz', 'answer'], answer: ['answer', 'quiz'], walk: ['walk', 'gym'], gym: ['gym', 'walk'], nap: ['nap', 'eat', 'personal'], eat: ['eat', 'tea'] };
const guess = r => FROM[r.kind] || (/wake/i.test(r.name) ? 'wake' : /lunch|dinner|breakfast|tiffin|eat|food|snack/i.test(r.name) ? 'eat' : /cook/i.test(r.name) ? 'cook' : /bath|ready|fresh/i.test(r.name) ? 'bath' : /office|work/i.test(r.name) ? 'work' : /parent|call/i.test(r.name) ? 'parents' : /sleep/i.test(r.name) ? 'sleep' : r.kind === 'break' ? 'nap' : 'personal');
const quiet_ = a => a === 'sleep' || a === 'wake';                                              // blocks that are never "started" by hand
const planKey = k => (dayMode(k) === 'goal' ? 'goal-plan-' : 'box-plan-') + k;
const ownPlan = k => kv(planKey(k), null);
const usualRows = () => kv('routine', []).map(r => ({ from: r.from, to: r.to, name: r.name || actOf(guess(r)).n, act: guess(r) }));
const toSlots = l => (l || []).map(r => { const a = tm(r.from), b = tm(r.to); return { ...r, a, b: b > a ? b : 1440 } }).sort((p, q) => p.a - q.a);
const slots = k => dayMode(k) === 'free' ? [] : toSlots(ownPlan(k));
const savePlan = (k, l) => { DY.hist = [...DY.hist.filter(h => h.k === planKey(k)).slice(-19), { k: planKey(k), l: ownPlan(k) || [] }]; return setKv(planKey(k), l.map(({ id, from, to, name, act }) => ({ id: id || newId('b'), from, to, name, act }))) };
const fits = (s, kind) => (FITS[s.act] || [s.act]).includes(kind);
// The blocks against what really happened
function check(k) {
  const T = dyToday(), n = k === T ? dyNow() : k < T ? 9999 : -1, S = slots(k).map(s => ({ ...s, own: [], done: 0 }));
  // Each thing you did belongs to one block: the one it overlaps most, or the nearest within 2 hours. A long one can also cover its neighbours.
  for (const x of dayItems(k)) {
    const f = S.filter(s => fits(s, x.kind)).map(s => [s, Math.min(x.b, s.b) - Math.max(x.a, s.a)]).filter(q => q[1] > -120).sort((p, q) => q[1] - p[1]); if (!f.length) continue;
    for (const [s, o] of f) if (o > 0) s.done += o; f[0][0].own.push(x); if (f[0][1] <= 0) f[0][0].done += x.b - x.a;
  }
  const up = state.health.find(h => h.day === k)?.wake;
  return S.map(s => {
    const w = s.act === 'wake' && up ? { a: tm(up) } : null, x = w || s.own.sort((p, q) => p.a - q.a)[0], late = x ? Math.round(x.a - s.a) : 0, part = w ? 1 : Math.min(1, s.done / (s.b - s.a)), V = w ? 'Woke up' : 'Started';
    const st = x ? late > 10 ? ['late', `${V} ${span(late)} late`] : late < -10 ? ['ok', `${V} ${span(-late)} early`] : ['ok', `${V} on time`] : part >= .7 ? ['ok', 'Covered'] : part > .1 ? ['late', 'Partly done'] : n < s.a ? ['', ''] : quiet_(s.act) ? ['', ''] : n < s.b ? ['late', 'Not started'] : ['miss', 'Not logged'];
    return { ...s, start: x?.a, part, st, on: n >= s.a && n < s.b, past: n >= s.b };
  });
}

// ---------- targets ----------
const GT = { class: ['Study sessions', 1, 'class'], study: ['Study hours', .5, 'self'], steps: ['Steps', 1000, 'walk'], quiz: ['Quiz questions', 10, 'quiz'], min: ['', 15, ''], own: ['', 1, 'own'] };
const goalsOf = k => dayRec(k).g || [];
const goalName = o => o.t === 'own' ? o.name : o.t === 'min' ? actOf(o.k).n : GT[o.t][0];
const goalNum = (o, v) => o.t === 'steps' ? Math.round(v).toLocaleString('en-IN') : o.t === 'study' ? span(v * 60) : o.t === 'min' ? span(v) : String(Math.round(v));
const daySits = k => { const a = from(k).getTime(), b = plus(from(k), 1).getTime(); return sittings(a).filter(q => q.kind === 'class' && q.s >= a && q.s < b) };
const classesOn = k => Math.max(daySits(k).filter(q => !q.live && q.mins >= 20).length, state.classes.filter(c => c.day === k).length);
function goalAt(o, k) {
  const v = o.t === 'class' ? classesOn(k) : o.t === 'study' ? (dayTotals(k).g.study || 0) / 60 : o.t === 'steps' ? state.health.find(h => h.day === k)?.steps || 0 : o.t === 'quiz' ? state.attempts.filter(a => iso(new Date(a.finished_at)) === k).reduce((s, a) => s + (a.total || 0) - (a.skipped || 0), 0) : o.t === 'min' ? dayTotals(k).kinds[o.k] || 0 : o.ok ? 1 : 0;
  return { ...o, v, done: v >= o.n - (o.t === 'study' ? .01 : 0), left: Math.max(0, o.n - v) };
}
const goalList = k => goalsOf(k).map(o => goalAt(o, k));
const inClass = () => { const r = running(); return !!r && (r.kind === 'class' || pauseOf(r) === 'class') };
// "Class 2 of 3", shown while a class runs on an objective day
function goalSay() {
  const k = dyToday(); if (dayMode(k) !== 'goal' || !inClass()) return ''; const c = goalList(k).find(o => o.t === 'class'); if (!c) return ''; const n = c.v + 1, after = c.n - n;
  return n > c.n ? `Your ${pl(c.n, 'session')} ${c.n === 1 ? 'is' : 'are'} done. This one is extra.` : `Session ${n} of ${c.n}. ${after > 0 ? `You have to finish ${after} more after this.` : 'This is the last one for today.'}`;
}
const goalEnd = () => { const k = dyToday(), c = dayMode(k) === 'goal' && goalList(k).find(o => o.t === 'class'); return !c ? '' : c.left ? `${c.v} of ${pl(c.n, 'session')} done, ${c.left} more to go.` : `All ${pl(c.n, 'session')} for today are done.` };
const classLen = () => { const l = sittings(Date.now() - 21 * 864e5).filter(q => q.kind === 'class' && !q.live && q.mins >= 20).map(q => q.mins), h = l.length > 2 ? l : state.classes.slice(-20).map(c => +c.hours * 60).filter(Boolean); return Math.max(30, Math.min(240, h.length ? h.reduce((a, b) => a + b, 0) / h.length : 120)) };
const bedAt = () => { const b = sleepPlan()?.bed; if (b == null) return 1380; const m = (b + 1440) % 1440; return m < 720 ? 1440 : m };
function goalNeed(k) {
  const L = goalList(k), f = t => L.find(o => o.t === t)?.left || 0, r = running(), live = k === dyToday() && inClass() ? Math.min(classLen() * .9, (Date.now() - r.s + (isPause(r) ? 0 : runBase(r))) / 6e4) : 0, cls = Math.max(0, f('class') * classLen() - live);
  return Math.max(cls, f('study') * 60) + f('steps') / 100 + f('quiz') * 1.5 + L.filter(o => o.t === 'min' && !(f('study') && actOf(o.k).g === 'study')).reduce((a, o) => a + o.left, 0);
}
function goalTime(k) {
  if (k !== dyToday()) return ''; const need = goalNeed(k), bed = bedAt(), left = bed - dyNow(); if (need < 5 || !goalsOf(k).length) return ''; const at = clock12(bed % 1440);
  return left <= 0 ? 'It is past your bedtime. Rest now, and set new targets tomorrow.' : need > left ? `These need about ${span(need)}, but only ${span(left)} ${left < 120 ? 'is' : 'are'} left before bed at ${at}. Do the most important one first.` : `About ${span(need)} still to do, and ${span(left)} left before bed at ${at}.`;
}
// Puts the targets into the free time of the day. You drag them afterwards.
function fitDay(k) {
  const isT = k === dyToday(), P = sleepPlan(), wake = P ? Math.round(P.wake / 15) * 15 : 390, bed = Math.min(1440, bedAt()), r = isT && inClass(), len = Math.ceil(classLen() / 15) * 15, up = Math.ceil(dyNow() / 15) * 15, begin = isT ? r ? Math.ceil((dyNow() + Math.max(15, len - (Date.now() - running().s + runBase(running())) / 6e4)) / 15) * 15 : up : wake;
  const l = isT ? slots(k).filter(s => s.b <= up) : [], out = [], F = kv('fuel', null)?.times || {}, add = (act, a, m, name) => { l.push({ id: newId('b'), act, a, b: a + m, name: name || actOf(act).n }); return true };
  const gaps = () => { const o = []; let c = begin; for (const s of [...l].filter(s => s.b > begin).sort((p, q) => p.a - q.a)) { if (s.a > c) o.push([c, s.a]); c = Math.max(c, s.b) } if (bed > c) o.push([c, bed]); return o };
  const near = (act, at, m, name) => { const g = gaps().filter(g => g[1] - g[0] >= m).map(g => Math.max(g[0], Math.min(at, g[1] - m))).sort((p, q) => Math.abs(p - at) - Math.abs(q - at))[0]; return g == null ? false : add(act, g, m, name) };
  const next = (act, m, name) => { const g = gaps().find(g => g[1] - g[0] >= m + 15) || gaps().find(g => g[1] - g[0] >= m); if (!g) return false; const busy = l.some(s => s.b === g[0] && !quiet_(s.act) && actOf(s.act).g === 'study'); return add(act, g[0] + (busy && g[1] - g[0] >= m + 15 ? 15 : 0), m, name) };
  if (!isT) add('wake', wake, 15); if (!isT) add('bath', wake + 15, 30);
  for (const [n, t, m] of [['Breakfast', F.b || '08:00', 30], ['Lunch', F.l || '13:00', 45], ['Dinner', F.d || '20:30', 30]]) if (tm(t) >= begin && tm(t) + m <= bed) near('eat', tm(t), m, n);
  const L = goalList(k), g = t => L.find(o => o.t === t)?.left || 0, q15 = m => Math.max(15, Math.ceil(m / 15) * 15);
  let walk = q15(Math.min(120, g('steps') / 100)); if (g('steps')) { if (walk > 60) { near('walk', begin + 30, 45, 'Walk') || out.push('a walk'); walk -= 45 } near('walk', 1080, Math.min(75, walk), 'Walk') || out.push('a walk') }
  const nC = Math.max(0, g('class') - (r ? 1 : 0)), c0 = classesOn(k) + (r ? 1 : 0); let miss = 0; for (let i = 0; i < nC; i++) next('class', len, `Study session ${c0 + i + 1}`) || miss++; if (miss) out.push(pl(miss, 'session'));
  let st = g('study') * 60 - (g('class') * len); while (st > 10) { const m = q15(Math.min(90, st)); if (!next('self', m)) { out.push(`${span(st)} of study`); break } st -= m }
  if (g('quiz')) next('quiz', q15(g('quiz') * 1.5)) || out.push('the quiz'); for (const o of L.filter(o => o.t === 'min' && o.left > 5)) next(o.k, q15(Math.min(120, o.left))) || out.push(goalName(o).toLowerCase());
  return { l: l.map(s => ({ id: s.id, from: hhmm(s.a), to: hhmm(s.b % 1440), name: s.name, act: s.act })), out };
}

// ---------- the card at the top of the day ----------
const dyDate = k => k === dyToday() ? 'Today' : k > dyToday() ? 'Tomorrow' : nice(from(k));
const goalRows = (k, edit) => goalList(k).map((o, i) => `<div class="dg ${o.done ? 'ok' : ''}">${o.t === 'own' && k <= dyToday() ? `<button class="dg-t" data-gtick="${i}" aria-pressed="${!!o.ok}" aria-label="${esc(goalName(o))} done">${o.ok ? '✓' : ''}</button>` : `<span class="a-ic g-${o.t === 'steps' ? 'health' : o.t === 'min' ? actOf(o.k).g : 'study'}">${ico(o.t === 'min' ? o.k : GT[o.t][2], 22)}</span>`}<div class="dg-n"><b>${esc(goalName(o))}</b>${o.t === 'own' ? `<small>${o.ok ? 'Done' : k < dyToday() ? 'Not reached' : 'Tick it when it is done'}</small>` : `<small>${goalNum(o, o.v)} of ${goalNum(o, o.n)}${k < dyToday() ? o.done ? ', reached' : ', not reached' : o.done ? ', reached' : o.t === 'class' && k === dyToday() && inClass() ? `, session ${o.v + 1} is on` : ''}</small><span class="track"><i style="width:${Math.min(100, o.v / o.n * 100)}%"></i></span>`}</div>${edit ? `<span class="dg-e">${o.t === 'own' ? '' : `<button data-gstep="${i},-1" aria-label="Less">−</button><button data-gstep="${i},1" aria-label="More">+</button>`}<button data-gdel="${i}" aria-label="Remove ${esc(goalName(o))}">×</button></span>` : `<strong>${o.done ? '✓' : o.t === 'own' ? '' : goalNum(o, o.left) + ' left'}</strong>`}</div>`).join('');
const QUICK_G = () => [['class', 3], ['steps', goals().steps || 10000], ['study', 6], ['quiz', 20]].filter(([t]) => !goalsOf(DY.on).some(o => o.t === t));
function dayBody(k) {
  const m = dayMode(k), past = k < dyToday(), S = slots(k), L = goalList(k), ok = L.filter(o => o.done).length;
  if (m === 'free') return `<p class="soft">${past ? 'No plan was set for this day.' : k > dyToday() ? 'No plan for tomorrow yet. Choose one above, or leave it.' : `${chosen(k) ? 'No plan today.' : 'You have not chosen, so this is a no plan day.'} Your time is only recorded. You can change this at any time.`}</p>`;
  if (m === 'time') { const C = check(k), on = C.find(s => s.on), nx = C.find(s => !s.past && !s.on), did = C.filter(s => s.past && s.st[0] === 'ok').length, pastN = C.filter(s => s.past && !quiet_(s.act)).length; return S.length ? `<p>${past ? `${did} of ${pl(S.length, 'block')} followed.` : k > dyToday() ? `${pl(S.length, 'block')}, from ${clock12(S[0].a)} to ${clock12(S.at(-1).b % 1440)}.` : `${on ? `<b>Now: ${esc(on.name)}</b> until ${clock12(on.b % 1440)}. ` : ''}${nx ? `Next: ${esc(nx.name)} at ${clock12(nx.a)}.` : on ? '' : 'Your timetable for today is finished.'}`}</p>${past ? '' : `<div class="row"><button class="btn go" data-dparr>Arrange</button><button class="btn" data-dpsrc>Use another timetable</button></div>`}` : past ? '<p class="soft">This timetable was empty.</p>' : `<p>Start from a timetable you already made, or drag in your own blocks.</p><div class="row"><button class="btn go" data-dpsrc>Choose a timetable</button><button class="btn" data-dparr>Start empty</button></div>` }
  const ed = !past && (DY.edit || !L.length), Q_ = ed ? QUICK_G() : [], t = goalTime(k);
  return `${L.length ? `<p class="dg-s"><b>${ok} of ${L.length}</b> ${past ? ok === L.length ? 'reached. A full day.' : 'reached. The rest stayed open on this day.' : 'reached'}</p>` : past ? '<p class="soft">No targets were set.</p>' : '<p>What do you want to finish? Tap one, then change the number.</p>'}${goalRows(k, ed)}${Q_.length || ed ? `<div class="row dg-q">${Q_.map(([t, n]) => `<button class="chip" data-gq="${t},${n}">+ ${goalNum({ t }, n)} ${t === 'study' ? 'of study' : t === 'class' ? 'sessions' : t === 'steps' ? 'steps' : 'quiz questions'}</button>`).join('')}<button class="chip" data-gnew>+ Something else</button></div>` : ''}${t ? `<p class="small soft">${t}</p>` : ''}${past || !L.length ? '' : `<div class="row">${ed ? '<button class="btn go" data-gok>Done</button>' : '<button class="btn" data-ged>Change targets</button>'}<button class="btn" data-gfit>${S.length ? 'Fit again' : 'Fit into my day'}</button>${S.length ? '<button class="btn" data-dparr>Arrange</button>' : ''}</div>`}`;
}
function dayBar(k, two = true) {
  if (two && k >= dyToday() && DY.k > dyToday()) k = DY.k; DY.on = k; const m = dayMode(k), T = dyToday(), past = k < T, tom = iso(plus(new Date(), 1));
  return `<section class="panel d-bar" aria-label="Plan for the day"><div class="hd2"><h2>${past ? nice(from(k)) + ': ' + MODES.find(x => x[0] === m)[1].toLowerCase() : 'What kind of day?'}</h2>${past || !two ? '' : `<div class="seg d-two">${[[T, 'Today'], [tom, 'Tomorrow']].map(([d, n]) => `<button data-dk="${d}" aria-pressed="${k === d}">${n}</button>`).join('')}</div>`}</div>${past ? '' : `<div class="d-modes" role="group" aria-label="Kind of day">${MODES.map(([v, n, s]) => `<button data-dm="${v}" aria-pressed="${(chosen(k) || m !== 'free') && m === v}"><b>${n}</b><small>${s}</small></button>`).join('')}</div>`}${dayBody(k)}</section>`;
}
// Which kind of day works best for you
function modeCard() {
  const D = state.settings.filter(r => /^day-\d/.test(r.key) && r.value?.m).map(r => r.key.slice(4)).sort(), out = {}; if (!D.length) return '';
  for (let i = 1; i <= 28; i++) { const k = iso(plus(new Date(), -i)); if (k < D[0]) break; const t = dayTotals(k); if (!t.logged) continue; const o = out[dayMode(k)] ??= { n: 0, m: 0 }; o.n++; o.m += t.g.study || 0 }
  const l = MODES.filter(m => out[m[0]]).map(([v, n]) => [n, out[v].m / out[v].n, out[v].n]).sort((a, b) => b[1] - a[1]); if (l.length < 2) return '';
  return `<div class="panel"><h2>Which kind of day works for you</h2>${l.map(([n, m, c]) => `<div class="a-avg g-study"><span>${n}</span><span class="track"><i style="width:${m / Math.max(1, l[0][1]) * 100}%"></i></span><b>${span(m)}</b></div>`).join('')}<p class="small soft">Average study on ${l.map(x => `${pl(x[2], x[0].toLowerCase() === 'no plan' ? 'no plan day' : x[0].toLowerCase() + ' day')}`).join(', ')}, from the last 4 weeks.</p></div>`;
}

// ---------- windows ----------
const pastPlans = k => state.settings.filter(r => /^box-plan-\d/.test(r.key) && r.value?.length && r.key.slice(9) !== k && r.key.slice(9) <= dyToday()).map(r => ({ k: r.key.slice(9), l: r.value })).sort((a, b) => a.k < b.k ? 1 : -1);
const savedTT = () => kv('tt-saved', []) || [];
const ttSay = l => { const S = toSlots(l), st = S.filter(s => actOf(s.act).g === 'study').reduce((a, s) => a + s.b - s.a, 0); return `${pl(S.length, 'block')}, ${span(st)} of study` };
function sourceSheet(k) {
  const U = usualRows(), P = pastPlans(k), yk = iso(plus(from(k), -1)), row = (v, n, l, del_) => `<div class="tt-r"><button type="button" data-ttuse="${esc(v)}"><b>${esc(n)}</b><small>${ttSay(l)}</small></button>${del_ ? `<button type="button" class="mini" data-ttdel="${esc(del_)}" aria-label="Delete ${esc(n)}">×</button>` : ''}</div>`; DY.on = k;
  sheet(`<form><h2>Start from which timetable?</h2>${savedTT().length ? '<h3>Saved</h3>' + savedTT().map(s => row('s:' + s.id, s.n, s.l, s.id)).join('') : ''}${P.length ? '<h3>Days before</h3>' + P.slice(0, 21).map(p => row('d:' + p.k, p.k === yk ? k === dyToday() ? 'Yesterday' : 'The day before' : p.k === dyToday() ? 'Today' : from(p.k).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }), p.l)).join('') : ''}${U.length ? '<h3>From Settings</h3>' + row('u:', 'My usual timetable', U) : ''}${P.length || savedTT().length ? '' : '<p class="small soft">Every timetable you arrange from today is kept here, so you can use it again on any later day.</p>'}<div class="row" style="margin-top:14px"><button type="button" class="btn" data-ttuse="e:">Start empty</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, () => {});
}
function editBlock(k, id, preset = {}) {
  const S = slots(k), s = S.find(x => x.id === id), n = Math.ceil(dyNow() / 15) * 15, a0 = s ? s.from : preset.from || hhmm(k > dyToday() ? S.at(-1)?.b % 1440 || 360 : Math.min(n, 1380)), b0 = s ? s.to : preset.to || hhmm((tm(a0) + 60) % 1440);
  const d = sheet(`<form class="form"><h2 class="full">${s ? 'Change this block' : 'Add a block'}</h2><label class="pick full"><span>Activity</span><select name="act"><option value="wake">Wake up</option>${actOptions(s?.act || preset.act || 'class')}<option value="sleep">Sleep</option></select></label>${inField('from', 'Starts', 'time', a0, 'required')}${inField('to', 'Ends', 'time', b0, 'required')}<label class="pick full"><span>Name (optional)</span><input name="name" value="${esc(s?.name || '')}" maxlength="40" placeholder="For example: Physics problems"></label><p class="full small soft">This changes ${k > dyToday() ? 'tomorrow' : 'today'} only.</p><p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button>${s ? '<button type="button" class="btn" id="sl-del">Remove</button>' : ''}</div></form>`, f => {
    const a = tm(f.from.value), b = tm(f.to.value) || 1440; if (b <= a) return 'The end must be after the start. For a block past midnight, end it at 12:00 am.';
    const hit = S.find(x => x.id !== id && a < x.b && b > x.a); if (hit) return `This overlaps ${hit.name}, ${clock12(hit.a)} to ${clock12(hit.b % 1440)}.`;
    const typed = f.name.value.trim(), same = s && typed === s.name && f.act.value !== s.act;                             // a new activity gets its own name, unless you typed one
    savePlan(k, [...S.filter(x => x.id !== id), { id: s?.id || newId('b'), from: f.from.value, to: f.to.value, act: f.act.value, name: !typed || same ? actOf(f.act.value).n : typed }]).then(() => window.refreshUI());
  }); d.querySelector('[name=act]').value = s?.act || preset.act || 'class';
  const x = $('sl-del'); if (x) x.onclick = () => { savePlan(k, S.filter(q => q.id !== id)).then(() => window.refreshUI()); d.close() };
}
const goalSheet = k => sheet(`<form><h2>Add a target</h2><label class="pick"><span>What</span><select name="t"><option value="class">Study sessions</option><option value="study">Study hours</option><option value="steps">Steps</option><option value="quiz">Quiz questions</option><option value="own">Something of my own, to tick off</option><optgroup label="Minutes of an activity">${actAll().filter(a => !['class', 'other'].includes(a.k)).map(a => `<option value="min:${esc(a.k)}">${esc(a.n)}</option>`).join('')}</optgroup></select></label><label class="pick" id="g-n"><span>How many</span><input name="n" inputmode="decimal" value="3"></label><label class="pick" id="g-w" hidden><span>What do you want to finish?</span><input name="w" maxlength="80" placeholder="For example: finish the Genetics notes"></label><p class="err" role="alert"></p><div class="row"><button class="btn go">Add</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => {
  const [t, a] = f.t.value.split(':'), n = parseFloat(f.n.value.replace(/,/g, '')), w = f.w.value.trim(), max = { class: 12, study: 16, steps: 60000, quiz: 300, min: 960 }[t]; if (t === 'own' ? !w : !(n > 0 && n <= max)) return t === 'own' ? 'Write what you want to finish.' : `Please enter a number up to ${max.toLocaleString('en-IN')}.`;
  const G = goalsOf(k).filter(o => t === 'own' || o.t !== t || o.k !== a); setDay(k, { g: [...G, t === 'own' ? { t, n: 1, name: w } : t === 'min' ? { t, k: a, n } : { t, n }] }).then(() => window.refreshUI());
});
document.addEventListener('change', e => { const f = e.target.form; if (e.target.name !== 't' || !f || !$('g-n')) return; const t = f.t.value; $('g-n').hidden = t === 'own'; $('g-w').hidden = t !== 'own'; $('g-n').querySelector('span').textContent = t.startsWith('min') ? 'Minutes' : t === 'study' ? 'Hours' : 'How many'; f.n.value = { class: 3, study: 6, steps: goals().steps || 10000, quiz: 20 }[t] || 30 });

// ---------- arranging the day by dragging ----------
const PXM = 1.2, SNAP = 15, TRAY = ['wake', 'class', 'self', 'revise', 'quiz', 'answer', 'news', 'eat', 'cook', 'bath', 'walk', 'gym', 'prayer', 'nap', 'parents', 'sleep'];
const LEN = { wake: 15, revise: 45, quiz: 30, news: 45, eat: 30, cook: 45, bath: 30, walk: 45, prayer: 30, nap: 30, parents: 30, sleep: 60 }, lenOf = a => a === 'class' ? Math.ceil(classLen() / 15) * 15 : LEN[a] || 60;
const blk = (s, more = '') => { const h = (s.b - s.a) * PXM - 2; return `<div class="dp-b g-${actOf(s.act).g} ${h < 34 ? 'thin' : ''}" data-bl="${esc(s.id)}" role="button" tabindex="0" style="top:${s.a * PXM}px;height:${h}px" aria-label="${esc(s.name)}, ${clock12(s.a)} to ${clock12(s.b % 1440)}. Tap to change, hold to move." ${more}><b>${esc(s.name)}</b><span>${clock12(s.a)} to ${clock12(s.b % 1440)}</span><i data-rs="${esc(s.id)}" aria-hidden="true"></i></div>` };
function planner() {
  const k = DY.k >= dyToday() ? DY.k : dyToday(), S = slots(k), n = dyNow(), isT = k === dyToday(), un = DY.hist.some(h => h.k === planKey(k)); DY.on = k;
  if (dayMode(k) === 'free') return head('Arrange my day', '') + `<div class="panel"><p>${isT ? 'Today' : 'Tomorrow'} is a no plan day. Make it a timetable day to arrange blocks.</p><button class="btn go" data-dm="time">Make it a timetable day</button></div>`;
  return head(isT ? 'Arrange today' : 'Arrange tomorrow', S.length ? ttSay(ownPlan(k)) : 'Hold a block below and drag it onto the timeline.', `<div class="row dp-top"><button class="mini" data-dpundo ${un ? '' : 'disabled'}>Undo</button><button class="mini" data-ttsave ${S.length ? '' : 'disabled'}>Save as</button><button class="mini" data-dpsrc>Use another</button></div>`)
    + `<div class="dp"><div class="dp-s" id="dp-s" tabindex="0" role="region" aria-label="Timeline"><div class="dp-d" id="dp-d" style="height:${1440 * PXM}px">${Array.from({ length: 24 }, (_, h) => `<div class="c-h" style="top:${h * 60 * PXM}px"><span>${h ? (h % 12 || 12) + (h < 12 ? ' am' : ' pm') : ''}</span></div>`).join('')}${S.map(s => blk(s)).join('')}${isT ? `<em class="c-now" style="top:${n * PXM}px"></em>` : ''}<div id="dp-l" hidden></div></div></div>
    <div class="dp-t" id="dp-t"><p class="small soft dp-h">Drag onto the timeline, or tap to add at the next free time. Hold a block to move it, pull its lower edge to change its length, and drop it here to remove it.</p><p class="small soft dp-h2">Drag up, or tap to add. Hold a block to move it.</p><p class="dp-x">Drop here to remove</p><div class="dp-c">${TRAY.map(a => { const x = actOf(a); return `<button class="dp-k g-${x.g}" data-tray="${a}">${ico(a, 20)}<span>${esc({ prayer: 'Prayer', nap: 'Rest', parents: 'Call home', bath: 'Bath', self: 'Self-study', answer: 'Answers' }[a] || x.n)}</span></button>` }).join('')}<button class="dp-k" data-dpnew>${ico('own', 20)}<span>Other</span></button></div></div></div>`;
}
const plannerScroll = () => { const s = $('dp-s'); if (!s) return; const S = slots(DY.on), at = DY.on === dyToday() ? dyNow() - 60 : (S[0]?.a ?? 360) - 30; s.scrollTop = DY.top ?? Math.max(0, at * PXM); s.onscroll = () => { DY.top = s.scrollTop } };
// The nearest free place for a block of this length. If the gap is smaller, the block becomes shorter.
function freeAt(a, len, S, min = 0) {
  const g = []; let c = min; for (const s of [...S].sort((p, q) => p.a - q.a)) { if (s.a > c) g.push([c, s.a]); c = Math.max(c, s.b) } if (c < 1440) g.push([c, 1440]);
  return g.filter(x => x[1] - x[0] >= SNAP).map(([p, q]) => { const L = Math.min(len, q - p), s = Math.max(p, Math.min(a, q - L)); return { a: s, b: s + L, c: Math.abs(s - a) + (len - L) * .5 } }).sort((x, y) => x.c - y.c)[0] || null;
}
const toRow = s => ({ id: s.id, act: s.act, name: s.name, from: hhmm(s.a), to: hhmm(s.b % 1440) });
let DG = null;                                                                                       // the block being dragged
function dragStart(e, o) {
  DG = { x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch', on: false, ...o };
  if (DG.kind === 'move' && DG.touch) DG.t = setTimeout(() => { if (DG && !DG.on) { navigator.vibrate?.(15); dragOn() } }, 220); if (DG.kind === 'size') { e.preventDefault(); dragOn() }
}
function dragOn() {
  const S = slots(DY.on), s = S.find(x => x.id === DG.bl); DG.on = true; DG.S = S.filter(x => x.id !== DG.bl); DG.s = s || { id: '', act: DG.act, name: actOf(DG.act).n }; DG.len = s ? s.b - s.a : lenOf(DG.act); document.body.classList.add('dragging');
  const el = DG.bl && document.querySelector(`[data-bl="${CSS.escape(DG.bl)}"]`); if (el) { DG.off = (DG.y - el.getBoundingClientRect().top) / PXM; el.classList.add('lifted') } else DG.off = Math.min(20, DG.len / 2);
  if (DG.kind === 'size') DG.gap = DG.s.b - (DG.y - $('dp-d').getBoundingClientRect().top) / PXM;                    // grabbed a little above the edge
  if (DG.kind !== 'size') { const g = DG.g = document.createElement('div'); g.className = `dp-g g-${actOf(DG.s.act).g}`; g.textContent = DG.s.name; document.body.append(g) }
  const loop = () => { if (!DG?.on) return; const b = $('dp-s')?.getBoundingClientRect(); if (b && DG.cx > b.left - 20 && DG.cx < b.right + 20) { const up = b.top + 56 - DG.cy, dn = DG.cy - (b.bottom - 56); if (up > 0 && DG.cy > b.top - 40) $('dp-s').scrollTop -= Math.min(14, up / 4 + 1); else if (dn > 0 && DG.cy < b.bottom + (DG.kind === 'size' ? 60 : 12)) $('dp-s').scrollTop += Math.min(14, dn / 4 + 1); dragMove() } DG.r = requestAnimationFrame(loop) }; dragMove(); loop();
}
function dragMove() {
  const b = $('dp-s').getBoundingClientRect(), m = (DG.cy - $('dp-d').getBoundingClientRect().top) / PXM, sn = v => Math.round(v / SNAP) * SNAP, l = $('dp-l'); if (DG.g) DG.g.style.transform = `translate(${DG.cx}px,${DG.cy}px)`;
  if (DG.kind === 'size') { const lim = Math.min(1440, ...DG.S.filter(x => x.a >= DG.s.b).map(x => x.a)); DG.to = { a: DG.s.a, b: Math.max(DG.s.a + SNAP, Math.min(lim, sn(m + DG.gap))) } }
  else { const inS = DG.cy > b.top - 10 && DG.cy < b.bottom && DG.cx > b.left - 10 && DG.cx < b.right + 10; DG.to = inS ? freeAt(Math.max(0, Math.min(1440 - SNAP, sn(m - DG.off))), DG.len, DG.S) : null; const t = $('dp-t').getBoundingClientRect(); DG.bin = !!DG.bl && !inS && DG.cy > t.top && DG.cx > t.left && DG.cx < t.right; $('dp-t').classList.toggle('bin', DG.bin) }
  l.hidden = !DG.to; if (DG.to) { l.className = `dp-l g-${actOf(DG.s.act).g}`; l.style.top = DG.to.a * PXM + 'px'; l.style.height = (DG.to.b - DG.to.a) * PXM - 2 + 'px'; l.innerHTML = `<b>${esc(DG.s.name)}</b> ${clock12(DG.to.a)} to ${clock12(DG.to.b % 1440)}` }
}
function dragEnd(ok) {
  const d = DG; DG = null; if (!d) return; clearTimeout(d.t); cancelAnimationFrame(d.r); d.g?.remove(); document.body.classList.remove('dragging'); if (!d.on) return ok && d.tap?.(); const k = DY.on; d.justNow = Date.now(); dragEnd.at = Date.now();
  const l = d.S.map(toRow); if (ok && d.bin) savePlan(k, l).then(() => window.refreshUI()); else if (ok && d.to && !(d.bl && d.to.a === d.s.a && d.to.b === d.s.b)) savePlan(k, [...l, toRow({ ...d.s, ...d.to, id: d.bl || newId('b') })]).then(() => window.refreshUI()); else window.refreshUI();
}
const tapTray = act => { const k = DY.on, S = slots(k), from_ = k === dyToday() ? Math.ceil(dyNow() / 15) * 15 : 0, last = act === 'wake' ? k === dyToday() ? from_ : 360 : S.length ? Math.max(from_, S.at(-1).b) : Math.max(from_, 420), p = freeAt(Math.min(last, 1425), lenOf(act), S, from_) || freeAt(from_, lenOf(act), S); if (!p) return; const s = { id: newId('b'), act, name: actOf(act).n, ...p }; DY.top = Math.max(0, (p.a - 90) * PXM); savePlan(k, [...S.map(toRow), toRow(s)]).then(() => window.refreshUI()) };
document.addEventListener('pointerdown', e => {
  if (DG || e.button > 0 || !$('dp-s')) return; const rs = e.target.closest?.('[data-rs]'), bl = e.target.closest?.('[data-bl]'), tr = e.target.closest?.('[data-tray]');
  if (rs) dragStart(e, { kind: 'size', bl: rs.dataset.rs }); else if (bl) dragStart(e, { kind: 'move', bl: bl.dataset.bl, tap: () => editBlock(DY.on, bl.dataset.bl) }); else if (tr) dragStart(e, { kind: 'new', act: tr.dataset.tray, tap: () => tapTray(tr.dataset.tray) });
});
document.addEventListener('pointermove', e => {
  if (!DG || e.pointerId !== DG.id) return; DG.cx = e.clientX; DG.cy = e.clientY; const far = Math.hypot(DG.cx - DG.x, DG.cy - DG.y);
  if (DG.on) dragMove(); else if (far > 7) { if (DG.kind === 'move' && DG.touch) { clearTimeout(DG.t); DG = null } else dragOn() }                       // a quick swipe over a block scrolls the timeline
});
document.addEventListener('pointerup', e => { if (DG && e.pointerId === DG.id) dragEnd(true) }); document.addEventListener('pointercancel', e => { if (DG && e.pointerId === DG.id) dragEnd(false) });
document.addEventListener('touchmove', e => { if (DG?.on) e.preventDefault() }, { passive: false });
document.addEventListener('contextmenu', e => { if (e.target.closest?.('[data-bl],[data-tray]')) e.preventDefault() });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && DG?.on) { e.preventDefault(); return dragEnd(false) } const t = e.target.closest?.('[data-tray]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return tapTray(t.dataset.tray) }
  const b = e.target.closest?.('[data-bl]'); if (!b) return; const id = b.dataset.bl; if (e.key === 'Enter') return editBlock(DY.on, id); const S = slots(DY.on), s = S.find(x => x.id === id), by = { ArrowUp: -SNAP, ArrowDown: SNAP }[e.key]; if (!by || !s) return; e.preventDefault(); const o = S.filter(x => x.id !== id), a = s.a + by, z = s.b + by; if (a < 0 || z > 1440 || o.some(x => a < x.b && z > x.a)) return; savePlan(DY.on, [...o.map(toRow), toRow({ ...s, a, b: z })]).then(() => { window.refreshUI(); document.querySelector(`[data-bl="${CSS.escape(id)}"]`)?.focus() });
});

// ---------- taps ----------
const openPlanner = () => { DY.top = null; if (window.BOX) return; if (typeof VIEW !== 'undefined') show('dayplan'); else location.href = './#dayplan' };
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, k = DY.on || dyToday(), go = () => window.refreshUI();
  if (d.dk) { DY.k = d.dk; DY.edit = false; return go() }
  if (d.dm) { DY.edit = false; await setDay(k, { m: d.dm }); go(); if (d.dm === 'time' && !slots(k).length) sourceSheet(k); return }
  if (d.gq) { const [t, n] = d.gq.split(','); DY.edit = true; await setDay(k, { g: [...goalsOf(k), { t, n: +n }] }); return go() }
  if (d.gstep) { const [i, s] = d.gstep.split(',').map(Number), G = goalsOf(k).map(o => ({ ...o })), o = G[i], st = GT[o.t][1]; o.n = Math.max(st, Math.round((o.n + s * st) * 100) / 100); DY.edit = true; await setDay(k, { g: G }); return go() }
  if (d.gdel) { DY.edit = true; await setDay(k, { g: goalsOf(k).filter((_, i) => i !== +d.gdel) }); return go() }
  if (d.gtick) { await setDay(k, { g: goalsOf(k).map((o, i) => i === +d.gtick ? { ...o, ok: o.ok ? 0 : 1 } : o) }); return go() }
  if ('ged' in d) { DY.edit = true; return go() } if ('gok' in d) { DY.edit = false; return go() } if ('gnew' in d) { DY.edit = true; return goalSheet(k) }
  if ('gfit' in d) { const F = fitDay(k); await savePlan(k, F.l); DY.k = k; DY.edit = false; openPlanner(); go(); const t = F.out.length ? `Not enough time for ${F.out.join(', ')}. The rest is placed.` : 'Placed. Drag anything to change it.'; (window.dayTold || (() => {}))(t); return }
  if ('dparr' in d) { DY.k = k; return openPlanner() } if ('dpsrc' in d) return sourceSheet(k); if ('dpnew' in d) { const p = freeAt(k === dyToday() ? Math.ceil(dyNow() / 15) * 15 : slots(k).at(-1)?.b || 420, 60, slots(k)); return editBlock(k, '', p ? { act: 'personal', from: hhmm(p.a), to: hhmm(p.b % 1440) } : {}) }
  if ('dpundo' in d) { const i = DY.hist.findLastIndex(h => h.k === planKey(k)); if (i < 0) return; const h = DY.hist[i]; DY.hist.splice(i); await setKv(h.k, h.l); return go() }
  if (d.ttuse) { const [t, v] = [d.ttuse[0], d.ttuse.slice(2)], l = t === 's' ? savedTT().find(s => s.id === v)?.l : t === 'd' ? kv('box-plan-' + v, []) : t === 'u' ? usualRows() : []; $('sheet')?.close(); if (dayMode(k) !== 'time') await setDay(k, { m: 'time' }); await savePlan(k, (l || []).map(r => ({ ...r, id: newId('b') }))); DY.k = k; openPlanner(); return go() }
  if (d.ttdel) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete?'; return } await setKv('tt-saved', savedTT().filter(s => s.id !== d.ttdel)); return sourceSheet(k) }
  if ('ttsave' in d) return sheet(`<form><h2>Save this timetable</h2>${inField('n', 'Name', 'text', '', 'required maxlength="40" placeholder="For example: Class day, or Sunday"')}<p class="err" role="alert"></p><div class="row"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => { const n = f.n.value.trim(), l = (ownPlan(k) || []).map(({ from, to, name, act }) => ({ from, to, name, act })); if (!n) return 'Give it a name.'; const old = savedTT().find(s => s.n.toLowerCase() === n.toLowerCase()); setKv('tt-saved', [{ id: old?.id || newId('s'), n, l }, ...savedTT().filter(s => s !== old)].slice(0, 30)).then(() => (window.dayTold || (() => {}))(`Saved as “${n}”.`)) });
});
// What the other devices may have changed
const planKeys = () => { const a = dyToday(), b = iso(plus(new Date(), 1)); return ['tt-saved', ...[a, b].flatMap(k => ['day-' + k, 'box-plan-' + k, 'goal-plan-' + k])] };
// Quiz questions of today, for the pages that do not load the question bank
async function quizToday() { try { const d = from(dyToday()).toISOString(), { data } = await sb.from('attempts').select('id,finished_at,total,skipped').gte('finished_at', d); if (data) state.attempts = data } catch { /* offline: keep what is there */ } }
