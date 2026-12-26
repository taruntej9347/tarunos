// My Day: what you are doing now, and what the day looked like. Used by the website, the phone screen (day.html) and the Sleep screen.
const GROUPS_A = [['study', 'Study'], ['home', 'Home'], ['people', 'People'], ['health', 'Health'], ['faith', 'Faith'], ['phone', 'Phone'], ['other', 'Other']];
const ACT0 = [['class', 'Class', 'study'], ['self', 'Self-study', 'study'], ['revise', 'Revision', 'study'], ['quiz', 'Quiz', 'study'], ['answer', 'Answer writing', 'study'], ['news', 'Newspaper', 'study'],
  ['cook', 'Cooking', 'home'], ['eat', 'Eating', 'home'], ['clean', 'Cleaning room', 'home'], ['laundry', 'Laundry', 'home'], ['bath', 'Bath and ready', 'home'],
  ['parents', 'Call parents', 'people'], ['friends', 'Friends', 'people'], ['family', 'Family time', 'people'],
  ['walk', 'Walking', 'health'], ['gym', 'Exercise', 'health'], ['nap', 'Rest or nap', 'health'],
  ['prayer', 'Prayer and Bible', 'faith'],
  ['social', 'Social media', 'phone'], ['youtube', 'YouTube', 'phone'], ['fun', 'Entertainment', 'phone'],
  ['work', 'Work', 'other'], ['travel', 'Travel', 'other'], ['shop', 'Shopping', 'other'], ['personal', 'Personal', 'other']];
const ICO = {
  class: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M10 8.500l4.500 2.500-4.500 2.500zM8 21h8"/>', self: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13"/>', revise: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v4h-4"/>', quiz: '<circle cx="12" cy="12" r="8.500"/><path d="M8 12.500l2.700 2.700L16 9.500"/>', answer: '<path d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19z"/>', news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 9h6M7.500 13h6"/>',
  cook: '<path d="M5 11h14v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM3 11h18M9 8c-1-1.500 1-2.500 0-4M14 8c-1-1.500 1-2.500 0-4"/>', eat: '<path d="M7 3v7M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M7 10v11M17 21v-7M17 14c-2 0-3-2-3-5.500S15 3 17 3z"/>', clean: '<path d="M14 3l-3 9M7 12h9l2 8H5zM9 20v-3M13 20v-3"/>', laundry: '<rect x="5" y="3" width="14" height="18" rx="2.500"/><circle cx="12" cy="13" r="4"/><path d="M8.500 6.500h2"/>', bath: '<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2.500 2.500 0 0 1 5 0M7 19v2M17 19v2"/>',
  parents: '<path d="M6 3h3l1.500 5-2 1.500a12 12 0 0 0 6 6l1.500-2 5 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4 5.200 2 2 0 0 1 6 3z"/>', friends: '<circle cx="9" cy="8" r="3.200"/><circle cx="17" cy="9.500" r="2.300"/><path d="M3.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M16.500 14.200c2.500.2 4 1.900 4 4.300"/>', family: '<path d="M4 11l8-7 8 7v9H4zM12 17.500c-2.500-1.700-3.300-2.700-3.300-3.900a1.700 1.700 0 0 1 3.300-.6 1.700 1.700 0 0 1 3.300.6c0 1.200-.8 2.200-3.300 3.900z"/>',
  walk: '<circle cx="13" cy="4.500" r="1.800"/><path d="M12.500 8.500L9 11v3.500M12.500 8.500l1.500 5-3 3-2 4.500M14 13.500l2.500 3 .5 4.500M13 9.500l2 2.500 3 .5"/>', gym: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>', nap: '<path d="M3 18v-9M3 15h18v3M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="12" r="1.600"/>', sleep: '<path d="M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z"/>',
  prayer: '<path d="M12 3v18M7 8h10"/>', social: '<path d="M4 5h16v11H11l-4.500 4V16H4z"/>', youtube: '<rect x="3" y="6" width="18" height="12" rx="3.500"/><path d="M10.500 9.500l4 2.500-4 2.500z"/>', fun: '<path d="M8 8h8a5 5 0 0 1 4.500 7l-1 2c-.8 1.500-2.800 1.200-3.500 0l-.8-1.500H8.800L8 17c-.7 1.200-2.700 1.500-3.500 0l-1-2A5 5 0 0 1 8 8zM8 10.500v3M6.500 12h3M16 12h.01"/>',
  work: '<rect x="3.500" y="7.500" width="17" height="12" rx="2"/><path d="M9 7.500V5h6v2.500M3.500 12.500h17"/>', travel: '<rect x="5" y="4" width="14" height="13" rx="2.500"/><path d="M5 11h14M8 20l1-3M16 20l-1-3M8.500 14h.01M15.500 14h.01"/>', shop: '<path d="M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1"/>', personal: '<circle cx="12" cy="8" r="3.700"/><path d="M5 20c0-4 3-6.500 7-6.500s7 2.500 7 6.500"/>', own: '<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9z"/>' };
