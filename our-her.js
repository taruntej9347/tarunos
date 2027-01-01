// Our Day: her page. Her own buttons, his day, messages and phone notifications.
var $ = i => document.getElementById(i);
(() => {
const { esc, icon, at, long, ymd } = OUR, sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY, { auth: { storageKey: 'our-day-login' } });
const ACTS = [['wake', 'Woke up', 'wake', 'woke up'], ['ready', 'Getting ready', 'shirt', 'is getting ready'], ['cab', 'Travelling', 'travel', 'is travelling'], ['desk', 'At my desk', 'desk', 'is at her desk'], ['meet', 'In a meeting', 'meet', 'is in a meeting'], ['lunch', 'Lunch', 'eat', 'is having lunch'], ['tea', 'Tea break', 'tea', 'is on a tea break'], ['call', 'On a call', 'phone', 'is on a call'], ['out', 'Heading home', 'out', 'is heading home'], ['home', 'Reached home', 'home', 'reached home'], ['free', 'Free to talk', 'heart', 'is free to talk'], ['sleep', 'Good night', 'sleep', 'said good night']];
const PICK = ['star', 'heart', 'home', 'desk', 'meet', 'phone', 'eat', 'tea', 'travel', 'walk', 'gym', 'shop', 'cook', 'self', 'youtube', 'fun', 'friends', 'family', 'prayer', 'nap', 'bath', 'laundry', 'work', 'sleep'];
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('our-day-' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('our-day-' + k, JSON.stringify(v)) } catch {} } };
const FRESH = () => ({ at: 0, him: '', quick: ['Call me when you are free', 'Did you eat?', 'I will be late today', 'Good night'], acts: ACTS.map(([k, n, i]) => ({ k, n, i, share: true })), now: null, log: [] });
let me = { ...FRESH(), ...mem.get('me', {}) }, uid = '', L, tab = location.hash === '#talk' ? 'talk' : location.hash === '#his' ? 'his' : 'mine', edit = false, draft = '', wait, due = mem.get('due', 0), pub = mem.get('pub', ''), subbed = false, pushMsg = '';
const them = () => L?.seen?.them, him = () => me.him || them()?.me || 'Tarun', T = () => ymd(new Date()), d0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d };

// ---------- keeping her own buttons and day: on this phone, and in her own rows of the database ----------
let saving;
function save() { me.at = Date.now(); mem.set('me', me); clearTimeout(saving); saving = setTimeout(upload, 1500) }
async function upload() { if (!uid) return; const { error } = await sb.from('settings').upsert({ key: 'our-her', value: me }, { onConflict: 'user_id,key' }).then(x => x, error => ({ error })); mem.set('kept', error ? 0 : me.at); if (error) saving = setTimeout(upload, 30000) }
async function download() { try { const { data } = await sb.from('settings').select('value').eq('key', 'our-her').maybeSingle(); if (data?.value?.at > me.at) { me = { ...FRESH(), ...data.value }; mem.set('me', me); draw() } else if (me.at && mem.get('kept', 0) !== me.at) upload() } catch {} }

// ---------- telling him ----------
const actOf_ = k => me.acts.find(a => a.k === k), sayOf = a => { const o = ACTS.find(x => x[0] === a.k); return o && o[1] === a.n ? o[3] : `: ${a.n}` };
function tap(k) {
  const a = actOf_(k), t = Date.now(); if (!a || me.now?.k === k) return; navigator.vibrate?.(20);
  const l = me.log.filter(x => x.t >= d0()); if (l.length && t - l.at(-1).t < 3000) l.pop();                                      // a wrong tap, corrected at once
  me.now = { k, n: a.n, i: a.i, t, share: a.share }; me.log = [...l, { t, n: a.n, share: a.share }]; save(); due = t; mem.set('due', due); clearTimeout(wait); wait = setTimeout(tell, 3000); draw();
}
async function tell() {
  clearTimeout(wait); const n = me.now; if (!uid || !L || !n) return; const mark = due, a = actOf_(n.k) || n, log = me.log.filter(x => x.t >= d0()).slice(-60).map(x => x.share ? { t: x.t, n: x.n } : { t: x.t, n: 'Private' });
  const { data, error } = await sb.rpc('our_tell', { p_key: n.k + ':' + n.t, p_since: new Date(n.t).toISOString(), p_now: n.share ? { n: n.n, ic: n.i, s: new Date(n.t).toISOString() } : { p: 1, s: new Date(n.t).toISOString() }, p_day: { d: T(), log }, p_force: false, p_item: n.share ? { say: sayOf({ k: n.k, n: n.n }), icon: n.i } : null }).then(x => x, error => ({ error }));
  if (error) { wait = setTimeout(tell, 15000); return } if (due === mark) { due = 0; mem.set('due', 0) } if (data === 'told') L.look();
}

