// The shell: signing in, moving between pages, and every button that is not part of the quiz.
const GROUPS = { syllabus: [['syllabus', 'Topics'], ['map', 'Map']], prelims: [['practice', 'Practice'], ['years', 'Year papers'], ['mock', 'Mock test'], ['mistakes', 'Mistakes']], stats: [['kpi', 'Progress'], ['pace', 'Pace'], ['ready', 'Readiness'], ['analysis', 'Quiz'], ['day', 'Phone time'], ['week', 'Weekly report']], tools: [['calc', 'Prelims calculator'], ['stand', 'Where would I stand?'], ['cadre', 'Cadre simulation']], bible: [['bible', 'Today'], ['broad', 'Road map'], ['btime', 'Then and now'], ['verse', 'Daily verse']], plan: [['myday', 'My day'], ['plan', "Today's plan"], ['our', 'Our Day']], health: [['health', 'Sleep and steps'], ['fuel', 'Fuel today'], ['cook', 'What can I cook?'], ['fweek', 'Week and shopping'], ['ftarget', 'My target']], money: [['money', 'Overview'], ['mlist', 'Entries'], ['mplan', 'Budgets and goals'], ['myear', 'The year'], ['macc', 'Accounts']], register: [['reg', 'Overview'], ['explorer', 'Explorer'], ['stages', 'Exam stages'], ['repeats', 'Repeat rankers']] };
const SECTIONS = ['login', 'home', 'years', 'practice', 'quiz', 'result', 'analysis', 'page'];
const groupOf = v => v === 'dayplan' ? 'plan' : ['quiz', 'result'].includes(v) ? 'prelims' : Object.keys(GROUPS).find(g => GROUPS[g].some(x => x[0] === v)) || v;
let now = 'login', paceRO;

