// Our Day on Tarun's side: tells her what is shared, shows what she is doing, and sends messages. Used by the website, the Tarun Box and the phone page.
(() => {
const { esc, icon } = OUR, GC = { study: '#ff7336', home: '#ffb938', people: '#ff8fb0', health: '#6fd3a0', faith: '#ffe2b5', phone: '#b9a699', other: '#7fc4de', sleep: '#a797b8' };
const QUICK = ['Call me when you are free', 'Going to the supermarket', 'Did you eat?', 'Good night'];
const conf = () => ({ her: 'Bangaram', app: 'Our Day', me: 'Tarun', hide: ['wash', 'personal'], quick: QUICK, ...kv('our', {}) }), here = () => ({ sound: 'all', corner: 'br', ...local.get('our-here', {}) });
const SAY = { class: 'started class', self: 'started self-study', revise: 'started revision', quiz: 'is doing a quiz', answer: 'is writing answers', news: 'is reading the newspaper', cook: 'is cooking', eat: 'is eating', clean: 'is cleaning the room', laundry: 'is doing laundry', bath: 'is getting ready', wash: 'will be back in a few minutes', tea: 'is having tea', parents: 'is talking to parents', call: 'is on a call', friends: 'is with friends', family: 'is with family', walk: 'went for a walk', gym: 'is exercising', nap: 'is resting', stretch: 'is stretching', prayer: 'is praying', bible: 'is reading the Bible', social: 'is on social media', youtube: 'is watching YouTube', fun: 'is taking some time off', work: 'is working', travel: 'is travelling', shop: 'went shopping', personal: 'is busy for a while' };
const T = () => iso(new Date()), attempt = (f, d) => { try { return f() } catch { return d } };
let L = null, draft = '', msg = '', due = local.get('our-due', 0), wait;

// ---------- what she is told ----------
function status() {
  const r = running(), hide = new Set(conf().hide), open = k => !hide.has(k), last = entries().at(-1); let key, since, now, item = null;
  if (r) {
    const a = actOf(r.kind), back = !isPause(r) && runBase(r) > 6e4; key = r.id; since = r.s;
    now = open(r.kind) ? { n: a.n, ic: a.k, g: a.g, s: new Date(r.s).toISOString() } : { p: 1, s: new Date(r.s).toISOString() };
    if (open(r.kind)) item = { say: back ? `is back to ${a.n.toLowerCase()}` : SAY[r.kind] || `: ${a.n}`, icon: a.k };
  } else if (last) {
    const a = actOf(last.kind); key = 'stop:' + last.id; since = last.e; now = { n: 'Between things', ic: 'none', s: new Date(last.e).toISOString() };
    if (open(last.kind)) item = { say: `finished ${a.n.toLowerCase()}`, icon: a.k };
  } else return null;
  const S = attempt(study), all = attempt(() => dayTotals(T()).g.study || 0, 0), live = r && actOf(r.kind).g === 'study' ? Math.min(all, (Date.now() - Math.max(r.s, +from(T()))) / 6e4) : 0;
  const day = { d: T(), m: Math.round(all - live), run: live ? new Date(Math.max(r.s, +from(T()))).toISOString() : null, log: dayItems(T()).filter(x => !x.sleep && x.b - x.a >= 1).slice(-60).map(x => open(x.kind) ? { t: +from(T()) + x.a * 6e4, e: x.run ? 0 : +from(T()) + x.b * 6e4, n: actOf(x.kind).n, g: actOf(x.kind).g } : { t: +from(T()) + x.a * 6e4, e: x.run ? 0 : +from(T()) + x.b * 6e4, n: 'Private', g: 'gap' }) };
  if (S) { const x = S.L.at(-1), logged = S.L.filter(c => c[0] === T()).length, sat = attempt(() => sittings(+from(T())).filter(q => q.kind === 'class' && !q.live && q.mins >= 20).length, 0); Object.assign(day, { c: Math.max(logged, sat), cg: S.G.classes, w: [Math.round(S.p7 * 7), Math.round(S.G.classes * 7)], pre: S.G.pre }); if (x) day.topic = String(x[4] || x[3]).slice(0, 120); if (attempt(() => Q.length, 0)) { day.st = streak(); const c = currentMod(S), n = c && attempt(() => nextTopic(c.code)); if (n?.n) day.next = String(n.n).slice(0, 120) } }
  return { key, since, now, day, item };
}
async function tell() {
  clearTimeout(wait); if (!uid || !L || L.problem === 'setup') return; const mark_ = due;
  await flush(); const s = status(); if (!s) return;
  const { data, error } = await sb.rpc('our_tell', { p_key: s.key, p_since: new Date(s.since).toISOString(), p_now: s.now, p_day: s.day, p_force: !!due && Date.now() - due < 12e4, p_item: s.item }).then(x => x, error => ({ error }));
  if (error) { if (due) wait = setTimeout(tell, 20000); return } if (due === mark_) { due = 0; local.set('our-due', 0) } if (data === 'told') L.look();
}
// Three seconds to correct a wrong tap, then it is told.
const mark = () => { due = Date.now(); local.set('our-due', due); clearTimeout(wait); wait = setTimeout(tell, 3000) };
{ const q0 = queue; queue = (...a) => { const r = q0(...a); if (a[0] === 'activities' || a[0] === 'classes') mark(); return r } }

// ---------- the page ----------
const them = () => L?.seen?.them, hers = () => { const d = them()?.day; return d?.d === T() ? d.log || [] : [] };
const TONES = ['#ff9dba', '#ffd2df', '#e8c3ff', '#ffb0c8', '#ffc9a8', '#f3b6e6'], tone = n => n === 'Private' ? '#8a747b' : TONES[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
const cards = () => { const C = conf(), r = running(), h = them(), last = entries().at(-1), a = r && actOf(r.kind), par = r && pauseOf(r), hid = r && C.hide.includes(r.kind); return OUR.card({ name: 'You', tone: 'me', now: r ? { n: par ? `${actOf(par).n} paused` : a.n, ic: a.k, s: new Date(r.s).toISOString() } : last ? { n: 'Between things', ic: 'none', s: new Date(last.e).toISOString() } : null, foot: (par ? `Because of ${esc(a.n.toLowerCase())}<br><button class="on-back" data-aret>Back to ${esc(actOf(par).n.toLowerCase())}</button><br>` : '') + (!r && !last ? '' : L?.seen?.paused ? 'You have paused sharing' : hid ? `${esc(C.her)} sees only “Private right now”` : `${esc(C.her)} can see this`) }) + OUR.card({ name: C.her, tone: 'her', now: h?.now, paused: h?.paused }) };
const net = () => L?.problem === 'offline' ? `<p class="on-net">No internet. ${L.okAt ? `Last news at ${OUR.at(L.okAt)}.` : 'This is the last known news.'}</p>` : '';
const mine = () => dayItems(T()).filter(x => !x.sleep).map(x => ({ t: +from(T()) + x.a * 6e4, e: x.run ? 0 : +from(T()) + x.b * 6e4, n: actOf(x.kind).n, c: GC[actOf(x.kind).g] || GC.other }));
const both = () => OUR.strips({ n: 'You', l: mine() }, { n: conf().her, l: hers().map(x => ({ ...x, c: tone(x.n) })) });
const list = () => [...hers()].reverse().slice(0, 12).map(x => `<div class="on-row"><span>${OUR.at(x.t)}</span><b>${esc(x.n)}</b></div>`).join('') || '<p class="on-none">Nothing yet today.</p>';
const ref = () => new URL(window.SUPABASE_URL).hostname.split('.')[0], herLink = () => new URL('our.html', location.href).href.split(/[?#]/)[0], copyBtn = v => `<button class="btn" data-ocopy="${esc(v)}">Copy</button>`, sup = (p, t) => `<a class="btn a-link" target="_blank" rel="noopener" href="https://supabase.com/dashboard/project/${ref()}/${p}">${t}</a>`;
const pushSteps = `<h3>Notifications on her phone</h3><ol class="plain"><li>${sup('functions/new', 'Open Functions')} If it asks how, choose <b>Via Editor</b>.</li><li>Delete the sample text, then paste this: <button class="btn" data-ofile="our-push.txt">Copy the sender</button></li><li>Name it exactly ${copyBtn('our-push')} <code>our-push</code> and press <b>Deploy</b>.</li></ol>`;
const setup = () => `<div class="panel setup on-setup"><h2>Three steps to connect her phone</h2><ol class="plain"><li><b>Her login.</b> ${sup('auth/users', 'Open Users')} Press <b>Add user</b>, then <b>Create new user</b>. Email: <code>our@tarun-os.invalid</code> ${copyBtn('our@tarun-os.invalid')} Let her type a passcode of her own, and keep <b>Auto confirm user</b> ticked.</li><li><b>The storage.</b> <button class="btn go" data-ofile="our-setup.txt">Copy the text</button> ${sup('sql/new', 'Open Supabase')} Paste it, press <b>Run</b>, and wait for “Our Day is ready”.</li><li>Come back and press <button class="btn" data-ocheck>Check again</button></li></ol><p class="small" id="our-msg" role="status">${esc(msg)}</p>${pushSteps}</div>`;
function body() {
  const C = conf(); if (L?.problem === 'setup') return `<div class="on-page"><div class="on-head"><h1>${esc(C.app)}</h1></div>${setup()}</div>`;
  return `<div class="on-page"><div class="on-head"><h1>${esc(C.app)}</h1><button class="on-set" data-oset>${icon('gear', 20)}Names and settings</button></div><div id="on-net">${net()}</div><div id="on-cards" class="on-cards">${cards()}</div>
    <div class="on-tiles" role="group" aria-label="What you are doing">${often(7).map(tile).join('')}<button class="a-tile" data-astop ${running() ? '' : 'disabled'}>${icon('none', 26)}<span>Stop</span></button></div>
    <div class="on-two"><section><h2>Tell ${esc(C.her)} something</h2><form id="our-form" class="on-form"><input id="our-t" maxlength="300" autocomplete="off" aria-label="Message to ${esc(C.her)}" placeholder="I’m going to the supermarket" value="${esc(draft)}"><button class="btn go">Send</button></form><div class="on-quick">${C.quick.map(q => `<button data-osay="${esc(q)}">${esc(q)}</button>`).join('')}</div><div id="on-talk" class="on-talk">${OUR.talk(L || { seen: null, waiting: [] }, C.me, C.her)}</div></section>
    <section><h2>Your two days, side by side</h2><div id="on-both">${both()}</div><h2 class="on-gap">${esc(C.her)}’s day so far</h2><div id="on-list">${list()}</div></section></div></div>`;
}
function parts() {                                                                                 // only what changed, so nothing you are typing is lost
  if (!document.querySelector('.on-page')) return; const was = !!document.querySelector('.on-setup'); if (was !== (L.problem === 'setup')) return window.refreshUI?.();
  if (was) return; for (const [i, f] of [['on-net', net], ['on-cards', cards], ['on-both', both], ['on-list', list], ['on-talk', () => OUR.talk(L, conf().me, conf().her)]]) { const e = $(i), h = f(); if (e && e.dataset.h !== h) { e.innerHTML = h; e.dataset.h = h } }
}
window.ourPage = body; if (typeof VIEW !== 'undefined') VIEW.our = body; window.ourName = () => conf().app;

// ---------- names and settings ----------
function settings() {
  const C = conf(), H = here(), pick = (n, l, v, o) => `<label class="pick"><span>${l}</span><select name="${n}">${o.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`, on = L?.seen?.paused;
  sheet(`<form class="form"><h2 class="full">Names and settings</h2>${inField('her', 'Her name here', 'text', C.her, 'maxlength="30" required')}${inField('me', 'Your name on her phone', 'text', C.me, 'maxlength="30" required')}${inField('app', 'Name of this page', 'text', C.app, 'maxlength="20" required')}${pick('sound', 'Sound on this device', H.sound, [['all', 'For everything'], ['msg', 'Only for messages'], ['off', 'No sound']])}${pick('corner', 'On a laptop, messages come in', H.corner, [['br', 'The bottom right corner'], ['tr', 'The top right corner']])}
    <label class="pick full"><span>Quick messages, one on each line</span><textarea name="quick" rows="4" maxlength="600">${esc(C.quick.join('\n'))}</textarea></label><div class="full"><p class="small soft">What she can see. Anything you untick shows only as “Private right now”.</p><div class="a-kinds">${actAll().map(a => `<label class="check"><input type="checkbox" name="open" value="${esc(a.k)}" ${C.hide.includes(a.k) ? '' : 'checked'}>${esc(a.n)}</label>`).join('')}</div></div>
    <div class="full on-links"><p><b>Her page:</b> <code>${esc(herLink())}</code></p>${copyBtn(herLink())}<button type="button" class="btn" data-opause="${on ? '' : 1}">${on ? 'Share again' : 'Pause sharing'}</button><p class="small soft">${them()?.push ? 'Notifications are on for her phone.' : 'She has not turned on phone notifications yet.'}</p><details><summary>Set up phone notifications</summary>${pushSteps}</details></div><p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => {
    const v = n => f[n].value.trim(); if (!v('her') || !v('me') || !v('app')) return 'Please fill in the three names.'; const open = new Set([...f.querySelectorAll('[name=open]:checked')].map(i => i.value));
    local.set('our-here', { sound: f.sound.value, corner: f.corner.value }); setKv('our', { her: v('her'), me: v('me'), app: v('app'), hide: actAll().map(a => a.k).filter(k => !open.has(k)), quick: f.quick.value.split('\n').map(s => s.trim().slice(0, 120)).filter(Boolean).slice(0, 8) }).then(() => { names(); mark(); relabel(); window.refreshUI?.() });
  });
}
const names = () => sb.rpc('our_set', { p_call: conf().her, p_me: conf().me }).then(() => L.look(), () => {});
const relabel = () => { const b = document.querySelector('#subtabs [data-go=our]'); if (b) b.textContent = conf().app };
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('oset' in d) settings();
  if (d.osay) { navigator.vibrate?.(20); L.say(d.osay); b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 1500); parts() }
  if (d.ocopy) navigator.clipboard.writeText(d.ocopy).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy' }, 1500) }, () => { b.textContent = 'Press and hold the text' });
  if (d.ofile) { const t = b.textContent; try { const r = await fetch(d.ofile, { cache: 'no-cache' }); if (!r.ok) throw 0; await navigator.clipboard.writeText(await r.text()); b.textContent = 'Copied' } catch { b.textContent = 'Could not copy. Try on your computer' } setTimeout(() => { b.textContent = t }, 2500) }
  if ('ocheck' in d) { const m = $('our-msg'); m.textContent = 'Checking…'; await L.look(); if (L.problem === 'setup') m.textContent = 'Not ready yet. Check that Supabase showed “Our Day is ready”.'; else { names(); mark(); window.refreshUI?.() } }
  if ('opause' in d) { b.disabled = true; const { error } = await sb.rpc('our_set', { p_paused: !!d.opause }); if (error) { b.disabled = false; b.textContent = 'No internet. Try again'; return } $('sheet')?.close(); if (!d.opause) { due = 0; await tell() } await L.look(); window.refreshUI?.() }
});
document.addEventListener('input', e => { if (e.target.id === 'our-t') draft = e.target.value });
document.addEventListener('submit', e => { if (e.target.id !== 'our-form') return; e.preventDefault(); e.stopPropagation(); if (L.say($('our-t').value)) { draft = $('our-t').value = ''; parts() } }, true);

// ---------- starting ----------
const begin = setInterval(() => {
  if (!uid) return; clearInterval(begin);
  L = window.OURL = OUR.link({ sb, key: 'tarun-os-our-' + uid, every: window.BOX ? 6000 : 8000, onLook: (a, p) => { parts(); relabel(); if (!p && a && !a.call && state.settings.length) names() },
    onItem: i => { const C = conf(), H = here(); if (H.sound === 'all' || (H.sound === 'msg' && i.kind === 'msg')) OUR.ring(i.kind); if (window.BOX) navigator.vibrate?.(i.kind === 'msg' ? [120, 80, 120] : 60); OUR.note({ ...i, name: C.her, corner: H.corner, tap: () => window.ourOpen ? window.ourOpen() : typeof show === 'function' ? show('our') : location.assign('./#our') }) } });
  L.start(); setTimeout(tell, 6000); setInterval(() => { if (!document.hidden) tell() }, 4 * 6e4);
}, 500);
})();