// ---------- phone notifications ----------
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function keepPhone(s) { const j = s.toJSON(), { data } = await sb.rpc('our_phone', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); subbed = data === 'on' }
async function pushReady() {
  if (!canPush()) return; try { const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); if (s && Notification.permission === 'granted') { await keepPhone(s); draw() } if (!pub) { const d = await L.push(); if (d?.pub) { pub = d.pub; mem.set('pub', pub) } } } catch {}
}
async function pushOn() {
  if (!canPush()) { pushMsg = ios && !alone() ? 'Open Our Day from your Home Screen first.' : 'This browser cannot receive notifications.'; return draw() }
  const ask = Notification.requestPermission(); if (await ask !== 'granted') { pushMsg = 'Notifications are turned off for Our Day. Allow them in the iPhone Settings, Notifications.'; return draw() }
  pushMsg = 'Turning on…'; draw();
  try { if (!pub) { const d = await L.push(); if (!d?.pub) { pushMsg = `The sender is not set up yet. Ask ${him()} to finish that step.`; return draw() } pub = d.pub; mem.set('pub', pub) } const r = await navigator.serviceWorker.ready; await keepPhone(await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw(pub) })); pushMsg = subbed ? '' : 'Could not save this phone. Please try again.' } catch (e) { pushMsg = 'Could not turn them on: ' + e.message }
  draw();
}
async function pushOff() { try { const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); if (s) { await sb.rpc('our_phone', { p_endpoint: s.endpoint, p_p256dh: '', p_auth: '', p_on: false }); await s.unsubscribe() } subbed = false } catch {} draw() }

