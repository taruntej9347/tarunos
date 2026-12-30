// Tarun Box: the always-on panel. It reads and writes the same data as My Day, Money and the dashboard.
// What it adds: a second-by-second timer, today's plan (with changes for one day only), focus rounds and a resting screen.
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// study.js can also use the question bank and syllabus. The panel does not load those big files, so these are empty here.
let Q = [], byId = {}, attempts = [], changes = 0;
const covText = () => '', nextTopic = () => null, group = () => [];
{ const send0 = queue; queue = (...a) => { changes++; return send0(...a) } }          // counts edits made here, so a slow download never overwrites a newer tap

{
const T = () => iso(new Date()), nowM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60 };
const OPT0 = { len: 50, brk: 10, dim: 3, sound: true }, opt = () => ({ ...OPT0, ...local.get('box', {}) });          // this device
const setB = () => ({ goal: 0, count: ['study', 'work'], ...kv('box', {}) });                                       // every device
let tab = 'now', planDay = 0, offline = false, told, lastTouch = Date.now(), lastFull = 0, focus = local.get('box-focus', null);
const toast = (h, ms = 4000) => { const t = $('toast'); t.innerHTML = h; t.hidden = false; clearTimeout(told); told = setTimeout(() => { t.hidden = true }, ms) };

// ---------- what counts as work ----------
const counts = k => { const a = actOf(k), c = setB().count; return c.includes(a.g) || (a.k === 'work' && c.includes('work')) };
const workOn = k => dayItems(k).filter(x => !x.sleep && counts(x.kind)).reduce((a, x) => a + x.m, 0);

// ---------- the plan: your timetable, or a copy of it once you change that one day ----------
const FROM = { class: 'class', quiz: 'quiz', revise: 'revise', news: 'news', gym: 'walk', pray: 'prayer' };
const FITS = { class: ['class', 'self'], self: ['self', 'class', 'revise'], revise: ['revise', 'self'], quiz: ['quiz', 'answer'], answer: ['answer', 'quiz'], walk: ['walk', 'gym'], gym: ['gym', 'walk'], nap: ['nap', 'eat', 'personal'] };
const guess = r => FROM[r.kind] || (/lunch|dinner|breakfast|tiffin|eat|food|snack/i.test(r.name) ? 'eat' : /cook/i.test(r.name) ? 'cook' : /bath|ready|fresh/i.test(r.name) ? 'bath' : /office|work/i.test(r.name) ? 'work' : /parent|call/i.test(r.name) ? 'parents' : /sleep/i.test(r.name) ? 'sleep' : r.kind === 'break' ? 'nap' : 'personal');
const ownPlan = k => kv('box-plan-' + k, null);
const rows = k => ownPlan(k) || routine().map((r, i) => ({ id: 'r' + i, from: r.from, to: r.to, name: r.name || actOf(guess(r)).n, act: guess(r) }));
const slots = k => rows(k).map(r => { const a = tm(r.from), b = tm(r.to); return { ...r, a, b: b > a ? b : 1440 } }).sort((p, q) => p.a - q.a);
const savePlan = (k, l) => setKv('box-plan-' + k, l.map(({ id, from, to, name, act }) => ({ id, from, to, name, act })));
const fits = (s, kind) => (FITS[s.act] || [s.act]).includes(kind);
function check(k) {
  const n = k === T() ? nowM() : k < T() ? 9999 : -1, S = slots(k).map(s => ({ ...s, own: [], done: 0 }));
  // Each thing you did belongs to one slot: the one it overlaps most, or the nearest within 2 hours. A long one can also cover its neighbours.
  for (const x of dayItems(k)) {
    const f = S.filter(s => fits(s, x.kind)).map(s => [s, Math.min(x.b, s.b) - Math.max(x.a, s.a)]).filter(q => q[1] > -120).sort((p, q) => q[1] - p[1]); if (!f.length) continue;
    for (const [s, o] of f) if (o > 0) s.done += o; f[0][0].own.push(x); if (f[0][1] <= 0) f[0][0].done += x.b - x.a;
  }
  return S.map(s => {
    const x = s.own.sort((p, q) => p.a - q.a)[0], late = x ? Math.round(x.a - s.a) : 0, part = Math.min(1, s.done / (s.b - s.a));
    const st = x ? (late > 10 ? ['late', `Started ${span(late)} late`] : late < -10 ? ['ok', `Started ${span(-late)} early`] : ['ok', 'Started on time']) : part >= .7 ? ['ok', 'Covered'] : part > .1 ? ['late', 'Partly done'] : n < s.a ? ['', ''] : n < s.b ? ['late', 'Not started'] : s.act === 'sleep' ? ['', ''] : ['miss', 'Not logged'];
    return { ...s, part, st, on: n >= s.a && n < s.b, past: n >= s.b };
  });
}
const goalMin = () => setB().goal * 60 || slots(T()).filter(s => counts(s.act)).reduce((a, s) => a + s.b - s.a, 0) || 360;
const plannedBy = m => slots(T()).filter(s => counts(s.act)).reduce((a, s) => a + Math.max(0, Math.min(m, s.b) - s.a), 0);

