// Our Day, the part both people use: icons, messages in the corner, the sound, and keeping the two screens in step.
(() => {
const X = {
  shirt: '<path d="M8 4L3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>', desk: '<path d="M5 5h14v10H5zM2.500 19h19"/>', meet: '<circle cx="9" cy="8" r="3"/><path d="M3.500 19c0-3.500 2.500-5 5.500-5s5.500 1.500 5.500 5M16 6a2.500 2.500 0 0 1 0 5M17 14c2.300.300 3.500 2 3.500 5"/>',
  phone: '<path d="M6 3h3l1.500 5-2 1.500a12 12 0 0 0 6 6l1.500-2 5 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4 5.200 2 2 0 0 1 6 3z"/>', out: '<path d="M3 12h11M10 8l4 4-4 4M17 4h4v16h-4"/>', home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-5h4v5"/>',
  heart: '<path d="M12 20C5 15.500 3.500 12 3.500 9a4.500 4.500 0 0 1 8.500-2 4.500 4.500 0 0 1 8.500 2c0 3-1.500 6.500-8.500 11z"/>', msg: '<path d="M4 5h16v11H11l-4.500 4V16H4z"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', none: '<circle cx="12" cy="12" r="8.500"/><path d="M8 12h8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>', star: '<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9z"/>'
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const icon = (k, n = 24) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Object.hasOwn?.(X, k) || X.hasOwnProperty(k) ? X[k] : typeof ICO !== 'undefined' && ICO.hasOwnProperty(k) ? ICO[k] : X.star}</svg>`;
const at = t => { const d = new Date(t), h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` };
const long = ms => { const m = Math.max(0, Math.floor(ms / 6e4)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + m % 60 + 'm' : '') };
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

// ---------- the sound. Browsers allow it only after the first tap on the page ----------
let ac; const wake = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume() } catch {} };
addEventListener('pointerdown', wake, { passive: true }); addEventListener('keydown', wake);
function ring(kind) {
  if (!ac || ac.state !== 'running') return false;
  (kind === 'msg' ? [784, 988, 1319] : [660, 880]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .16; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .6) }); return true;
}

// ---------- the message that slides in, above whatever page is open ----------
let box; const KEEP = { act: 8000, msg: 30000 };
function note({ id, name, say, icon: ic, kind, at: t, tone = 'her', corner = 'br', tap }) {
  if (!box) { box = document.createElement('div'); box.id = 'our-notes'; box.setAttribute('role', 'status'); document.body.append(box); if ('popover' in HTMLElement.prototype) box.popover = 'manual' }
  box.dataset.corner = corner; const e = document.createElement('div'); e.className = `on-note on-${tone}` + (kind === 'msg' ? ' on-msg' : ''); const late = Date.now() - Date.parse(t) > 9e4;
  e.innerHTML = `<button class="on-main">${icon(kind === 'msg' ? 'msg' : ic, 30)}<span><b>${kind === 'msg' ? esc(name) : esc(name + (say[0] === ':' ? '' : ' ') + say)}</b>${kind === 'msg' ? `<span>${esc(say)}</span>` : ''}<small>${late ? at(t) : 'Just now'}</small></span></button><button class="on-x" aria-label="Close this message">×</button>`;
  const shut = () => { e.remove(); if (!box.children.length && box.popover) try { box.hidePopover() } catch {} };
  e.querySelector('.on-x').onclick = shut; e.querySelector('.on-main').onclick = () => { shut(); tap?.() };
  box.prepend(e); while (box.children.length > 3) box.lastChild.remove();
  if (box.popover) try { box.hidePopover() } catch {} if (box.popover) try { box.showPopover() } catch {}                          // again, so that it also lies above an open window
  let leftMs = KEEP[kind] || 8000; const t_ = setInterval(() => { if (!e.isConnected) return clearInterval(t_); if (!document.hidden && (leftMs -= 500) <= 0) { clearInterval(t_); shut() } }, 500);          // the time runs only while you can see it
}