// ---------- drawing ----------
const net = () => L?.problem === 'offline' ? '<p class="on-net">No internet. Your taps are saved and sent later.</p>' : L?.problem === 'setup' ? `<p class="on-net">Not connected to ${esc(him())} yet. He has one step left to do.</p>` : '';
function mineHtml() {
  const n = me.now, h = them(), p = L?.seen?.paused, title = h?.paused ? 'Sharing is paused' : h?.now?.p ? 'Private right now' : h?.now?.n || 'Nothing shared yet';
  return `<div class="h"><h1>My day</h1><button class="chip" data-edit aria-pressed="${edit}">${edit ? 'Done' : 'Edit'}</button></div>${net()}${subbed || (ios && !alone()) ? '' : `<div class="tip"><p>${esc(pushMsg || `Get a notification when ${him()} starts something or writes to you.`)}</p><button class="btn go" data-pushon>Turn on</button></div>`}
    <button class="peek" data-tab="his">${icon(h?.now?.p || h?.paused ? 'lock' : h?.now?.ic || 'none', 26)}<span><b>${esc(him())}: ${esc(title)}</b>${h?.now?.s && !h.paused ? `<small>Since ${at(h.now.s)}</small>` : ''}</span></button>
    <div class="mycard ${n ? '' : 'off'}">${icon(n ? n.i : 'none', 36)}<span><b>${esc(n ? n.n : 'Nothing yet')}</b><small>${p ? 'You have paused sharing' : n ? `Since ${at(n.t)}${n.share ? '' : ', only you see this'}` : 'Tap what you are doing'}</small></span>${n ? `<strong data-ourt="${n.t}">${long(Date.now() - n.t)}</strong>` : ''}</div>
    <p class="hint">${edit ? 'Tap a button to rename it, change its icon or remove it.' : 'What are you doing now?'}</p><div class="tiles ${edit ? 'ed' : ''}">${me.acts.map(a => `<button data-act="${esc(a.k)}" ${edit ? '' : `aria-pressed="${n?.k === a.k}"`}>${icon(a.i, 26)}${esc(a.n)}</button>`).join('')}<button class="new" data-new>${icon('plus', 26)}New activity</button></div>
    <div class="sets"><button class="btn" data-pause>${p ? 'Share again' : 'Pause sharing'}</button><button class="btn" data-sets>Names and settings</button></div>`;
}
function hisHtml() {
  const h = them(), d = h?.day || {}, same = d.d === T(), m = (same ? d.m || 0 : 0) + (same && d.run && !h.paused ? (Date.now() - Date.parse(d.run)) / 6e4 : 0), left = d.pre ? Math.max(0, Math.round((new Date(d.pre + 'T00:00') - d0()) / 864e5)) : null, box = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`, log = same ? d.log || [] : [];
  const GC = { study: '#ff7336', home: '#ffb938', people: '#ff8fb0', health: '#6fd3a0', faith: '#ffe2b5', phone: '#b9a699', other: '#7fc4de', gap: '#8a747b' };
  return `<div class="h"><h1>${esc(him())}</h1></div>${net()}${OUR.card({ name: 'Right now', tone: 'me', now: h?.now, paused: h?.paused })}${h?.paused ? '' : `<div class="nums">${box('Studied today', long(m * 6e4))}${d.cg ? box('Classes today', `${same ? d.c || 0 : 0} of ${d.cg}`) : ''}${d.st ? box('Days in a row', d.st) : ''}${left != null ? box('To Prelims', left + ' days') : ''}</div>
    ${d.w ? `<section class="pan"><h2>His preparation</h2><div class="bar"><span>Classes, last 7 days</span><span>${d.w[0]} of ${d.w[1]}</span></div><div class="tr"><i style="width:${Math.min(100, d.w[0] / Math.max(1, d.w[1]) * 100)}%"></i></div>${d.topic ? `<p>Last class: <b>${esc(d.topic)}</b></p>` : ''}${d.next ? `<p>Next topic: <b>${esc(d.next)}</b></p>` : ''}</section>` : ''}
    <section class="pan"><h2>Your two days, side by side</h2>${OUR.strips({ n: him(), l: log.map(x => ({ ...x, c: GC[x.g] || GC.other })) }, { n: 'You', l: me.log.filter(x => x.t >= d0()).map(x => ({ ...x, c: '#ff9dba' })) })}</section>${log.length ? `<section class="pan"><h2>His day so far</h2>${[...log].reverse().slice(0, 15).map(x => `<div class="on-row"><span>${at(x.t)}</span><b>${esc(x.n)}</b></div>`).join('')}</section>` : ''}`}`;
}
const talkHtml = () => `<div class="h"><h1>Messages</h1></div><div id="her-net">${net()}</div><div class="on-talk" id="her-talk">${OUR.talk(L || { waiting: [] }, '', him())}</div><div style="height:16px"></div><form class="on-form" id="say"><input id="say-t" maxlength="300" autocomplete="off" aria-label="Message to ${esc(him())}" placeholder="Write to ${esc(him())}" value="${esc(draft)}"><button class="btn go">Send</button></form><div class="on-quick">${me.quick.map(q => `<button data-say="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
function draw(soft) {
  if (!uid) return; $('tabs').hidden = false; $('t-his').textContent = him(); document.querySelectorAll('#tabs [data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  if (soft && tab === 'talk' && $('say-t')) { $('her-talk').innerHTML = OUR.talk(L, '', him()); $('her-net').innerHTML = net(); return }
  const h = tab === 'mine' ? mineHtml() : tab === 'his' ? hisHtml() : talkHtml(); if (soft && $('view').dataset.h === h) return; $('view').innerHTML = h; $('view').dataset.h = h;
}
const go = t => { tab = t; edit = false; draw(); scrollTo(0, 0) };
function win(html, fn) { let d = $('win'); if (!d) { d = document.createElement('dialog'); d.id = 'win'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-shut]')) d.close() }) } d.innerHTML = html; d.querySelector('form').onsubmit = e => { e.preventDefault(); const r = fn(e.target); if (typeof r === 'string') { d.querySelector('.err').textContent = r; return } d.close(); draw() }; if (!d.open) d.showModal(); return d }
function editAct_(k) {
  const a = actOf_(k); let ic = a?.i || 'star'; const ics = [...new Set([ic, ...PICK])];
  const d = win(`<h2>${a ? 'Change this activity' : 'New activity'}</h2><form><label>Name<input name="n" maxlength="24" autocomplete="off" required placeholder="For example: At the gym" value="${esc(a?.n || '')}"></label><div class="ics" role="group" aria-label="Icon">${ics.map(i => `<button type="button" data-ic="${i}" aria-label="${i}" aria-pressed="${i === ic}">${icon(i, 24)}</button>`).join('')}</div><label class="ck"><input type="checkbox" name="s" ${!a || a.share ? 'checked' : ''}>Tell ${esc(him())} when I tap it</label><p class="err" role="alert"></p><div class="rowb"><button class="btn go">Save</button>${a && me.acts.length > 1 ? '<button type="button" class="btn" id="rm">Remove</button>' : ''}<button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => {
    const n = f.n.value.trim(); if (!n) return 'Please give it a name.'; if (me.acts.some(x => x.k !== k && x.n.toLowerCase() === n.toLowerCase())) return `You already have ${n}.`;
    if (a) Object.assign(a, { n, i: ic, share: f.s.checked }); else me.acts.push({ k: 'x' + Date.now().toString(36), n, i: ic, share: f.s.checked }); save();
  });
  d.querySelector('.ics').onclick = e => { const b = e.target.closest('[data-ic]'); if (!b) return; ic = b.dataset.ic; d.querySelectorAll('[data-ic]').forEach(x => x.setAttribute('aria-pressed', x === b)) };
  if ($('rm')) $('rm').onclick = () => { me.acts = me.acts.filter(x => x.k !== k); save(); d.close(); draw() };
}
function sets() {
  win(`<h2>Names and settings</h2><form><label>What you call him<input name="h" maxlength="30" value="${esc(him())}" required></label><label>Quick messages, one on each line<textarea name="q" rows="5" maxlength="600">${esc(me.quick.join('\n'))}</textarea></label><label>New passcode (leave empty to keep yours)<input name="p" type="password" autocomplete="new-password" minlength="6"></label>${subbed ? '<button type="button" class="btn" data-pushoff data-shut>Turn off notifications</button>' : ''}<button type="button" class="btn" data-out>Sign out</button><p class="err" role="alert"></p><div class="rowb"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => {
    me.him = f.h.value.trim() === (them()?.me || 'Tarun') ? '' : f.h.value.trim(); me.quick = f.q.value.split('\n').map(s => s.trim().slice(0, 120)).filter(Boolean).slice(0, 8); save(); sb.rpc('our_set', { p_call: him() }).then(() => {}, () => {}); if (f.p.value) sb.auth.updateUser({ password: f.p.value }).then(({ error }) => OUR.note({ name: 'Passcode', say: error ? 'was not changed: ' + error.message : 'changed', icon: 'lock', kind: 'act', at: new Date().toISOString(), tone: 'me' }));
  });
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) go(d.tab); if (d.act) edit ? editAct_(d.act) : tap(d.act); if ('new' in d) editAct_(); if ('edit' in d) { edit = !edit; draw() } if ('sets' in d) sets(); if ('pushon' in d) pushOn(); if ('pushoff' in d) pushOff();
  if (d.say) { L.say(d.say); b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 1500); draw(1) }
  if ('pause' in d) { const on = !L.seen?.paused; b.disabled = true; const { error } = await sb.rpc('our_set', { p_paused: on }).then(x => x, error => ({ error })); if (!error && !on) await tell(); await L.look(); draw(); if (error) OUR.note({ name: 'Sharing', say: 'was not changed. Check your internet', icon: 'lock', kind: 'act', at: new Date().toISOString(), tone: 'me' }) }
  if ('out' in d) { await pushOff(); await sb.auth.signOut({ scope: 'local' }).catch(() => {}); for (const k of Object.keys(localStorage)) if (k.startsWith('our-day-')) localStorage.removeItem(k); location.replace('our.html') }
});
document.addEventListener('input', e => { if (e.target.id === 'say-t') draft = e.target.value });
document.addEventListener('submit', e => { if (e.target.id !== 'say') return; e.preventDefault(); if (L.say($('say-t').value)) { draft = $('say-t').value = ''; draw(1) } });

// ---------- opening ----------
function open_(id) {
  if (uid) return; uid = id; $('login').hidden = true;
  L = OUR.link({ sb, key: 'our-day-' + uid, every: 7000, onLook: () => { if (!$('win')?.open) draw(1) }, onItem: i => { if (!subbed) OUR.ring(i.kind); OUR.note({ ...i, name: him(), tone: 'me', tap: () => go(i.kind === 'msg' ? 'talk' : 'his') }) } });
  draw(); L.start(); download(); if (due) tell(); pushReady(); sb.rpc('our_set', me.him ? { p_call: me.him } : {}).then(() => {}, () => {});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && uid) { draw(1); if (due) tell() } });
if (canPush() || 'serviceWorker' in navigator) { navigator.serviceWorker.register('our-sw.js', { scope: './our.html' }).catch(() => {}); navigator.serviceWorker.addEventListener('message', e => { if (e.data?.tab && uid) go(e.data.tab) }) }
$('add').hidden = !(ios && !alone()); $('user').value = window.OUR_EMAIL;
$('login-form').onsubmit = async e => { e.preventDefault(); $('bad').textContent = ''; const { data, error } = await sb.auth.signInWithPassword({ email: window.OUR_EMAIL, password: $('pass').value }).catch(error => ({ error })); if (error) { $('bad').textContent = /invalid login/i.test(error.message) ? 'That passcode is not right.' : 'Could not open: ' + error.message; return } $('pass').value = ''; mem.set('uid', data.user.id); open_(data.user.id) };
const saved = mem.get('uid', ''); if (!navigator.onLine && saved) open_(saved);
sb.auth.getSession().then(({ data }) => { if (data?.session) { mem.set('uid', data.session.user.id); open_(data.session.user.id) } else if (!uid) $('login').hidden = false });
})();