function show(v) {
  if (v !== now) UI.edit = '';
  now = v; document.body.dataset.view = v; for (const s of SECTIONS) $(s).hidden = s !== (VIEW[v] ? 'page' : v);
  $(v === 'home' ? 'page' : 'home').innerHTML = '';                                          // only one calendar on the page at a time
  clearInterval(tick); const g = groupOf(v), tabs = v === 'quiz' || v === 'dayplan' ? null : GROUPS[g];
  document.querySelectorAll('[data-nav]').forEach(b => b.dataset.nav === g ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('subtabs').hidden = !tabs; if (tabs) $('subtabs').innerHTML = tabs.map(([k, l]) => `<button data-go="${k}" ${k === v ? 'aria-current="page"' : ''}>${l}</button>`).join('');
  $('subtabs').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (v === 'home') drawHome(); if (v === 'years') drawYears(); if (v === 'practice') drawFilters(); if (v === 'analysis') drawAnalysis(); if (VIEW[v]) drawPage();
  drawGoal(); if (v !== 'login' && v !== 'quiz' && v !== 'result') goTo(v); backBar(); scrollTo(0, 0);
}
// ---------- going back: the button at the top, and the phone's own back swipe ----------
let deep = -1;
function goTo(v) { const h = '#' + v; if (deep < 0) { deep = 0; history.replaceState({ i: 0 }, '', h) } else if (location.hash !== h) { deep++; history.pushState({ i: deep }, '', h) } }
function backBar() {
  let b = $('backbar'); if (!b) { b = document.createElement('button'); b.id = 'backbar'; b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back'; b.onclick = () => now === 'map' && mapBack() ? 0 : deep > 0 ? history.back() : show('home'); $('subtabs').before(b) }
  b.hidden = ['home', 'login', 'quiz', 'result'].includes(now);
}
addEventListener('popstate', e => {
  const open_ = $('sheet')?.open ? $('sheet') : document.querySelector('dialog[open]'); if (open_ || now === 'quiz') { open_?.close(); deep = Math.max(0, deep); history.pushState({ i: deep }, '', '#' + (now === 'quiz' ? 'practice' : now)); return }      // a window closes first; a running quiz is never lost
  if (now === 'map' && mapBack()) { deep = Math.max(0, deep); history.pushState({ i: deep }, '', '#map'); return }
  deep = e.state?.i ?? 0;
});
function drawPage() {
  paceRO?.disconnect(); $('page').innerHTML = VIEW[now]();
  if (now === 'pace') { paceRO = new ResizeObserver(drawPace); paceRO.observe($('pace-svg')) } if (now === 'cadre') mountCadre(); if (now === 'map') mapMount(); bibleMount(); if (['myday'].includes(now)) calScroll(); if (now === 'dayplan') plannerScroll();
}
function drawGoal() { const n = streak(); const say = n ? `${pl(n, 'day')} in a row. Study today to keep it going.` : 'Study today to start a streak.'; $('goal').title = say; $('goal').setAttribute('role', 'img'); $('goal').setAttribute('aria-label', say); $('goal').innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1 4 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2-4.500.5 1.500 1.500 2 2 2C10 8.500 10.500 5.500 12 3z"/></svg><b>${n}</b>` }
function drawPace() {
  const S = study(), svg = $('pace-svg'); if (!svg || !S.total) return; const W = svg.clientWidth, H = 260, pre = from(S.G.pre), t0 = S.first, span = Math.max(1, dd(pre, t0)), x = d => 38 + dd(d, t0) / span * (W - 54), y = n => 226 - n / S.total * 200, td = S.asOf;
  let n = Math.max(0, S.done - S.L.length), p = `M${x(t0)} ${y(n)}`, g = ''; for (const r of S.L) { n++; p += `L${x(from(r[0])).toFixed(1)} ${y(Math.min(n, S.done)).toFixed(1)}` } p += `L${x(td)} ${y(S.done)}`; const proj = Math.min(S.total, S.done + S.p7 * S.dP);
  for (const v of [0, 100, 200, 300, S.total]) if (v === S.total || v < S.total - 30) g += `<line x1="36" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="0" y="${y(v) + 4}" font-size="13" fill="var(--soft)">${v}</text>`;
  for (let d = new Date(t0.getFullYear(), t0.getMonth() + 1, 1), i = 0; d < pre; d = new Date(d.getFullYear(), d.getMonth() + 1, 1), i++) if (W > 560 || i % 2 === 0) g += `<text x="${x(d)}" y="250" font-size="13" text-anchor="middle" fill="var(--soft)">${d.toLocaleDateString('en-IN', { month: 'short' })}</text>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = g + `<path d="M${x(td)} ${y(S.done)}L${x(pre)} ${y(S.total)}" stroke="var(--coral)" stroke-width="2.5" stroke-dasharray="6 5" fill="none"/><path d="M${x(td)} ${y(S.done)}L${x(pre)} ${y(proj)}" stroke="var(--amber)" stroke-width="2.5" stroke-dasharray="2 5" fill="none"/><path d="${p}" stroke="var(--form)" stroke-width="3.5" fill="none" stroke-linejoin="round"/><circle cx="${x(td)}" cy="${y(S.done)}" r="6" fill="var(--form)"/>`;
}
function setMode(m) { document.documentElement.dataset.mode = m; store.set('mode', m); document.querySelectorAll('button[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)) }
window.onSync = () => { const n = $('note'); n.hidden = !unsent || !uid; if (!n.hidden) { n.firstElementChild.innerHTML = `${pl(unsent, 'change')} saved on this device, not in your database yet${sendError ? ': ' + esc(/fetch|network|load failed/i.test(sendError) ? 'no internet connection' : sendError) : ''}. <button data-act="retry">Try again</button>` } };

// ---------- changes ----------
const setIn = (k, a, v) => setKv(k, { ...kv(k, {}), [a]: v });
const msg = t => { const e = $('msg'); if (e) e.textContent = t };
function sure(title, text, yes, fn) { ask(title, text, yes, fn) }
async function action(a, b) {
  if (a === 'retry') return flush();
  if (a === 'backup') return backup();
  if (a === 'questions') { say('Loading questions…'); try { await loadQuestions(); fromState(); busy = 'Questions reloaded.'; drawPage() } catch (e) { say(e.message) } return }
  if (a === 'code') return hasCode ? sure('Make a new code?', 'Your current code stops working, so every shortcut will need the new one.', 'Make new code', makeCode) : makeCode();
  if (a === 'nocode') return sure('Turn off iPhone access?', 'Your shortcuts will stop sending data until you make a new code.', 'Turn off', async () => { const { error } = await sb.from('phone_codes').delete().neq('fingerprint', ''); if (!error) { hasCode = false; phoneCode = '' } drawPage() });
  if (a === 'addslot') { const at = document.querySelector('.rt'), l = readSlots().at(-1); at.insertAdjacentHTML('beforeend', rtRow({ from: l?.to || '06:00', to: l?.to || '07:00', name: '', kind: 'class' })); return at.lastElementChild.querySelector('[data-f=name]').focus() }
  if (a === 'delslot') return b.closest('.slot').remove();
  if (a === 'signout') return sure('Sign out?', unsent ? `${pl(unsent, 'change')} not saved to your database yet will be lost.` : 'The copy of your data on this device will be removed. Your database keeps everything.', 'Sign out', async () => { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); await devClear(); ['run', 'filters'].forEach(k => localStorage.removeItem('tarun-os-' + k)); location.replace(location.pathname) });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.nav) { $('more').close(); CAL.d = ''; MO.m = ''; return show(GROUPS[d.nav] ? GROUPS[d.nav][0][0] : d.nav) }
  if (d.mode) return setMode(d.mode);
  if (b.id === 'nav-more') return $('more').showModal();
  if (b.id === 'more-x') return $('more').close();
  if (b.id === 'person-x') return $('person').close();
  if (b.id === 'mock-go') return startMock(+$('mock-y').value);
  if (d.act) return action(d.act, b);
  if (d.copy) { navigator.clipboard.writeText(d.copy).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy' }, 1500) }, () => { b.textContent = 'Select and copy' }); return }
  if (d.person) return openPerson(d.person);
  if (d.weak) return weakQuiz();
  if (d.sub) return practise({ subject: [d.sub] });
  if (d.ids) return startSet(d.ids.split(' ').filter(i => byId[i]), d.lab || 'Revision');
  if (d.rev) { setIn('rev', d.rev, 1); return drawPage() }
  if (d.set) { setIn('why', d.id, d.set); b.parentElement.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b)); return }
  if (d.why) { UI.why = d.why; UI.misN = 15; return drawPage() }
  if (d.more) { if (d.more === 'reg') RU.n += 60; else UI[d.more] += 30; const y = scrollY; drawPage(); return scrollTo(0, y) }
  if ('edit' in d) { UI.edit = d.edit; drawPage(); return scrollTo({ top: 0 }) }
  if (d.delclass) return sure('Delete this class?', 'It is removed from your log, pace and syllabus.', 'Delete', () => { del('classes', { id: d.delclass }); if (timOf(d.delclass)) setKv('tim-' + d.delclass, {}); if (covOf(d.delclass)) setKv('cov-' + d.delclass, {}); UI.edit = ''; drawPage() });
  if (d.del) return sure('Delete this?', 'It cannot be brought back.', 'Delete', () => { del(d.del, { id: d.id }); drawPage() });
  if (d.untask) { setKv('tasks', kv('tasks', []).filter(x => x.k !== d.untask)); return now === 'home' ? drawHome() : drawPage() }
  if (d.go && !b.closest('#home')) show(d.go);
});
function startMock(since) {
  const want = [['Polity & Governance', 15], ['History & Culture', 16], ['Geography', 12], ['Economy', 16], ['Environment & Ecology', 15], ['Science & Technology', 12], ['Agriculture, IR & Misc', 14]], last = lastAnswers(), pick = [];
  for (const [s, n] of want) pick.push(...Q.filter(q => q.subject === s && q.year >= since).map(q => [last[q.id] ? 1 : 0, Math.random(), q.id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map(x => x[2]));
  if (pick.length < 100) return ask('Not enough questions', 'Import your question bank in Settings first.', 'Settings', () => show('settings')); startSet(pick.sort(() => Math.random() - .5), `Full mock, ${since} to 2026`, 7200);
}
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.tick === 'bible') BW.all(t.checked); else if (d.tick) { setIn('ticks-' + iso(new Date()), d.tick, t.checked); now === 'home' ? drawHome() : drawPage(); document.querySelector(`#${now === 'home' ? 'home' : 'page'} [data-tick="${CSS.escape(d.tick)}"]`)?.focus({ preventScroll: true }) }
  else if (d.routine) { setIn('routine-' + iso(new Date()), d.routine, t.checked); drawPage(); document.querySelector(`[data-routine="${d.routine}"]`)?.focus({ preventScroll: true }) }
  else if (d.topic) setIn('topics', d.topic, t.checked);
  else if (d.news) setIn('news', d.news, { ...kv('news', {})[d.news], on: t.checked }); else if (d.newsnote) setIn('news', d.newsnote, { ...kv('news', {})[d.newsnote], note: t.value.trim() });
  else if (d.fix) { put('questions', { ...state.questions.find(r => r.id === d.q), [d.fix]: t.value, ...(d.fix === 'answer' ? { flag: '' } : {}) }); setKv('questions-version', Date.now()); devSet(uid + ':qv', kv('questions-version', 0)); fromState(); t.closest('.fix').querySelector('p').textContent = 'Saved.' }
  else if (d.ui) { UI[d.ui] = ['c', 'w', 'csc', 'csw', 'sw', 'sp'].includes(d.ui) ? Math.max(0, +t.value || 0) : t.value; const id = t.id; drawPage(); $(id)?.focus({ preventScroll: true }) }
  else if (d.ru) { RU[d.ru] = t.value; RU.n = 40; if ($('ex-q')) RU.q = $('ex-q').value; if ($('st-q')) RU.sq = $('st-q').value; const id = t.id; drawPage(); $(id)?.focus({ preventScroll: true }) }
  else if (t.id === 'l-mod') { const m = study().mods.find(x => x.code === t.value); if (m) $('l-no').value = nextClass(m) }
  else if (t.id === 'h-d') { UI.hd = t.value; drawPage(); $('h-d').focus() }
  else if (t.id === 'imp-file' && t.files[0]) importFile(t.files[0]); else if (t.id === 'imp-xlsx' && t.files[0]) importTracker(t.files[0]);
});
document.addEventListener('input', e => { if (e.target.type === 'range') { const b = e.target.closest('label').querySelector('b'); if (b) b.textContent = e.target.value } });
document.addEventListener('submit', e => {
  const f = e.target.id, v = i => $(i).value.trim(); if (f === 'login-form' || f === 'find') return; e.preventDefault();
  if (f === 'add-task' && v('task-t')) { setKv('tasks', [...kv('tasks', []).filter(x => x.d >= iso(plus(new Date(), -7))), { k: newId('t'), t: v('task-t'), d: iso(new Date()) }]); drawPage() }
  if (f === 'log-form') {
    const ed = UI.edit, m = study().mods.find(x => x.code === v('l-mod')), no = +v('l-no'); if (!m) return msg('Import your syllabus in Settings first.');
    if (!ed && (no < m.start || no > m.end)) return msg(`${m.name} runs from class ${m.start} to ${m.end}. Please check the class number.`);
    if (!ed && state.classes.some(r => r.id === 'c' + no)) return msg(`Class ${no} is already in your log. Use Edit in the list below to change it.`);
    const own = ownTimes(); if (own?.err) return msg(own.err);
    const id = ed || 'c' + no, topic = savePicked(id, v('l-topic')), chain = ed && UI.logMod === 'none', nx = chain && bare(), nextId = nx && (nx.find(r => r.class_no > no && r.id !== ed) || nx.find(r => r.id !== ed))?.id;
    put('classes', { ...(ed ? {} : { id: 'c' + no, class_no: no, module: m.code, subject: m.name }), ...(ed ? state.classes.find(r => r.id === ed) : {}), day: v('l-date'), topic, hours: +v('l-hrs') || 0, running: $('l-run').checked, short: $('l-sh').checked, mastered: $('l-ma').checked });
    saveTimed(id, no, m.name, own).then(() => { if (now === 'log' && !UI.edit) { timedFor('', $('l-date').value); drawTimed(); fillHours() } });
    UI.edit = nextId || ''; if (!chain) TQ.saved(id); drawPage(); if (chain || (!ed && covOf(id)?.t)) scrollTo(0, 0); drawGoal(); msg(nextId ? `Class ${no} saved. ${pl(bare().length, 'class')} left.` : ed ? 'Changes saved.' : 'Class saved. Your pace, syllabus and revision are updated too.');
  }
  if (f === 'health-form') { const n = i => v(i) === '' ? null : +v(i), day = v('h-d'); if (!v('h-b') !== !v('h-w')) return msg('Please fill in both the time you slept and the time you woke up.'); put('health', { day, bed: v('h-b') || null, wake: v('h-w') || null, steps: n('h-s') === null ? null : Math.round(n('h-s')), water: n('h-g'), exercise: n('h-e') }); drawPage(); msg('Saved. Your dashboard and tonight’s bedtime are updated.') }
  if (f === 'mains-form') { if (+v('m-m') > +v('m-o')) return; put('mains', { id: newId('m'), day: v('m-d'), paper: v('m-p'), question: v('m-q'), words: +v('m-w') || 0, marks: +v('m-m'), out_of: +v('m-o') || 10, feedback: v('m-f') }); drawPage() }
  if (f === 'note-form') { const o = UI.edit && state.notes.find(x => x.id === UI.edit); put('notes', { id: o?.id || newId('n'), day: o?.day || iso(new Date()), title: v('n-t'), subject: v('n-c'), body: v('n-b') }); UI.edit = ''; drawPage() }
  if (f === 'nq-form') { UI.nq = v('nq'); drawPage() }
  if (f === 'ex-form') { RU.q = v('ex-q'); RU.r = v('ex-r'); RU.n = 40; drawPage() }
  if (f === 'st-form') { RU.sq = v('st-q'); drawPage() } if (f === 'rq-form') { RU.rq = v('rq'); RU.n = 40; drawPage() }
  if (f === 'goal-form') { setKv('goals', { pre: v('g-pre'), mains: v('g-mains'), classes: +v('g-classes'), buffer: +v('g-buffer'), steps: +v('g-steps'), sleep: +v('g-sleep') }); drawPage(); msg('Goals saved.') }
  if (f === 'rt-form') { setKv('routine', readSlots()); drawPage(); busy = '' }
  if (f === 'pw-form') sb.auth.updateUser({ password: $('new-password').value }).then(({ error }) => { $('pw-msg').textContent = error ? error.message : 'Passcode changed.'; if (!error) $('new-password').value = '' });
});

// ---------- staying in step with the Tarun Box and the phone ----------
// Pages with something half typed in them are left alone; they are fresh again the next time you open them.
const LIVEPAGES = ['bible', 'broad', 'home', 'myday', 'our', 'dayplan', 'fuel', 'fweek', 'money'], T0 = () => iso(new Date());
const calmNow = () => !DG && !document.querySelector('dialog[open]') && !document.activeElement?.matches?.('input:not([type=checkbox]),textarea,select');
let lastLoad = 0;
async function stayFresh() {
  if (!started || !uid || document.hidden || !lastLoad) return;
  if (Date.now() - lastLoad > 20 * 6e4 && now !== 'quiz' && !unsent) { lastLoad = Date.now(); try { await loadLive(); fromState() } catch { return } if (LIVEPAGES.includes(now) && calmNow()) refreshUI(); return }
  const diff = await freshen(['tasks', 'routine', 'box', 'act-kinds', 'goals', 'fuel', 'fuel-have', 'weights', 'overlap-ok', 'missed-ok', 'our', ...BW.keys(), 'ticks-' + T0(), 'food-' + T0(), ...planKeys()]); if (!diff || now === 'quiz') return;
  if (LIVEPAGES.includes(now) && calmNow()) refreshUI(); else if (now === 'log') drawTimed();
}
setInterval(stayFresh, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) stayFresh() });