// ---------- keeping in step: one small question every few seconds ----------
// o: { sb, key, every, onLook(answer, problem), onItem(item) }
function link(o) {
  const mem = { get: k => { try { return JSON.parse(localStorage.getItem(o.key + k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(o.key + k, JSON.stringify(v)) } catch {} } };
  let last = mem.get('-last'), busy = false, again = false, timer, noPush = 0, look_ = mem.get('-look'), okAt = 0, queue = mem.get('-say') || [];
  async function sendWaiting() { while (queue.length) { const { error, data } = await o.sb.rpc('our_say', { p_text: queue[0].t, p_token: queue[0].k }); if (error || data === 'not linked') return; queue.shift(); mem.set('-say', queue) } }
  async function look() {
    if (busy) { again = true; return } busy = true; clearTimeout(timer);
    try {
      await sendWaiting(); const { data, error } = await o.sb.rpc('our_look', { p_after: last ?? 9e15 });
      if (error) { L.problem = /PGRST202|42883/.test(error.code || '') || /schema cache/i.test(error.message || '') ? 'setup' : 'offline'; o.onLook?.(look_, L.problem) }
      else {
        L.problem = data.linked ? '' : 'setup'; if (data.linked) { okAt = Date.now(); look_ = data; mem.set('-look', { ...data, items: [] }); const items = last == null ? [] : data.items; last = Math.max(last || 0, data.last); mem.set('-last', last); for (const i of items) if (i.kind === 'msg' || Date.parse(data.time) - Date.parse(i.at) < 3 * 6e4) o.onItem?.(i) }
        o.onLook?.(look_, L.problem); if (data.due && Date.now() > noPush) { const r = await L.push(); if (!r) noPush = Date.now() + 10 * 6e4 }
      }
    } catch { L.problem = 'offline'; o.onLook?.(look_, L.problem) }
    busy = false; if (again) { again = false; return look() } timer = setTimeout(look, document.hidden ? 20000 : o.every || 7000);
  }
  const L = {
    problem: '', look, get seen() { return look_ }, get okAt() { return okAt }, get waiting() { return queue },
    say(t) { t = String(t || '').trim().slice(0, 300); if (!t) return false; queue.push({ t, k: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), at: new Date().toISOString() }); mem.set('-say', queue); look(); return true },
    async push() { try { const { data, error } = await o.sb.functions.invoke('our-push', { body: {} }); return error ? null : data } catch { return null } },
    start() { look(); document.addEventListener('visibilitychange', () => { if (!document.hidden) look() }); addEventListener('online', look) }, stop() { clearTimeout(timer); last = look_ = null; queue = [] }
  }; return L;
}

// ---------- pieces drawn on both sides ----------
function card({ name, now, tone, paused, foot = '' }) {
  const p = paused || now?.p, s = now?.s ? Date.parse(now.s) : 0, old = s && Date.now() - s > 5 * 36e5;
  const title = paused ? 'Sharing is paused' : now?.p ? 'Private right now' : now?.n || 'Nothing shared yet';
  return `<section class="on-card on-${tone} ${p || !now?.n ? 'on-off' : ''}"><div class="on-t">${icon(p ? 'lock' : now?.n ? now.ic : 'none', 32)}<span><small>${esc(name)}</small><b>${esc(title)}</b></span></div><p class="on-big" ${s && !p ? `data-ourt="${s}"` : ''}>${s && !p ? long(Date.now() - s) : '–'}</p><p class="on-foot">${s && !p ? `Since ${at(s)}${old ? '. No new tap after that' : ''}` : p ? 'Comes back when it is shared again' : 'Waiting for the first tap'}${foot ? `<br>${foot}` : ''}</p></section>`;
}
setInterval(() => document.querySelectorAll('[data-ourt]').forEach(e => { const t = long(Date.now() - e.dataset.ourt); if (e.textContent !== t) e.textContent = t }), 5000);
// One day as a line. l: [{ t, e, n, c }] with times in ms; a missing end means "until the next one, or now".
function strip(name, l, lo, hi) {
  const W = hi - lo, out = l.map((x, i) => ({ ...x, e: Math.min(hi, x.e || l[i + 1]?.t || Date.now()), t: Math.max(lo, x.t) })).filter(x => x.e > x.t);
  return `<div class="on-strip"><span>${esc(name)}</span><div role="img" aria-label="${esc(name)}: ${esc(out.map(x => `${x.n} from ${at(x.t)}`).join(', ') || 'nothing yet')}">${out.map(x => `<i style="left:${(x.t - lo) / W * 100}%;width:calc(${(x.e - x.t) / W * 100}% - 1px);background:${x.c}" title="${esc(x.n)}, ${at(x.t)} to ${at(x.e)}">${(x.e - x.t) / W > .11 ? esc(x.n) : ''}</i>`).join('')}</div></div>`;
}
function strips(a, b) {
  const d = new Date(); d.setHours(0, 0, 0, 0); const all = [...a.l, ...b.l], lo = Math.min(+d + 6 * 36e5, ...all.map(x => x.t).filter(t => t >= +d)), now = Date.now(), hi = Math.max(now, lo + 6 * 36e5); let h = ''; const step = hi - lo > 11 * 36e5 ? 3 : 2;
  for (let t = Math.ceil(lo / 36e5) * 36e5; t < hi; t += 36e5) { const H = new Date(t).getHours(); if (H % step === 0 && (hi - t) / (hi - lo) > .04) h += `<em style="left:${(t - lo) / (hi - lo) * 100}%">${H % 12 || 12} ${H < 12 ? 'am' : 'pm'}</em>` }
  return strip(a.n, a.l, lo, hi) + strip(b.n, b.l, lo, hi) + `<div class="on-hours" aria-hidden="true">${h}</div>`;
}
const talk = (L, me, you) => { const l = [...(L.seen?.msgs || []).map(m => ({ ...m })), ...L.waiting.map(w => ({ say: w.t, at: w.at, mine: true, wait: 1 }))].slice(-8); return l.length ? l.map(m => { const d = new Date(m.at), same = ymd(d) === ymd(new Date()); return `<div class="on-m ${m.mine ? 'mine' : ''}"><p>${esc(m.say)}</p><small>${m.wait ? 'Waiting for internet' : `${m.mine ? 'You' : esc(you)}, ${same ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', '}${at(d)}`}</small></div>` }).join('') : '<p class="on-none">Messages you send each other appear here.</p>' };
window.OUR = { esc, icon, at, long, ymd, ring, note, link, card, strips, talk, icons: X };
})();