// ---------- one sentence: what to do now ----------
function advice() {
  const S = slots(T()), m = nowM(), sl = S.find(s => m >= s.a && m < s.b), nx = S.find(s => s.a > m), r = running(), a = r && actOf(r.kind), ran = r ? (Date.now() - r.s) / 6e4 : 0, go = (s, w) => s.act === 'sleep' ? '' : `<button class="m" data-bstart="${esc(s.act)}">${w} ${esc(actOf(s.act).n.toLowerCase())}</button>`;
  if (r && ran > (counts(r.kind) || a.k === 'travel' ? 360 : 180)) return { say: 'This has been running a long time. If you forgot to stop it, use Edit to set the real end time.' };
  if (r && sl && fits(sl, r.kind)) return { say: `On plan. ${sl.name} runs until ${clock12(sl.b)}.`, bar: (m - sl.a) / (sl.b - sl.a) };
  if (r && a.g === 'phone' && ran >= 20) return { say: sl ? `${span(ran)} so far, and the plan has ${sl.name} now.` : `${span(ran)} so far.${nx ? ` ${nx.name} is at ${clock12(nx.a)}.` : ''}`, btn: sl && go(sl, 'Switch to') };
  if (r && sl) return { say: `The plan has ${sl.name} until ${clock12(sl.b)}.`, btn: go(sl, 'Switch to') };
  if (r) return { say: nx ? `Free time in the plan until ${nx.name} at ${clock12(nx.a)}.` : S.length ? 'Your plan for today is finished.' : 'No plan for today yet.' };
  if (sl) return { say: sl.act === 'sleep' ? `The plan has ${sl.name} now.` : `${sl.name} was planned for ${clock12(sl.a)}. It runs until ${clock12(sl.b)}.`, btn: go(sl, 'Start') };
  if (nx) return { say: `${nx.name} starts in ${span(Math.max(1, nx.a - m))}.`, btn: go(nx, 'Start') };
  return S.length ? { say: 'Your plan for today is finished.' } : { say: 'Set up today’s plan, and the panel will tell you what comes next.', btn: '<button class="m" data-tab="plan">Plan my day</button>' };
}