// ---------- signing in ----------
let started = false;
async function start(user) {
  if (started) return; started = true; uid = user.id; document.body.classList.add('in');
  const want = location.hash.slice(1), first = want && (VIEW[want] || ['home', 'years', 'practice', 'analysis'].includes(want)) ? want : 'home', had = await loadCached();
  if (had) { fromState(); show(first) } else { show('page'); $('page').innerHTML = '<div class="panel"><p>Loading your data…</p></div>'; $('page').hidden = false }
  try {
    await loadLive(); lastLoad = Date.now(); fromState(); const typing = document.activeElement?.matches?.('input,textarea,select');
    if (!had) show(state.classes.length || Q.length ? first : 'settings'); else if (now !== 'quiz' && !typing) { const y = scrollY; show(now === 'result' ? 'home' : now); scrollTo(0, y) }
    if (!Q.length && !state.classes.length && !state.settings.length) { busy = 'Welcome. Choose “Import data file” to bring in your classes, questions and results.'; drawPage() }
  } catch (e) {
    lastLoad = 1; if (!had) $('page').innerHTML = panel('Your data could not be loaded', `<p>${esc(/relation|schema cache|permission denied/i.test(e.message) ? 'The database is not set up yet. Run the setup file in the Supabase SQL Editor, then reload this page.' : e.message)}</p>`);
    else { $('note').hidden = false; $('note').firstElementChild.textContent = 'You are offline, so this is the copy saved on this device.' }
  }
}
$('login-form').onsubmit = async e => {
  e.preventDefault(); const b = $('login-go'), er = $('login-error'); b.disabled = true; b.textContent = 'Opening…'; er.hidden = true;
  const { data, error } = await sb.auth.signInWithPassword({ email: window.LOGIN_EMAIL, password: $('password').value }).catch(error => ({ error }));
  b.disabled = false; b.textContent = 'Open'; if (error) { er.hidden = false; er.textContent = /invalid login/i.test(error.message) ? 'That passcode is not right.' : 'Could not sign in: ' + error.message; return }
  $('password').value = ''; start(data.user);
};
$('email').value = window.LOGIN_EMAIL;
document.documentElement.dataset.mode = local.get('mode', 'dark');
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (started && now !== 'quiz' && h !== now && (VIEW[h] || ['home', 'years', 'practice', 'analysis'].includes(h))) show(h) });
sb.auth.getSession().then(({ data }) => { if (data.session) start(data.session.user); else $('login').hidden = false });
sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && started) location.replace(location.pathname) });