const ico = (k, n = 22) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ICO.own}</svg>`;
// Your list: the ones above, minus hidden, plus your own.
const actSet = () => kv('act-kinds', { hide: [], own: [] });
const actAll = () => [...ACT0, ...(actSet().own || []).map(o => [o.k, o.n, o.g])].map(([k, n, g]) => ({ k, n, g }));
const actKinds = () => { const h = new Set(actSet().hide); return actAll().filter(a => !h.has(a.k)) };
const actOf = k => k === 'sleep' ? { k, n: 'Sleep', g: 'sleep' } : actAll().find(a => a.k === k) || { k, n: 'Other', g: 'other' };
const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');
const span = m => { m = Math.round(m); return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + m % 60 + 'm' : '') };

// ---------- entries. If an entry was never ended, the next one ends it ----------
function entries() {
  const l = state.activities.map(r => ({ ...r, s: Date.parse(r.start_at), e: r.end_at ? Date.parse(r.end_at) : 0 })).sort((a, b) => a.s - b.s || (a.id < b.id ? -1 : 1));
  l.forEach((x, i) => { if (!x.e) { if (l[i + 1]) x.e = l[i + 1].s; else x.run = true } }); return l;
}
const running = () => { const x = entries().at(-1); return x?.run ? x : null };
const clean = x => ({ id: x.id, kind: x.kind, also: x.also || '', start_at: x.start_at, end_at: x.end_at || null, note: x.note || '' });
async function endOpen(at) { for (const r of state.activities.filter(r => !r.end_at)) { const e = entries().find(x => x.id === r.id); await put('activities', { ...clean(r), end_at: new Date(Math.max(e.s, e.run ? at : e.e)).toISOString() }) } }
async function startAct(kind, at = Date.now()) { const r = running(); if (r?.kind === kind) return; await endOpen(at); await put('activities', { id: newId('a'), kind, also: '', start_at: new Date(at).toISOString(), end_at: null, note: '' }) }
const stopAct = (at = Date.now()) => endOpen(at);
// "I started 10 minutes ago": moves the start back, and the end of the one before with it.
async function earlier(mins) {
  const r = running(); if (!r) return; const l = entries(), p = l.at(-2), s = Math.max(r.s - mins * 6e4, p ? p.s + 6e4 : 0);
  if (p && p.e > s) await put('activities', { ...clean(p), end_at: new Date(s).toISOString() }); await put('activities', { ...clean(r), start_at: new Date(s).toISOString() });
}

// ---------- one day, in minutes from midnight ----------
function dayItems(k) {
  const d0 = from(k).getTime(), d1 = plus(from(k), 1).getTime(), t = Date.now(), min = x => (x - d0) / 6e4, end = min(d1), out = [];
  const H = Object.fromEntries(state.health.map(r => [r.day, r])), a = H[k], b = H[iso(plus(from(k), 1))], T = s => tm(s.slice(0, 5));
  if (a?.bed && a.wake) out.push({ kind: 'sleep', a: T(a.bed) < T(a.wake) ? T(a.bed) : 0, b: T(a.wake), sleep: 1 });
  if (b?.bed && T(b.bed) >= 720 && min(t) >= T(b.bed)) out.push({ kind: 'sleep', a: T(b.bed), b: 1440, sleep: 1 });
  for (const x of entries()) { const e = x.run ? Math.max(x.s, t) : x.e; if (x.s < d1 && e > d0 && e >= x.s) out.push({ id: x.id, kind: x.kind, also: x.also, note: x.note, run: x.run, a: Math.max(0, min(x.s)), b: Math.min(end, min(e)), x }) }
  return out.sort((p, q) => p.a - q.a);
}
function dayTotals(k) {
  const l = dayItems(k), g = {}, kinds = {}; let used = 0, at = 0;
  for (const x of l) { const m = x.b - x.a, G = actOf(x.kind).g; g[G] = (g[G] || 0) + m; kinds[x.kind] = (kinds[x.kind] || 0) + m; if (x.b > at) { used += x.b - Math.max(at, x.a); at = x.b } }
  const n = new Date(), gone = k === iso(n) ? n.getHours() * 60 + n.getMinutes() : k < iso(n) ? 1440 : 0;
  return { g, kinds, used, gap: Math.max(0, gone - used), logged: l.some(x => !x.sleep), l };
}

// ---------- the plan against what happened ----------
const DOES = { class: ['class', 'self'], quiz: ['quiz', 'answer'], revise: ['revise', 'self'], news: ['news'], gym: ['gym', 'walk'], pray: ['prayer'] };
function planCheck(k) {
  const n = new Date(), nowM = k === iso(n) ? n.getHours() * 60 + n.getMinutes() : k < iso(n) ? 9999 : -1, S = routine().filter(r => DOES[r.kind]).map(r => ({ name: r.name, kind: r.kind, a: tm(r.from), b: tm(r.to) || 1440, own: [], done: 0 }));
  // Each thing you did belongs to one slot: the one it overlaps most, or the nearest within 2 hours. A long class can also cover the next slot.
  for (const x of dayItems(k).filter(x => !x.sleep)) {
    const fit = S.filter(s => DOES[s.kind].includes(x.kind)).map(s => [s, Math.min(x.b, s.b) - Math.max(x.a, s.a)]).filter(f => f[1] > -120); if (!fit.length) continue;
    for (const [s, o] of fit) if (o > 0) s.done += o; const best = fit.sort((p, q) => q[1] - p[1])[0]; best[0].own.push(x); if (best[1] <= 0) best[0].done += x.b - x.a;
  }
  return S.map(s => {
    const x = s.own.sort((p, q) => p.a - q.a)[0], late = x ? Math.round(x.a - s.a) : 0;
    const st = x ? late > 10 ? ['late', `Started ${span(late)} late`] : late < -10 ? ['ok', `Started ${span(-late)} early`] : ['ok', 'On time'] : s.done >= (s.b - s.a) * .7 ? ['ok', 'Covered'] : s.done >= 10 ? ['late', 'Partly done'] : nowM < s.a ? ['', 'Coming up'] : nowM < s.b ? ['', 'Now, not started'] : ['miss', 'Not logged'];
    return { ...s, start: x?.a, st };
  });
}
// ---------- a timetable from your real days: for each half hour, what you do most often ----------
const PLAN_KIND = { class: 'class', self: 'revise', revise: 'revise', quiz: 'quiz', answer: 'quiz', news: 'news', walk: 'gym', gym: 'gym', prayer: 'pray', eat: 'break', cook: 'break', nap: 'break' };
function realRoutine() {
  const days = Array.from({ length: 14 }, (_, i) => iso(plus(new Date(), -i - 1))).map(k => ({ k, t: dayTotals(k) })).filter(x => x.t.logged && x.t.used >= 480); if (days.length < 7) return { days: days.length, slots: [] };
  const at = Array.from({ length: 48 }, (_, i) => { const c = {}; for (const { t } of days) { const best = {}; for (const x of t.l) { const o = Math.min(x.b, i * 30 + 30) - Math.max(x.a, i * 30); if (o > 0) best[x.kind] = (best[x.kind] || 0) + o } const w = Object.entries(best).sort((a, b) => b[1] - a[1])[0]; if (w && w[1] >= 12) c[w[0]] = (c[w[0]] || 0) + 1 } const w = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return w && w[1] >= days.length * .4 ? w[0] : '' }), slots = [];
  at.forEach((k, i) => { const l = slots.at(-1); if (!k || k === 'sleep') return; if (l && l.k === k && l.b === i * 30) l.b += 30; else slots.push({ k, a: i * 30, b: i * 30 + 30 }) });
  return { days: days.length, slots };
}

// ---------- the small window used to add or change something ----------
function sheet(html, submit) {
  let d = $('sheet'); if (!d) { d = document.createElement('dialog'); d.id = 'sheet'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-shut]')) d.close() }) }
  d.innerHTML = html; const f = d.querySelector('form'); if (f) f.onsubmit = e => { e.preventDefault(); const r = submit(f); if (typeof r === 'string') { d.querySelector('.err').textContent = r; return } d.close() }; if (!d.open) d.showModal(); d.scrollTop = 0; return d;
}
const inField = (n, l, type, v, more = '') => `<label class="pick"><span>${l}</span><input name="${n}" type="${type}" value="${esc(v ?? '')}" ${more}></label>`;
const actOptions = (v, none) => (none ? `<option value="">${none}</option>` : '') + GROUPS_A.map(([g, n]) => `<optgroup label="${n}">${actAll().filter(a => a.g === g).map(a => `<option value="${esc(a.k)}" ${a.k === v ? 'selected' : ''}>${esc(a.n)}</option>`).join('')}</optgroup>`).join('');
function editAct(id, after, preset = {}) {
  const x = id && entries().find(e => e.id === id), L = t => { const d = new Date(t); return iso(d) + 'T' + hhmm(d.getHours() * 60 + d.getMinutes()) }, s = x ? L(x.s) : preset.s, e = x ? (x.run ? '' : L(x.e)) : preset.e;
  const d = sheet(`<form class="form"><h2 class="full">${x ? 'Change this activity' : 'Add an activity'}</h2><label class="pick full"><span>What</span><select name="kind" required>${actOptions(x?.kind || preset.kind || 'class')}</select></label>${inField('s', 'Started', 'datetime-local', s, `required max="${L(Date.now())}"`)}${inField('e', x?.run ? 'Ended (empty if still going)' : 'Ended', 'datetime-local', e, x?.run ? '' : 'required')}<label class="pick full"><span>Also doing (optional)</span><select name="also">${actOptions(x?.also, 'Nothing else')}</select></label><label class="pick full"><span>Note (optional)</span><input name="note" value="${esc(x?.note || '')}" maxlength="200"></label><p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button>${x ? '<button type="button" class="btn" id="act-del">Delete</button>' : ''}</div></form>`, f => {
    const a = new Date(f.s.value).getTime(), b = f.e.value ? new Date(f.e.value).getTime() : 0; if (b && b <= a) return 'The end must be after the start.'; if (b > Date.now() + 6e4) return 'The end is in the future.'; if (b && b - a > 24 * 36e5) return 'That is longer than a day. Please check the dates.';
    if (a > Date.now()) return 'The start is in the future.'; const hitS = entries().find(o => o.id !== id && a < (o.run ? Date.now() : o.e) - 6e4 && (b || Date.now()) > o.s + 6e4); if (hitS) return `This overlaps ${actOf(hitS.kind).n}, ${clock12(tm(L(hitS.s).slice(11)))} to ${hitS.run ? 'now' : clock12(tm(L(hitS.e).slice(11)))}. Change the times, or add it there as "Also doing".`;
    put('activities', { id: id || newId('a'), kind: f.kind.value, also: f.also.value === f.kind.value ? '' : f.also.value, start_at: new Date(a).toISOString(), end_at: b ? new Date(b).toISOString() : null, note: f.note.value.trim() }).then(after);
  });
  const del_ = $('act-del'); if (del_) del_.onclick = () => { if (del_.dataset.sure) { del('activities', { id }).then(after); d.close() } else { del_.dataset.sure = 1; del_.textContent = 'Tap again to delete' } };
}
function editKinds(after) {
  const S = actSet(), hide = new Set(S.hide);
  sheet(`<form class="form"><h2 class="full">Your activities</h2><p class="full soft small">Untick what you never use. Past entries stay.</p><div class="full a-kinds">${actAll().map(a => `<label class="check"><input type="checkbox" name="show" value="${esc(a.k)}" ${hide.has(a.k) ? '' : 'checked'}>${esc(a.n)}</label>`).join('')}</div>${inField('own', 'Add your own', 'text', '', 'maxlength="24" placeholder="For example: Tuition"')}<label class="pick"><span>Group</span><select name="g">${GROUPS_A.map(([g, n]) => `<option value="${g}">${n}</option>`).join('')}</select></label><p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => {
    const n = f.own.value.trim(); if (n && actAll().some(a => a.n.toLowerCase() === n.toLowerCase())) return `You already have ${n}.`; const on = new Set([...f.querySelectorAll('[name=show]:checked')].map(i => i.value));
    setKv('act-kinds', { hide: actAll().filter(a => !on.has(a.k)).map(a => a.k), own: [...(S.own || []), ...(n ? [{ k: newId('k'), n, g: f.g.value }] : [])] }).then(after);
  });
}
// ---------- shown until the database step has been run ----------
const setupCard = () => `<div class="panel setup"><h2>One database step is needed</h2><p>My Day and Money need two new tables. Until then, what you log stays only on this device.</p><ol class="plain"><li>Press <b>Copy the text</b>.</li><li>Press <b>Open Supabase</b>. Paste it into the empty box and press <b>Run</b>.</li><li>When it says "My Day and Money are ready", come back and press <b>Check again</b>.</li></ol><div class="row"><button class="btn go" data-setup="copy">Copy the text</button><a class="btn a-link" target="_blank" rel="noopener" href="https://supabase.com/dashboard/project/${new URL(window.SUPABASE_URL).hostname.split('.')[0]}/sql/new">Open Supabase</a><button class="btn" data-setup="check">Check again</button></div><p class="small" id="setup-msg" role="status"></p></div>`;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-setup]'); if (!b) return; const m = $('setup-msg');
  if (b.dataset.setup === 'copy') { try { await navigator.clipboard.writeText(SETUP_SQL); m.textContent = 'Copied. Now open Supabase and paste it.' } catch { sheet(`<h2>Copy this text</h2><textarea id="sql-t" rows="12" readonly style="width:100%">${esc(SETUP_SQL)}</textarea><button class="btn" data-shut>Close</button>`); $('sql-t').select() } }
  else { m.textContent = 'Checking…'; try { await loadNewer(); if (needsSetup) m.textContent = 'Not ready yet. Check that Supabase showed "My Day and Money are ready".'; else { await flush(); window.afterSetup?.() } } catch (x) { m.textContent = 'Could not check: ' + x.message } }
});
const SETUP_SQL = `-- Tarun OS: storage for My Day and Money. Safe to run again: nothing is deleted.
create table if not exists public.activities (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  kind text not null,                          -- class, cook, parents, walk ...
  also text not null default '',               -- a second thing done at the same time
  start_at timestamptz not null,
  end_at timestamptz,                          -- empty while it is running
  note text not null default '',
  primary key (user_id, id),
  check (end_at is null or end_at >= start_at)
);
create index if not exists activities_by_time on public.activities (user_id, start_at);

create table if not exists public.money (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  day date not null,
  type text not null check (type in ('expense','income','transfer','lend','borrow')),
  amount numeric(14,2) not null check (amount > 0),
  category text not null default '',
  account text not null default '',
  to_account text not null default '',         -- for transfers
  person text not null default '',             -- for money lent or borrowed
  note text not null default '',
  added_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists money_by_day on public.money (user_id, day);

do $$
declare t text;
begin
  foreach t in array array['activities','money'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
select 'My Day and Money are ready' as result;
`;
// ---------- pieces drawn on both the website and the phone ----------
const redrawAll = () => window.refreshUI?.();
const liveSpan = s => { const m = Math.max(0, Math.floor((Date.now() - s) / 6e4)); return `${Math.floor(m / 60)}<small>h</small> ${String(m % 60).padStart(2, '0')}<small>m</small>` };
function nowCard() {
  const r = running(); if (!r) return `<div class="a-now idle"><p class="a-lab">Right now</p><h2>Nothing is running</h2><p>Tap what you are doing. The next tap ends it and starts the new one.</p></div>`;
  const a = actOf(r.kind), long = Date.now() - r.s > (a.g === 'study' || a.k === 'work' || a.k === 'travel' ? 6 : 3) * 36e5, d = new Date(r.s), since = clock12(d.getHours() * 60 + d.getMinutes());
  return `<div class="a-now g-${a.g}"><div class="a-top"><span class="a-ic big1">${ico(a.k, 28)}</span><span><p class="a-lab">Right now, since ${since}</p><h2>${esc(a.n)}</h2></span></div><p class="a-time" data-live="${r.s}">${liveSpan(r.s)}</p>${long ? `<p class="a-ask">Still going? If you forgot to stop, <button data-aedit="${r.id}">set the real end time</button>.</p>` : ''}
    <label class="a-also">Also doing<select data-also="${r.id}">${actOptions(r.also, 'Nothing else')}</select></label><div class="row"><button class="btn a-stop" data-astop>Stop</button><span class="a-back">Started earlier? ${[5, 10, 15].map(n => `<button data-aback="${n}" aria-label="Started ${n} minutes earlier">−${n}m</button>`).join('')}</span></div></div>`;
}
const often = n => { const c = {}; for (const r of state.activities) c[r.kind] = (c[r.kind] || 0) + 1; const pre = ['class', 'revise', 'cook', 'eat', 'parents', 'walk', 'social', 'prayer']; return actKinds().map((a, i) => ({ ...a, w: (c[a.k] || 0) * 100 + (pre.includes(a.k) ? 20 - pre.indexOf(a.k) : 0) - i / 100 })).sort((a, b) => b.w - a.w).slice(0, n) };
const tile = a => `<button class="a-tile g-${a.g}" data-astart="${esc(a.k)}" aria-pressed="${running()?.kind === a.k}">${ico(a.k, 26)}<span>${esc(a.n)}</span></button>`;
const itemRow = x => { const a = actOf(x.kind); return `<button class="a-row g-${a.g}" ${x.sleep ? 'data-go="health"' : `data-aedit="${x.id}"`}><span class="a-ic">${ico(x.kind)}</span><span class="m-what"><b>${esc(a.n)}</b><small>${clock12(x.a)} to ${x.run ? 'now' : clock12(x.b % 1440)}${x.also ? ', with ' + esc(actOf(x.also).n.toLowerCase()) : ''}${x.note ? ', ' + esc(x.note) : ''}</small></span><strong>${span(x.b - x.a)}</strong></button>` };
const G_NAME = Object.fromEntries([...GROUPS_A, ['sleep', 'Sleep'], ['gap', 'Not logged']]);
function dayMix(k) {
  const t = dayTotals(k), l = [...Object.entries(t.g), ['gap', t.gap]].filter(x => x[1] >= 1).sort((a, b) => (a[0] === 'gap') - (b[0] === 'gap') || b[1] - a[1]), all = l.reduce((s, x) => s + x[1], 0); if (!all) return '<p class="soft">Nothing to show yet.</p>';
  return `<div class="a-mix" aria-hidden="true">${l.map(([g, m]) => `<i class="g-${g}" style="flex:${m}"></i>`).join('')}</div><div class="a-key">${l.map(([g, m]) => `<span class="g-${g}"><i></i>${G_NAME[g]}<b>${span(m)}</b></span>`).join('')}</div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.astart) { if (running()?.kind === d.astart) return; navigator.vibrate?.(20); const was = running(); await startAct(d.astart); redrawAll(); if (was?.kind === 'class') window.classEnded?.() }
  if ('astop' in d) { const was = running(); await stopAct(); redrawAll(); if (was?.kind === 'class') window.classEnded?.() }
  if (d.aback) { await earlier(+d.aback); redrawAll() }
  if (d.aedit) editAct(d.aedit, redrawAll);
  if ('aadd' in d) editAct('', redrawAll, d.s ? { s: d.s, e: d.e } : {});
  if ('akinds' in d) editKinds(redrawAll);
});
document.addEventListener('change', async e => { const id = e.target.dataset.also; if (!id) return; const r = state.activities.find(x => x.id === id); await put('activities', { ...clean(r), also: e.target.value === r.kind ? '' : e.target.value }); redrawAll() });
setInterval(() => document.querySelectorAll('[data-live]').forEach(x => { x.innerHTML = liveSpan(+x.dataset.live) }), 15000);