// ---------- a break in the middle of something: did you forget to come back? ----------
let snooze = { id: '', at: 0 }; const ASK = 20;                                             // minutes
const overdue = () => { const r = running(); return !!pauseOf(r) && Date.now() > (snooze.id === r.id ? snooze.at : r.s + ASK * 6e4) };
let askedFor = '';
function breakTick() { const r = running(); if (!overdue()) return false; const k = r.id + snooze.at; if (askedFor === k) return false; askedFor = k; chime(); return true }
function wasBack() {
  const r = running(), p = pauseOf(r); if (!p) return; const d = new Date(Math.min(Date.now(), r.s + 10 * 6e4));
  sheet(`<form class="form"><h2 class="full">When did you go back?</h2><p class="full soft">The ${esc(actOf(r.kind).n.toLowerCase())} started at ${at12(r.s)}.</p>${inField('t', `Back to ${esc(actOf(p).n.toLowerCase())} at`, 'time', hhmm(d.getHours() * 60 + d.getMinutes()), 'required')}<p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => {
    const [h, m] = f.t.value.split(':'), t = new Date(r.s); t.setHours(+h, +m, 0, 0); if (+t < r.s - 6e4) t.setDate(t.getDate() + 1); if (+t > Date.now() + 6e4) return 'That time is before the break started, or still to come.'; backAct(Math.min(+t, Date.now())).then(draw);
  });
}

// ---------- focus rounds: work, then a short break ----------
const saveFocus = f => { focus = f; local.set('box-focus', f) };
const rounds = () => { const r = local.get('box-rounds', {}); return r.d === T() ? r.n : 0 };
let ac; const sound = () => { try { ac ??= new AudioContext(); ac.resume() } catch {} };
function chime() {
  navigator.vibrate?.([250, 120, 250]); wakeUp(); if (!opt().sound || !ac) return;
  [660, 880, 1100].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .28; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .6); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .65) });
}
async function startFocus() {
  const r = running(), m = nowM(), sl = slots(T()).find(s => m >= s.a && m < s.b), act = r && counts(r.kind) ? r.kind : sl && counts(sl.act) ? sl.act : 'self'; sound();
  await startAct(act); saveFocus({ ph: 'work', act, end: Date.now() + opt().len * 6e4, len: opt().len });
}
function focusTick() {
  if (!focus) return false; const r = running(), t = Date.now();
  if (focus.ph === 'work' && pauseOf(r) === focus.act) { if (!focus.hold) saveFocus({ ...focus, hold: Math.max(1000, focus.end - t) }); return false }      // a call pauses the round too
  if (focus.hold && r?.kind === focus.act) { saveFocus({ ...focus, end: t + focus.hold, hold: 0 }); return true }
  if ((focus.ph === 'work' || focus.ph === 'ask') && r?.kind !== focus.act) { saveFocus(null); return true }                 // you stopped or switched, so the round is over
  if ((focus.ph === 'break' || focus.ph === 'back') && r) { saveFocus(null); return true }
  if (t < focus.end || focus.ph === 'ask' || focus.ph === 'back') return false;
  if (t - focus.end > 36e5) { saveFocus(null); return true }                                                                 // the phone was off
  if (focus.ph === 'work') { local.set('box-rounds', { d: T(), n: rounds() + 1 }); saveFocus({ ...focus, ph: 'ask' }) } else saveFocus({ ...focus, ph: 'back' });
  chime(); return true;
}

// ---------- drawing ----------
const dig = s => [...s].map(c => /\d/.test(c) ? `<i>${c}</i>` : `<u>${c}</u>`).join(''), p2 = n => String(n).padStart(2, '0');
const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + p2(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p2(s % 60) };
const left = () => focus && !focus.hold && !isPause(running()) && (focus.ph === 'work' || focus.ph === 'break');
const bigText = () => { const r = running(); return left() ? hms(focus.end - Date.now() + 999) : r ? hms(Date.now() - r.s + (isPause(r) ? 0 : runBase(r))) : '0:00' };
const clockHtml = () => { const d = new Date(), h = d.getHours(); return `${h % 12 || 12}:${p2(d.getMinutes())}` + `<small>${h < 12 ? 'am' : 'pm'}</small>` };
function hero() {
  const r = running(), A = advice(), a = r && actOf(r.kind), par = pauseOf(r), back = par && actOf(par), q = r && sittingOf(r.id), since = r && at12(q ? q.s : r.s), f = par ? '' : focus?.ph, more = '<button data-tab="log">' + (r ? 'Switch' : 'Pick activity') + '</button>';
  let name, sub, say = A.say, btn, bar = A.bar;
  if (par) { const late = overdue(); name = `${back.n} paused`; sub = `${a.n}, since ${at12(r.s)}`; bar = undefined; say = late ? `Still on the ${a.k === 'call' ? 'call' : 'break'}? ${span((Date.now() - r.s) / 6e4)} so far.` : `${span(runBase(r) / 6e4)} of ${back.n.toLowerCase()} done before this.`; btn = `<button class="m" data-aret>Back to ${esc(back.n.toLowerCase())}</button>${late ? '<button data-snooze>Still on it</button><button data-wasback>I went back earlier</button>' : '<button data-bstop>End both</button>'}` }
  else if (f === 'work') { name = a.n; sub = `Focus round ${rounds() + 1}, time left`; bar = 1 - (focus.end - Date.now()) / (focus.len * 6e4); say = `Started at ${since}. A ${opt().brk} minute break comes next.`; btn = '<button class="m" data-f="end">End round</button><button data-bstop>Stop</button>' }
  else if (f === 'ask') { name = a.n; sub = 'Round finished'; say = `${focus.len} minutes done, ${pl(rounds(), 'round')} today. Take a break?`; btn = `<button class="m" data-f="break">${opt().brk} minute break</button><button data-f="go">Another round</button><button data-f="end">Keep going</button>` }
  else if (f === 'break') { name = 'Break'; sub = 'Time left'; say = `Stand up, drink water. ${actOf(focus.act).n} is next.`; btn = `<button class="m" data-f="back">Back to ${esc(actOf(focus.act).n.toLowerCase())}</button><button data-f="end">Finish</button>` }
  else if (f === 'back') { name = 'Break is over'; sub = 'Ready for the next round?'; say = `${pl(rounds(), 'round')} done today.`; btn = `<button class="m" data-f="back">Back to ${esc(actOf(focus.act).n.toLowerCase())}</button><button data-f="end">Finish</button>` }
  else if (r) { name = a.n + (r.also ? ' and ' + alsoText(r.also) : ''); sub = q?.breaks.length ? `Since ${since}, breaks taken out` : `Since ${since}`; btn = `${A.btn || ''}<button ${A.btn ? '' : 'class="m"'} data-bstop>Stop</button><button data-f="start">Focus ${opt().len}m</button>${more}<button data-aedit="${esc(r.id)}">Edit</button>` }
  else { name = 'Nothing is running'; sub = 'Your time is not being counted'; btn = `${A.btn || ''}<button data-f="start">Focus ${opt().len}m</button>${more}` }
  const idle = !r && !f;
  return `<section class="x-hero ${idle ? 'idle' : 'g-' + (r ? a.g : 'health')}"><div class="h-top">${ico(r ? a.k : 'nap', 32)}<div><b>${esc(name)}</b><span>${esc(sub)}</span></div></div><div class="x-big" role="timer" id="big">${dig(bigText())}</div><div><p class="h-say">${esc(say)}</p>${bar >= 0 ? `<div class="h-bar" style="margin-top:8px"><i id="hbar" style="width:${Math.min(100, bar * 100)}%"></i></div>` : ''}</div><div class="h-btns">${btn}</div></section>`;
}
function strip() {
  const S = slots(T()).filter(s => s.act !== 'sleep'), D = dayItems(T()).filter(x => !x.sleep), lo = Math.floor(Math.min(360, nowM(), ...S.map(s => s.a), ...D.map(x => x.a)) / 60) * 60, hi = Math.min(1440, Math.max(1290, nowM() + 20, ...S.map(s => s.b), ...D.map(x => x.b)) + 15), W = hi - lo, at = m => (m - lo) / W * 100, box = (c, a, b, k, n = '') => `<div class="${c} g-${actOf(k).g}" style="left:${at(a)}%;width:calc(${(b - a) / W * 100}% - 1px);${(b - a) / W < .045 ? 'padding:0' : ''}">${(b - a) / W >= .1 ? esc(n) : ''}</div>`;
  let h = ''; for (let m = Math.ceil(lo / 180) * 180; m < hi - 40; m += 180) h += `<em style="left:${at(m)}%">${clock12(m).replace(':00', '')}</em>`;
  return `<section class="x-strip" role="img" aria-label="Today: planned on top, done below">${S.map(s => box('s-p', s.a, s.b, s.act, s.name)).join('')}${D.map(x => box('s-d', x.a, Math.max(x.b, x.a + 2), x.kind)).join('')}${h}<i style="left:${at(nowM())}%"></i></section>`;
}
const today_ = () => { let l = []; try { l = planItems() } catch { l = kv('tasks', []).filter(x => x.d === T()).map(x => ({ k: x.k, t: x.t, s: 'Added by you', own: 1 })) } const t = ticks(); return l.map(x => ({ ...x, done: !!t[x.k] })) };
const tkRow = x => `<div class="tk ${x.done ? 'done' : ''}"><label><input type="checkbox" data-tk="${esc(x.k)}" ${x.done ? 'checked' : ''}><span>${esc(x.t)}${x.s && !x.own ? `<small>${esc(x.s)}</small>` : ''}</span></label>${x.own ? `<button data-tx="${esc(x.k)}" aria-label="Remove ${esc(x.t)}">×</button>` : ''}</div>`;
function workBox() {
  const w = workOn(T()), g = goalMin(), p = plannedBy(nowM()), d = Math.round(w - p), any = slots(T()).some(s => counts(s.act));
  return `<section class="x-work"><p><span><b>${span(w)}</b> worked today</span><span>of ${span(g)}</span></p><div class="w-bar"><i style="width:${Math.min(100, w / g * 100)}%"></i>${any && p > 0 && p < g ? `<em style="left:${p / g * 100}%"></em>` : ''}</div><p>${w >= g ? '<span class="ahead">Goal reached</span>' : `<span>${span(g - w)} to go</span>`}${any && w < g ? d < -5 ? `<span class="behind">${span(-d)} behind plan</span>` : d > 5 ? `<span class="ahead">${span(d)} ahead of plan</span>` : '<span class="ahead">Level with plan</span>' : ''}</p></section>`;
}
const V = {
  now() {
    const m = nowM(), nx = slots(T()).find(s => s.a > m), l = today_().filter(x => !x.done), S = study(), d = new Date();
    return `<div class="x-now"><header class="clk"><b id="clk">${clockHtml()}</b><span>${d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}<br>${pl(S.dP, 'day')} to Prelims</span></header>${hero()}${workBox()}
      <section class="x-next">${nx ? `<div><b>Next: ${esc(nx.name)}</b></div><span>${clock12(nx.a)}, in ${span(Math.max(1, nx.a - m))}</span>` : `<div><b>Nothing more planned</b></div><span>${pl(l.length, 'task')} left</span>`}</section>${strip()}<section class="x-also"><h2>${pauseOf(running()) ? 'On a break' : 'Also doing'}</h2>${sideBox()}</section>
      <section class="x-quick">${often(innerHeight >= 600 && innerWidth > innerHeight ? 8 : 4).map(tile).join('')}</section>
      <section class="todo1">${l.slice(0, 4).map(tkRow).join('') || '<p class="x-none">Every task for today is done.</p>'}</section></div>`;
  },
  plan() {
    const k = iso(plus(new Date(), planDay)), C = check(k), mine = ownPlan(k), tasks = planDay ? kv('tasks', []).filter(x => x.d === k).map(x => ({ ...x, own: 1 })) : today_(), done = tasks.filter(x => x.done).length;
    return `<div class="hd1"><h1>Plan</h1><div class="seg2" role="group" aria-label="Day"><button data-pd="0" aria-pressed="${!planDay}">Today</button><button data-pd="1" aria-pressed="${!!planDay}">Tomorrow</button></div></div><div class="x-two"><section><div class="hd1"><h2 style="margin:0 auto 0 0">Timetable</h2>${mine ? '<button class="sb" data-preset>Use my usual timetable</button>' : ''}<button class="sb go" data-pe="">Add a block</button></div><div>${C.map(s => `<div class="sl g-${actOf(s.act).g} ${s.on ? 'on' : ''} ${s.past ? 'past' : ''}"><time>${clock12(s.a)}<br>${clock12(s.b % 1440)}</time><button class="w" data-pe="${esc(s.id)}"><b>${esc(s.name)}</b><small>${span(s.b - s.a)}${s.st[1] ? `, <span class="${s.st[0]}">${s.st[1].toLowerCase()}</span>` : ''}</small></button>${!planDay && !s.past && s.act !== 'sleep' && running()?.kind !== s.act ? `<button class="sb ${s.on ? 'go' : ''}" data-bstart="${esc(s.act)}">Start</button>` : '<span></span>'}</div>`).join('') || '<p class="x-none">No blocks yet. Add your first one, or set a timetable for every day in Tarun OS, Settings.</p>'}</div></section>
      <section><h2>Tasks${tasks.length ? `, ${done} of ${tasks.length} done` : ''}</h2><form class="x-add" id="bt"><input id="bt-t" placeholder="${planDay ? 'Add a task for tomorrow' : 'Add a task for today'}" aria-label="New task" maxlength="120" autocomplete="off" required><button class="sb go">Add</button></form>${planDay ? tasks.map(x => `<div class="tk"><span style="flex:1">${esc(x.t)}</span><button data-tx="${esc(x.k)}" aria-label="Remove ${esc(x.t)}">×</button></div>`).join('') : [...tasks].sort((a, b) => a.done - b.done).map(tkRow).join('')}</section></div>`;
  },
  log() {
    const K = actKinds(), r = running();
    return `<div class="hd1"><h1>${r ? esc(actOf(r.kind).n) + ' is running' : 'What are you doing?'}</h1>${r ? '<button class="sb go" data-bstop>Stop</button>' : ''}</div>${state.activities.length > 14 ? `<h3>Most used</h3><div class="a-tiles">${often(8).map(tile).join('')}</div>` : ''}${GROUPS_A.map(([g, n]) => { const a = K.filter(a => a.g === g); return a.length ? `<h3>${n}</h3><div class="a-tiles">${a.map(tile).join('')}</div>` : '' }).join('')}<div class="row"><button class="sb" data-aadd>Add a past activity</button><button class="sb" data-akinds>Edit this list</button></div>`;
  },
  today() {
    const k = T(), t = dayTotals(k), H = state.health.find(h => h.day === k), P = sleepPlan(), kinds = Object.entries(t.kinds).filter(x => x[0] !== 'sleep').sort((a, b) => b[1] - a[1]), top = kinds[0]?.[1] || 1, wk = Array.from({ length: 7 }, (_, i) => { const d = plus(new Date(), i - 6); return [d, workOn(iso(d))] }), mx = Math.max(60, ...wk.map(x => x[1]));
    const spent = txns().filter(x => x.day === k && x.type === 'expense').reduce((a, x) => a + x.amount, 0), long = Math.max(0, ...sittings(from(k).getTime()).filter(q => counts(q.kind)).map(q => q.mins)), brk = breakSum(), miss = missedParts(1).filter(p => p.s >= from(k).getTime());
    return `<div class="hd1"><h1>Today</h1><button class="sb" data-madd="expense">Add expense</button><button class="sb" data-set>Panel settings</button><button class="sb" data-full>Full screen</button></div><div class="x-two"><section><div class="x-nums"><div><b>${span(workOn(k))}</b>Worked</div><div><b>${span(long)}</b>Longest stretch</div><div><b>${rounds()}</b>Focus rounds</div><div><b>${P?.fresh ? hm(P.last.len) : '–'}</b>Sleep</div><div><b>${H?.steps != null ? H.steps.toLocaleString('en-IN') : '–'}</b>Steps</div><div><b>${inr(spent)}</b>Spent</div><div><b>${span(t.g.phone || 0)}</b>On the phone</div><div><b>${span(t.gap)}</b>Not logged</div><div><b>${pl(streak(), 'day')}</b>Class streak</div></div>
      <h2>Where the time went</h2>${kinds.map(([a, m]) => `<div class="kb g-${actOf(a).g}"><span>${esc(actOf(a).n)}</span><i style="width:${Math.max(2, m / top * 100)}%"></i><b>${span(m)}</b></div>`).join('') || '<p class="x-none">Nothing logged yet today.</p>'}${miss.length ? `<h2 style="margin-top:24px">Class parts you missed today</h2>${miss.map(p => `<p class="x-miss"><b>${at12(p.s)} to ${at12(p.e)}</b> ${esc(actOf(p.kind).n.toLowerCase())}</p>`).join('')}` : ''}${brk.length ? `<h2 style="margin-top:24px">Breaks during study, last 7 days</h2><p class="x-miss">${brk.map(([b, m]) => `${esc(actOf(b).n)} <b>${span(m)}</b>`).join(', ')}</p>` : ''}</section>
      <section><h2>Work in the last 7 days</h2><div class="wk">${wk.map(([d, m], i) => `<div class="${i === 6 ? 't' : ''}">${m >= 1 ? (m / 60).toFixed(1) + 'h' : ''}<i style="height:${m / mx * 86}px"></i>${d.toLocaleDateString('en-IN', { weekday: 'short' })}</div>`).join('')}</div><h2 style="margin-top:24px">Entries</h2><div class="a-list">${[...t.l].reverse().map(x => itemRow(x)).join('')}</div></section></div>`;
  }
};
const TABS = [['now', 'Now', '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'], ['plan', 'Plan', '<path d="M5 6h14M5 12h14M5 18h9"/>'], ['log', 'Activities', '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'], ['today', 'Today', '<path d="M5 20v-7M12 20V5M19 20v-10"/>']];
let drawnTab = '';
function draw() {
  if (!uid) return; const v = $('view'), y = drawnTab === tab ? v.scrollTop : 0, typed = $('bt-t')?.value, inIt = document.activeElement?.id === 'bt-t';
  $('nav').innerHTML = TABS.map(([k, n, p]) => `<button data-tab="${k}" aria-pressed="${k === tab}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>${n}</button>`).join('');
  v.innerHTML = (needsSetup ? '<p class="net">Open My Day in Tarun OS once and run its database step, so that activities can be saved online.</p>' : offline || (unsent && sendError) ? '<p class="net">No internet. Everything is saved on this phone and will be sent later.</p>' : '') + V[tab]();
  drawnTab = tab; v.scrollTop = y; if (typed && $('bt-t')) $('bt-t').value = typed; if (inIt) $('bt-t')?.focus();
}
const calm = () => !$('sheet')?.open && !document.activeElement?.matches?.('input:not([type=checkbox]),select,textarea');
window.refreshUI = window.afterSetup = draw; window.onSync = () => { if (calm()) draw() };
window.classEnded = () => toast('Class saved in your day. Add its topics in Tarun OS, Study log.', 6000);
window.ateNow = () => toast('Eating noted. Add what you ate in Tarun OS, Health, Fuel.', 5000);
window.moneySaved = v => { draw(); if (v) toast(`${inr(v.amount)} saved`) };

// ---------- windows ----------
function editSlot(id) {
  const k = iso(plus(new Date(), planDay)), S = slots(k), s = S.find(x => x.id === id), n = Math.ceil(nowM() / 15) * 15, a0 = s ? s.from : hhmm(planDay ? S.at(-1)?.b % 1440 || 360 : Math.min(n, 1380)), b0 = s ? s.to : hhmm((tm(a0) + 60) % 1440);
  const d = sheet(`<form class="form"><h2 class="full">${s ? 'Change this block' : 'Add a block'}</h2><label class="pick full"><span>Activity</span><select name="act">${actOptions(s?.act || 'class')}<option value="sleep" ${s?.act === 'sleep' ? 'selected' : ''}>Sleep</option></select></label>${inField('from', 'Starts', 'time', a0, 'required')}${inField('to', 'Ends', 'time', b0, 'required')}<label class="pick full"><span>Name (optional)</span><input name="name" value="${esc(s?.name || '')}" maxlength="40" placeholder="For example: Polity class"></label><p class="full small soft">This changes ${planDay ? 'tomorrow' : 'today'} only. Your usual timetable stays the same.</p><p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button>${s ? '<button type="button" class="btn" id="sl-del">Remove</button>' : ''}</div></form>`, f => {
    const a = tm(f.from.value), b = tm(f.to.value) || 1440; if (b <= a) return 'The end must be after the start. For a block past midnight, end it at 12:00 am.';
    const hit = S.find(x => x.id !== id && a < x.b && b > x.a); if (hit) return `This overlaps ${hit.name}, ${clock12(hit.a)} to ${clock12(hit.b % 1440)}.`;
    const typed = f.name.value.trim(), same = s && typed === s.name && f.act.value !== s.act;                             // a new activity gets its own name, unless you typed one
    savePlan(k, [...S.filter(x => x.id !== id), { id: s?.id || newId('b'), from: f.from.value, to: f.to.value, act: f.act.value, name: !typed || same ? actOf(f.act.value).n : typed }]).then(draw);
  });
  const x = $('sl-del'); if (x) x.onclick = () => { savePlan(k, S.filter(q => q.id !== id)).then(draw); d.close() };
}
function settings() {
  const B = setB(), O = opt(), sel = (n, l, v, o) => `<label class="pick"><span>${l}</span><select name="${n}">${o.map(([k, t]) => `<option value="${k}" ${+k === +v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  sheet(`<form class="form"><h2 class="full">Panel settings</h2>${sel('goal', 'Work goal for a day', B.goal, [[0, 'From my timetable'], ...Array.from({ length: 14 }, (_, i) => [i + 2, i + 2 + ' hours'])])}${sel('dim', 'Rest the screen after', O.dim, [[1, '1 minute'], [3, '3 minutes'], [10, '10 minutes'], [0, 'Never']])}${sel('len', 'Focus round', O.len, [25, 30, 45, 50, 60, 90, 120].map(n => [n, n + ' minutes']))}${sel('brk', 'Break', O.brk, [5, 10, 15, 20, 30].map(n => [n, n + ' minutes']))}<div class="full"><p class="small soft">Counts as work</p><div class="a-kinds">${[...GROUPS_A.filter(g => g[0] !== 'other'), ['work', 'Work']].map(([g, n]) => `<label class="check"><input type="checkbox" name="count" value="${g}" ${B.count.includes(g) ? 'checked' : ''}>${n}</label>`).join('')}</div></div><div class="full"><p class="small soft">"Also doing" buttons: tick the ones that pause your class</p><div class="a-kinds">${SIDE.map(([g, n]) => `<label class="check"><input type="checkbox" name="pz" value="${g}" ${sideKeeps().includes(g) ? '' : 'checked'}>${n}</label>`).join('')}</div></div><label class="check full"><input type="checkbox" name="sound" ${O.sound ? 'checked' : ''}>Sound when a round ends</label><p class="full small"><a class="a-link" style="color:var(--link);min-height:44px" href="./">Open Tarun OS</a></p><p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => {
    const c = [...f.querySelectorAll('[name=count]:checked')].map(i => i.value); if (!c.length) return 'Tick at least one thing that counts as work.';
    local.set('box', { dim: +f.dim.value, len: +f.len.value, brk: +f.brk.value, sound: f.sound.checked }); const pz = [...f.querySelectorAll('[name=pz]:checked')].map(i => i.value); setKv('box', { goal: +f.goal.value, count: c, side: SIDE.map(s => s[0]).filter(s => !pz.includes(s)) }).then(draw);
  });
}

// ---------- taps ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) { tab = d.tab; draw() }
  if (d.pd) { planDay = +d.pd; draw() }
  if ('pe' in d) editSlot(d.pe);
  if ('preset' in d) { await savePlan0(); draw() }
  if (d.tx) { await setKv('tasks', kv('tasks', []).filter(x => x.k !== d.tx)); draw() }
  if (d.bstart) { const was = running(); navigator.vibrate?.(20); await startAct(d.bstart); tab = 'now'; draw(); if ((was?.kind === 'class' || pauseOf(was) === 'class') && d.bstart !== 'class') classEnded() }
  if (d.astart) tab = 'now';                                                          // act.js has already heard this tap and starts it
  if ('bstop' in d) { const was = running(); navigator.vibrate?.(20); await stopAct(); focusTick(); draw(); if (was?.kind === 'class' || pauseOf(was) === 'class') classEnded() }
  if ('snooze' in d) { snooze = { id: running()?.id, at: Date.now() + ASK * 6e4 }; draw() }
  if ('wasback' in d) wasBack();
  if (d.f) {
    sound();
    if (d.f === 'start' || d.f === 'go') await startFocus();
    if (d.f === 'end') saveFocus(null);
    if (d.f === 'break') { const act = focus.act; saveFocus(null); await stopAct(); saveFocus({ ph: 'break', act, end: Date.now() + opt().brk * 6e4 }) }
    if (d.f === 'back') { const act = focus.act; saveFocus(null); await startAct(act); await startFocus() }
    draw();
  }
  if ('set' in d) settings();
  if ('full' in d) { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => toast('Full screen is not available here. Add the page to your home screen instead.')) }
});
const savePlan0 = () => setKv('box-plan-' + iso(plus(new Date(), planDay)), null);
document.addEventListener('change', async e => { const k = e.target.dataset.tk; if (!k) return; await setKv('ticks-' + T(), { ...ticks(), [k]: e.target.checked }); setTimeout(draw, 350) });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'bt') return; e.preventDefault(); const t = $('bt-t').value.trim(); if (!t) return; $('bt-t').value = '';
  await setKv('tasks', [...kv('tasks', []).filter(x => x.d >= iso(plus(new Date(), -7))), { k: newId('t'), t, d: iso(plus(new Date(), planDay)) }]); draw();
});
{ let x0 = 0, y0 = 0; const v = $('view');                                               // swipe between screens
  v.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { passive: true });
  v.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return; const i = TABS.findIndex(t => t[0] === tab) + (dx < 0 ? 1 : -1); if (TABS[i]) { tab = TABS[i][0]; draw() } }, { passive: true }) }

// ---------- staying on, and resting ----------
let lock = null;
async function keepOn() { if (lock || document.hidden || !uid) return; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null }) } catch { lock = null } }
function wakeUp() { lastTouch = Date.now(); if ($('wake').hidden) return; $('wake').hidden = true; document.body.classList.remove('amb', 'x-night'); $('app').style.transform = ''; if (calm()) draw() }
function rest() { if (tab !== 'now') tab = 'now'; $('wake').hidden = false; document.body.classList.add('amb'); draw() }
$('wake').onclick = e => { e.stopPropagation(); wakeUp() };                                 // the first tap only wakes the screen
for (const x of ['pointerdown', 'keydown', 'wheel']) addEventListener(x, () => { if ($('wake').hidden) lastTouch = Date.now(); keepOn() }, { passive: true });

let min0 = -1;
setInterval(() => {
  if (!uid || document.hidden) return; const d = new Date(), amb = !$('wake').hidden, flip = focusTick() | breakTick();
  if (flip && calm()) draw();
  if ($('big')) { const h = dig(bigText()); if ($('big').innerHTML !== h) $('big').innerHTML = h }
  if (d.getMinutes() !== min0) {
    min0 = d.getMinutes(); if (calm()) draw(); keepOn();
    if (amb) { document.body.classList.toggle('x-night', d.getHours() >= 23 || d.getHours() < 5); $('app').style.transform = `translate(${(min0 % 5 - 2) * 3}px,${(Math.floor(min0 / 5) % 5 - 2) * 3}px)` }   // moves a little, so nothing burns into the screen
  }
  const w = opt().dim; if (!amb && w && Date.now() - lastTouch > w * 6e4 && calm()) rest();
}, 1000);

// ---------- staying in step with your other devices ----------
const NEED = ['settings', 'health', 'classes'];
let busy = false;
async function full() {
  if (busy) return; busy = true; const c = changes;
  try { await flush(); const got = await Promise.all(NEED.map(t => fetchAll(t))); if (c === changes) { NEED.forEach((t, i) => { state[t] = got[i] }); await applyOutbox(); NEED.forEach(t => devSet(cached(t), state[t])) } const a = state.activities, m = state.money; await loadNewer(); if (c !== changes) { state.activities = a; state.money = m } else lastFull = Date.now(); offline = false } catch { offline = true }
  busy = false; if (calm()) draw();
}
// Every 30 seconds only the last two days and today's plan are fetched, so it costs very little data.
async function light() {
  if (busy || document.hidden || !uid) return; if (Date.now() - lastFull > 30 * 6e4) return full(); busy = true; const c = changes, d0 = plus(new Date(), -2), was = JSON.stringify([state.activities.slice(-40), state.settings.length, kv('tasks'), ticks(), ownPlan(T()), state.health.at(-1)]);
  try {
    await flush(); const day = iso(plus(new Date(), 1)), [a, h, s] = await Promise.all([fetchAll('activities', q => q.gte('start_at', d0.toISOString())), fetchAll('health', q => q.gte('day', iso(d0))), sb.from('settings').select('key,value').in('key', ['tasks', 'routine', 'box', 'goals', 'act-kinds', 'overlap-ok', 'food-' + T(), 'ticks-' + T(), 'box-plan-' + T(), 'box-plan-' + day])]); if (s.error) throw s.error;
    if (c === changes) {
      state.activities = [...state.activities.filter(r => Date.parse(r.start_at) < +d0), ...a].sort((p, q) => Date.parse(p.start_at) - Date.parse(q.start_at)); state.health = [...state.health.filter(r => r.day < iso(d0)), ...h];
      for (const r of s.data) { const i = state.settings.findIndex(x => x.key === r.key); if (i < 0) state.settings.push(r); else state.settings[i] = { ...state.settings[i], ...r } } await applyOutbox();
    }
    const back = offline; offline = false; if (calm() && (back || was !== JSON.stringify([state.activities.slice(-40), state.settings.length, kv('tasks'), ticks(), ownPlan(T()), state.health.at(-1)]))) draw();
  } catch { if (!offline) { offline = true; if (calm()) draw() } }
  busy = false;
}
setInterval(light, 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden || !uid) return; keepOn(); draw(); light() });
addEventListener('online', () => light()); addEventListener('resize', () => { if (calm()) draw() });

// ---------- opening ----------
async function open_(id) {
  if (uid) return; uid = id; local.set('box-uid', id); $('login').hidden = true; $('app').hidden = false;
  for (const t of [...NEED, ...NEWER]) state[t] = await devGet(cached(t)) || []; await applyOutbox(); draw(); keepOn(); full();
}
$('user').value = window.LOGIN_EMAIL;
$('login-form').onsubmit = async e => {
  e.preventDefault(); $('bad').textContent = ''; const { data, error } = await sb.auth.signInWithPassword({ email: window.LOGIN_EMAIL, password: $('pass').value }).catch(error => ({ error }));
  if (error) { $('bad').textContent = /invalid login/i.test(error.message) ? 'That passcode is not right.' : 'Could not open: ' + error.message; return } $('pass').value = ''; open_(data.user.id);
};
const saved = local.get('box-uid', '');
if (!navigator.onLine && saved) open_(saved);                                               // no internet: open with the copy on this phone
sb.auth.getSession().then(({ data, error }) => { if (data?.session) open_(data.session.user.id); else if (error && saved) open_(saved); else if (!uid) $('login').hidden = false });
sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && uid && navigator.onLine) { local.set('box-uid', ''); location.reload() } });
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('box-sw.js', { scope: './box.html' }).catch(() => {});
}
