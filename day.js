// The phone screen: one tap to log what you are doing, and a quick way to add spending.
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let tab = local.get('day-tab', 'day'), told;
const toast = (h, ms = 4000) => { const t = $('toast'); t.innerHTML = h; t.hidden = false; clearTimeout(told); told = setTimeout(() => { t.hidden = true }, ms) };
function draw() {
  if (!uid) return; const T = iso(new Date()), y = scrollY; $('tabs').hidden = false; document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  const wait = unsent && sendError && !needsSetup ? '<p class="small soft">No internet. Everything is saved on this phone and will be sent later.</p>' : '';
  if (tab === 'day') {
    const l = dayItems(T), K = actKinds(), top = state.activities.length > 14 ? often(4) : [];
    $('view').innerHTML = `<div class="d-top"><h1>${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</h1><a href="./#myday">Calendar</a></div>${wait}${needsSetup ? setupCard() + '<br>' : ''}${nowCard()}<div style="height:14px"></div>${dayBar(T)}${bibleLine().replace('<button class="linkb" data-go="bible">Open</button>', '<a class="linkb" href="./#bible">Open</a>')}
      ${top.length ? `<h3>Most used</h3><div class="a-tiles">${top.map(tile).join('')}</div>` : ''}${GROUPS_A.map(([g, n]) => { const a = K.filter(a => a.g === g); return a.length ? `<h3>${n}</h3><div class="a-tiles">${a.map(tile).join('')}</div>` : '' }).join('')}
      <div class="row" style="margin-top:18px"><button class="btn" data-aadd>Add a past activity</button><button class="btn" data-akinds>Edit this list</button></div>
      <section class="d-list"><div class="hd2"><h2>Today so far</h2></div>${dayMix(T)}<div class="a-list" style="margin-top:14px">${[...l].reverse().map(itemRow).join('')}</div></section>`;
  } else {
    const m = T.slice(0, 7), s = monthSum(m), S = mset(), t = txns().filter(x => x.day === T && x.type === 'expense').reduce((a, x) => a + x.amount, 0), due = dueRec(), c = {}; for (const x of txns().slice(0, 200)) if (x.type === 'expense') c[x.category] = (c[x.category] || 0) + 1;
    const cs = cats('out').map((k, i) => ({ ...k, w: (c[k.k] || 0) - i / 100 })).sort((a, b) => b.w - a.w).slice(0, 9);
    $('view').innerHTML = `<div class="d-top"><h1>Money</h1><a href="./#money">Full view</a></div>${wait}${needsSetup ? setupCard() + '<br>' : ''}<div class="d-sum"><p>Spent today</p><b>${inr(t)}</b>${S.limit ? `<div class="track"><i style="width:${Math.min(100, s.out / S.limit * 100)}%"></i></div>` : ''}<p>${inr(s.out, 0)} this month${S.limit ? s.out <= S.limit ? `, ${inr(S.limit - s.out, 0)} left` : `, ${inr(s.out - S.limit, 0)} over your limit` : ''}</p></div>
      ${due.length ? `<h3>Due now</h3>${recRows(due)}` : ''}<h3>What did you spend on?</h3><div class="d-cat">${cs.map(k => `<button class="a-tile" style="--g:var(--link)" data-madd="expense" data-cat="${esc(k.k)}">${ico(k.k, 26)}<span>${esc(k.n)}</span></button>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="btn go" data-madd="">Something else</button><button class="btn" data-madd="income">Money received</button></div><section class="d-list"><h2>Latest</h2>${txns().slice(0, 12).map(txnRow).join('') || '<p class="soft">Your entries appear here.</p>'}</section>`;
  }
  scrollTo(0, y);
}
window.refreshUI = draw; window.afterSetup = draw; window.onSync = () => { if (!$('sheet')?.open && !document.activeElement?.matches?.('select')) draw() };
window.ateNow = () => toast('What are you eating? <a href="./#fuel">Add it in Fuel</a>', 8000);
window.dayTold = t => toast(t, 5000);
window.classEnded = () => toast((goalEnd() || 'Class saved in your day.') + ' <a href="./#log">Add its topics</a>', 7000);
window.moneySaved = v => { draw(); if (v) toast(`${inr(v.amount)} saved`) };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) { tab = b.dataset.tab; local.set('day-tab', tab); draw(); scrollTo(0, 0) } if (b.dataset.go === 'health') location.href = 'sleep.html'; if (b.dataset.astart) scrollTo({ top: 0, behavior: 'smooth' }) });
const NEED = ['activities', 'money', 'settings', 'health', 'classes'];
async function refresh() {
  try { await flush(); const [s, h] = await Promise.all([fetchAll('settings'), fetchAll('health')]); state.settings = s; state.health = h; await loadNewer(); state.classes = await fetchAll('classes'); await quizToday(); await applyOutbox(); NEED.forEach(t => devSet(cached(t), state[t])) } catch (e) { sendError ||= e.message }
  if (!$('sheet')?.open) draw();
}
async function open_(user) { uid = user.id; $('login').hidden = true; for (const t of NEED) state[t] = await devGet(cached(t)) || []; await applyOutbox(); draw(); refresh() }
$('user').value = window.LOGIN_EMAIL; document.documentElement.dataset.mode = local.get('mode', 'dark');
$('login-form').onsubmit = async e => { e.preventDefault(); $('bad').textContent = ''; const { data, error } = await sb.auth.signInWithPassword({ email: window.LOGIN_EMAIL, password: $('pass').value }).catch(error => ({ error })); if (error) { $('bad').textContent = /invalid login/i.test(error.message) ? 'That passcode is not right.' : 'Could not open: ' + error.message; return } $('pass').value = ''; open_(data.user) };
setInterval(async () => { if (+(await freshen(['act-kinds', 'box', 'our', ...(window.BW?.keys() || []), 'overlap-ok', 'food-' + iso(new Date()), 'goals', ...planKeys()]) | await quizToday().then(() => dayMode(iso(new Date())) === 'goal')) && !document.querySelector('dialog[open]') && !document.activeElement?.matches?.('input,select,textarea')) draw() }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && uid) { draw(); refresh() } });
sb.auth.getSession().then(({ data }) => { if (data.session) open_(data.session.user); else $('login').hidden = false });
