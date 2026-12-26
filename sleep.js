// The one-tap sleep screen. It writes to the same health table as the main site and the iPhone shortcuts.
const el = i => document.getElementById(i), two = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), hhmm = d => two(d.getHours()) + ':' + two(d.getMinutes());
const mins = t => { const [h, m] = t.split(':'); return h * 60 + +m }, len = (b, w) => (mins(w) - mins(b) + 1440) % 1440, dur = m => Math.floor(m / 60) + 'h ' + two(m % 60) + 'm';
const nice12 = t => { const [h, m] = t.split(':'); return (h % 12 || 12) + ':' + m + (h < 12 ? ' am' : ' pm') };
// A bedtime belongs to the morning you wake up on: 11 pm today and 1 am tomorrow are the same night.
const dayFor = m => { const d = new Date(); if (m === 'sleep') d.setHours(d.getHours() + 12); return ymd(d) }, col = m => m === 'sleep' ? 'bed' : 'wake';
const row = d => state.health.find(r => r.day === d) || {};
const TICK = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
let mode = '', before = null, goal = 7;
function auto() { const h = new Date().getHours(); if (h >= 19 || h < 4) return 'sleep'; if (h < 12) return 'wake'; return row(ymd(new Date())).wake ? 'sleep' : 'wake' }
function clock() { const d = new Date(), t = nice12(hhmm(d)).split(' '); el('clock').innerHTML = `${t[0]}<small>${t[1]}</small>` }
function draw() {
  const night = mode === 'sleep', d = dayFor(mode), r = row(d), got = r[col(mode)]?.slice(0, 5);
  document.body.classList.toggle('day', !night); document.querySelector('meta[name=theme-color]').content = night ? '#07080c' : '#24100b';
  document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); clock();
  el('hi').textContent = night ? (got ? 'Sleep well, Tarun' : 'Good night, Tarun') : 'Good morning, Tarun';
  el('orb').classList.toggle('on', !!got); el('orb').setAttribute('aria-label', got ? `${night ? 'Bedtime' : 'Wake-up'} saved, ${nice12(got)}` : night ? 'Log bedtime now' : 'Log wake-up now');
  el('face').innerHTML = got ? `${TICK}<b>${nice12(got)}</b><br>Saved` : night ? '<b>Good night</b><br>Tap to log' : '<b>I’m awake</b><br>Tap to log';
  let s = night ? 'Tap the moon when you put your phone down.' : 'Tap the sun when you get up.';
  if (got && night) { const w = (mins(got) + goal * 60) % 1440; s = `For ${goal} hours of sleep, wake up at ${nice12(two(Math.floor(w / 60)) + ':' + two(w % 60))}.` }
  if (got && !night) s = r.bed ? `You slept ${dur(len(r.bed, r.wake))}. ${len(r.bed, r.wake) >= goal * 60 ? 'That meets your goal.' : `Your goal is ${goal} hours.`}` : 'Wake-up saved. No bedtime was logged last night.';
  if (unsent && sendError) s += ' No internet, so it is saved on this phone for now.';
  el('say').textContent = s;
  el('acts').innerHTML = got ? `<label class="pill">Change<input type="time" id="fix" value="${got}" aria-label="Correct the time"></label>${before ? '<button class="pill" id="undo">Undo</button>' : ''}${night ? '' : '<a class="pill" href="./#plan">Today’s plan</a>'}` : '';
  const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); const h = row(ymd(x)); return [x, h.bed && h.wake ? len(h.bed, h.wake) : 0] }), had = days.filter(x => x[1]), max = Math.max(goal * 60, ...had.map(x => x[1]));
  { const x = new Date(), m = x.getMonth(), v = VERSES[Math.round((Date.UTC(2027, m, m === 1 ? Math.min(28, x.getDate()) : x.getDate()) - Date.UTC(2027, 0, 1)) / 864e5)]; el('verse').hidden = night || !got; el('verse').innerHTML = ''; el('verse').append(v[1], Object.assign(document.createElement('b'), { textContent: v[0] })) }
  el('week').innerHTML = `<p><span>Last 7 nights</span><b>${had.length ? 'Average ' + dur(Math.round(had.reduce((a, x) => a + x[1], 0) / had.length)) : 'No nights logged yet'}</b></p><div class="bars">${days.map(([x, m]) => `<div title="${m ? dur(m) : 'Not logged'}">${m ? (m / 60).toFixed(1) : '–'}<i class="${m ? m < goal * 60 ? 'lo' : '' : 'no'}" style="height:${m ? Math.max(8, m / max * (innerHeight < 690 ? 28 : 46)) : 6}px"></i>${x.toLocaleDateString('en-IN', { weekday: 'narrow' })}</div>`).join('')}</div>`;
}
async function save(v, tap) { await put('health', { day: dayFor(mode), [col(mode)]: v }); if (tap && mode === 'sleep') await endDay().catch(() => {}); draw() }
// Going to bed also ends whatever is running on the My Day screen.
async function endDay() {
  const { data } = await sb.from('activities').select('*').is('end_at', null), here = (await devGet(cached('activities')) || []).filter(r => !r.end_at), t = Date.now(); state.activities = await devGet(cached('activities')) || [];
  for (const r of data || here) { const { user_id, ...x } = r; if (t >= Date.parse(x.start_at)) await put('activities', { ...x, end_at: new Date(t).toISOString() }) }
}
el('orb').onclick = async () => {
  const r = row(dayFor(mode)); if (r[col(mode)]) return;                                       // already logged: a second tap changes nothing
  before = { day: dayFor(mode), k: col(mode) }; const o = el('orb'); o.classList.remove('go'); void o.offsetWidth; o.classList.add('go'); navigator.vibrate?.(30); await save(hhmm(new Date()), true);
};
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.m) { mode = b.dataset.m; before = null; draw() }
  if (b.id === 'undo') { await put('health', { day: before.day, [before.k]: null }); before = null; draw() }
});
document.addEventListener('change', e => { if (e.target.id === 'fix' && e.target.value) save(e.target.value) });
window.onSync = () => mode && document.activeElement?.id !== 'fix' && draw();
async function refresh() {
  try {
    await flush(); const [h, s] = await Promise.all([fetchAll('health'), sb.from('settings').select('value').eq('key', 'goals').maybeSingle()]);
    state.health = h; await applyOutbox(); devSet(cached('health'), state.health); goal = +s.data?.value?.sleep || goal;
  } catch {}
  if (document.activeElement?.id !== 'fix') draw();
}
async function open(user) { uid = user.id; el('in').hidden = true; el('app').hidden = false; state.health = await devGet(cached('health')) || []; await applyOutbox(); mode = auto(); draw(); refresh() }
el('user').value = window.LOGIN_EMAIL;
el('in').onsubmit = async e => {
  e.preventDefault(); el('bad').hidden = true; const { data, error } = await sb.auth.signInWithPassword({ email: window.LOGIN_EMAIL, password: el('pass').value }).catch(error => ({ error }));
  if (error) { el('bad').hidden = false; el('bad').textContent = /invalid login/i.test(error.message) ? 'That passcode is not right.' : 'Could not open: ' + error.message; return } el('pass').value = ''; open(data.user);
};
let left = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (uid) { if (Date.now() - left > 6e5) { mode = auto(); before = null } draw(); refresh() } });
setInterval(() => uid && clock(), 5000);
{ let h = '', s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 80; i++) h += `<circle cx="${(R() * 100).toFixed(1)}%" cy="${(R() * 72).toFixed(1)}%" r="${(.4 + R() * 1.1).toFixed(1)}" ${i % 4 ? `opacity="${(.3 + R() * .6).toFixed(1)}"` : `class="tw" style="animation-delay:${(-R() * 4).toFixed(1)}s"`}/>`; document.querySelector('.stars').innerHTML = h }
sb.auth.getSession().then(({ data }) => { if (data.session) open(data.session.user); else el('in').hidden = false });
