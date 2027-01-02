// Topics and sub-topics you add yourself. Kept in the setting "syl-own": { t: [{ i, si, n, after, st }], s: [{ i, k, n }] }.
// They are put into the syllabus here, so Topics, the class picker and the map all show them. The official list in syllabus.js never changes.
const OWN_B = { t: T_AT.map(l => l.map(T => [T, [...T.subs]])), g: MAP_G.map(gs => gs.map(g => [...g[2]])) }, OWN_T = new Map();
let ownSeen = '';
const ownAll = () => { const v = kv('syl-own', null) || {}; return { t: v.t || [], s: v.s || [] } };
const isOwnSub = (k, s) => ownAll().s.some(x => x.k === k && x.n === s);
function ownSync() {
  const v = ownAll(), sig = JSON.stringify(v); if (sig === ownSeen) return; ownSeen = sig; TOPIC.clear(); T_REF.clear(); T_GRP.clear(); for (const k of T_LINE.keys()) if (!OWN_B.t.some(l => l.some(x => x[0].k === k))) T_LINE.delete(k);
  SYL.forEach((s, si) => {
    const base = OWN_B.t[si], order = base.map(([T, subs]) => { T.subs = [...subs]; return T }); T_AT[si] = [...order]; MAP_G[si].forEach((g, n) => { g[2] = [...OWN_B.g[si][n]] });
    for (const o of v.t.filter(o => o.si === si)) {
      const k = s.s + '|' + o.n; if (order.some(T => T.k === k)) continue; let T = OWN_T.get(o.i); if (!T) OWN_T.set(o.i, T = {}); const at = order.findIndex(x => x.n === o.after);
      Object.assign(T, { k, n: o.n, st: o.st || order[Math.max(0, at)]?.st || 'P+M', subs: [], sec: s.s, si, mod: s.m, p: s.p, own: o.i }); const j = T_AT[si].push(T) - 1; order.splice(at < 0 ? order.length : at + 1, 0, T); T_LINE.set(k, 'Added by you.');
      const aj = at < 0 ? -1 : T_AT[si].indexOf(order[at]), g = MAP_G[si].find(g => g[2].some(x => x[0] === aj)) || MAP_G[si].at(-1), p = g[2].findIndex(x => x[0] === aj); g[2].splice(p < 0 ? g[2].length : p + 1, 0, [j, 'Added by you.']);
    }
    for (const T of order) TOPIC.set(T.k, T); T_AT[si].forEach((T, j) => T_REF.set(T.k, si + '.' + j)); MAP_G[si].forEach((g, n) => g[2].forEach(([j]) => T_GRP.set(T_AT[si][j].k, n)));
  });
  for (const x of v.s) { const T = TOPIC.get(x.k); if (T && !T.subs.includes(x.n)) T.subs.push(x.n) }
  for (const T of TOPIC.values()) if (!T.subs.length) T.subs.push('Whole topic');
}
const ownTidy = s => String(s || '').replace(/[|<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
const ownNorm = s => s.toLowerCase().replace(/[^a-z0-9\u0c00-\u0c7f]+/g, ' ').trim(), ownStem = w => w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w, ownSmall = new Set(['the', 'and', 'of', 'in', 'to', 'for', 'a', 'on', 'its', 'with', 'by', 'india', 'indian']);
// What is already there with nearly the same words.
function ownLike(q, n = 4) {
  const w = ownNorm(q).split(' ').filter(x => x.length > 1 && !ownSmall.has(x)).map(ownStem); if (!w.length || ownNorm(q).length < 3) return []; const out = [];
  const rate = s => { const t = ownNorm(s).split(' ').map(ownStem), hits = w.filter(x => t.some(y => y === x || (x.length > 3 && y.startsWith(x)))).length; return hits / w.length * 2 + hits / Math.max(1, t.length) };
  for (const T of TOPIC.values()) { const a = rate(T.n); if (a >= 1.9) out.push({ T, r: a + .1 }); for (const s of T.subs) { const b = rate(s); if (b >= 1.9) out.push({ T, s, r: b }) } }
  return out.sort((a, b) => b.r - a.r).slice(0, n);
}
const ownPick = (k, subs) => { const T = TOPIC.get(k); if (!T) return; const on = new Set([...(PK.sel[k] || []), ...subs]); if (on.size) PK.sel[k] = T.subs.filter(s => on.has(s)); PK.open.add(k); if (T.mod !== PK.mod && !pkNear().includes(T)) { PK.all = true; PK.paper = T.p; PK.sec = T.si } PK.q = '' };
const ownFresh = () => Promise.race([freshen(['syl-own']).catch(() => 0), new Promise(r => setTimeout(r, 2000))]);
const ownSecs = v => M_PAPERS.map(p => `<optgroup label="${esc(pName(p))}">${SYL.map((s, i) => [s, i]).filter(x => x[0].p === p).map(([s, i]) => `<option value="${i}" ${i === +v ? 'selected' : ''}>${esc(shortSec(s.s))}</option>`).join('')}</optgroup>`).join('');
const ownUnder = (si, k) => `<option value="" ${k ? '' : 'selected'}>A new topic of its own</option><optgroup label="As a sub-topic of">${road(+si).map(T => `<option value="${esc(T.k)}" ${T.k === k ? 'selected' : ''}>${esc(T.n)}</option>`).join('')}</optgroup>`;
const ownAfter = (si, n) => `<option value="">At the end</option>${road(+si).map(T => `<option ${T.n === n ? 'selected' : ''}>${esc(T.n)}</option>`).join('')}`;
// The window for adding. From the Study log it also selects the new item for the class.
function ownSheet(o = {}) {
  ownSync(); const inLog = now === 'log', openK = o.k || Object.keys(PK.sel).at(-1) || [...PK.open].at(-1), T = (o.k || inLog) && TOPIC.get(openK), first = SYL.findIndex(s => s.m && s.m === PK.mod), si = o.si ?? T?.si ?? (inLog && first >= 0 ? first : 0), under = o.topic ? '' : T?.k || '';
  const d = sheet(`<form><h2>Add to the syllabus</h2><label class="pick"><span>Name</span><input name="n" value="${esc(ownTidy(o.n))}" required maxlength="120" autocomplete="off" placeholder="For example: Digital Rupee pilot"></label><div id="own-like" aria-live="polite"></div>
    <label class="pick"><span>Subject</span><select name="si">${ownSecs(si)}</select></label><label class="pick"><span>Where it belongs</span><select name="under">${ownUnder(si, under)}</select></label>
    <div id="own-new" ${under ? 'hidden' : ''}><label class="pick"><span>Its sub-topics, one on each line (optional)</span><textarea name="subs" rows="3"></textarea></label><label class="pick"><span>Place it after</span><select name="after">${ownAfter(si, T?.n)}</select></label></div>
    <p class="err" role="alert"></p><div class="row"><button class="btn go">${inLog ? 'Add and select' : 'Add'}</button></div></form>`, f => {
    const n = ownTidy(f.n.value), S = +f.si.value, u = f.under.value; if (!n) return 'Type a name first.';
    if (u) { if (TOPIC.get(u)?.subs.some(s => ownNorm(s) === ownNorm(n))) return 'That sub-topic is already there.'; ownAdd({ s: [{ i: newId('o'), k: u, n }] }, u, [n], inLog) }
    else { if (T_AT[S].some(t => ownNorm(t.n) === ownNorm(n))) return 'That topic is already in this subject.'; const k = SYL[S].s + '|' + n, l = [...new Set(f.subs.value.split('\n').map(ownTidy).filter(Boolean))], subs = l.length ? l : ['Whole topic']; ownAdd({ t: [{ i: newId('o'), si: S, n, after: f.after.value }], s: subs.map(x => ({ i: newId('o'), k, n: x })) }, k, subs, inLog) }
  });
  const f = d.querySelector('form'), like = () => { const l = ownLike(f.n.value); $('own-like').innerHTML = l.length ? `<div class="own-l"><p class="small">Already in the syllabus:</p>${l.map(x => `<button type="button" data-ownuse="${esc(x.T.k)}" data-s="${esc(x.s || '')}"><span><b>${esc(x.s || x.T.n)}</b><small>${esc(pName(x.T.p))}, ${esc(x.s ? x.T.n : shortSec(x.T.sec))}</small></span>${inLog ? '<i>Use this</i>' : ''}</button>`).join('')}</div>` : '' };
  f.n.oninput = like; like(); f.si.onchange = () => { f.under.innerHTML = ownUnder(f.si.value, ''); f.after.innerHTML = ownAfter(f.si.value, ''); $('own-new').hidden = false }; f.under.onchange = () => { $('own-new').hidden = !!f.under.value }; if (!o.n) f.n.focus();
}
async function ownAdd(add, k, subs, inLog) {
  await ownFresh(); const v = ownAll(); await setKv('syl-own', { t: [...v.t, ...(add.t || [])], s: [...v.s, ...(add.s || [])] }); ownSync(); if (inLog && now === 'log') { ownPick(k, subs); redrawPicker(); fuSaid('Added and selected for this class'); if (MP.pm) pmGo(chainTo(TOPIC.get(k))); else pkShow(k) } else { fuSaid('Added to the syllabus'); ownRedraw() }
}
const ownRedraw = () => { if (now === 'syllabus') redrawSyl(); else if (now === 'map') redrawMap(true); else if (now === 'log') redrawPicker() };
function ownList() {
  ownSync(); const v = ownAll(), G = {}; for (const o of v.t) { const k = SYL[o.si].s + '|' + o.n; (G[k] ??= { own: o, s: [] }).own = o } for (const x of v.s) (G[x.k] ??= { s: [] }).s.push(x);
  sheet(`<h2>Added by you</h2>${Object.keys(G).length ? Object.entries(G).map(([k, g]) => { const T = TOPIC.get(k); return `<div class="own-g"><div><span><b>${esc(T?.n || k.split('|')[1])}</b><small>${T ? esc(pName(T.p)) + ', ' + esc(shortSec(T.sec)) : ''}${g.own ? '' : ', official topic'}</small></span>${g.own ? `<button class="mini" data-owned="t|${g.own.i}">Change</button>` : ''}</div>${g.s.filter(x => x.n !== 'Whole topic').map(x => `<div class="s"><span>${esc(x.n)}</span><button class="mini" data-owned="s|${x.i}">Change</button></div>`).join('')}</div>` }).join('') : '<p>Nothing yet. Add a topic or sub-topic that the list does not have.</p>'}<div class="row" style="margin-top:16px"><button class="btn go" data-ownadd="">Add something</button></div>`);
}
function ownEdit(w, i) {
  const v = ownAll(), x = v[w].find(o => o.i === i); if (!x) return; const T = w === 't' ? TOPIC.get(SYL[x.si].s + '|' + x.n) : TOPIC.get(x.k), si = T?.si ?? x.si ?? 0, used = state.settings.filter(r => r.key.startsWith('cov-') && (w === 't' ? r.value?.t?.[T?.k] : r.value?.t?.[x.k]?.includes(x.n))).length;
  sheet(`<form><h2>Change ${w === 't' ? 'topic' : 'sub-topic'}</h2><label class="pick"><span>Name</span><input name="n" value="${esc(x.n)}" required maxlength="120" autocomplete="off"></label>${w === 't' ? `<label class="pick"><span>Subject</span><select name="si">${ownSecs(si)}</select></label><label class="pick"><span>Place it after</span><select name="after">${ownAfter(si, x.after)}</select></label>` : `<label class="pick"><span>Sub-topic of</span><select name="k">${road(si).map(t => `<option value="${esc(t.k)}" ${t.k === x.k ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}</select></label>`}
    <p class="small soft">${used ? `Used in ${pl(used, 'session')}. A new name or place is updated there too.` : 'Not used in any class yet.'}</p><p class="err" role="alert"></p><div class="row"><button class="btn go">Save</button><button type="button" class="btn" id="own-del">Delete</button></div></form>`, f => {
    const n = ownTidy(f.n.value); if (!n) return 'Type a name first.';
    if (w === 't') { const S = +f.si.value, k = SYL[S].s + '|' + n; if (k !== T.k && T_AT[S].some(t => t !== T && ownNorm(t.n) === ownNorm(n))) return 'That topic is already in this subject.'; ownChange(o => ({ t: o.t.map(y => y.i === i ? { ...y, n, si: S, after: f.after.value === n ? '' : f.after.value } : y.after === x.n && y.si === x.si ? { ...y, after: S === x.si ? n : '' } : y), s: o.s.map(y => y.k === T.k ? { ...y, k } : y) }), T.k, null, k, null) }
    else { const k = f.k.value; if ((n !== x.n || k !== x.k) && TOPIC.get(k).subs.some(s => s !== (k === x.k ? x.n : '') && ownNorm(s) === ownNorm(n))) return 'That sub-topic is already there.'; ownChange(o => ({ ...o, s: o.s.map(y => y.i === i ? { ...y, n, k } : y) }), x.k, x.n, k, n) }
  });
  const f = $('sheet').querySelector('form'); if (w === 't') f.si.onchange = () => { f.after.innerHTML = ownAfter(f.si.value, '') };
  const b = $('own-del'); b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = used ? `Delete, also from ${pl(used, 'session')}?` : 'Tap again to delete'; return } $('sheet').close(); ownChange(o => w === 't' ? { t: o.t.filter(y => y.i !== i).map(y => y.after === x.n && y.si === x.si ? { ...y, after: x.after } : y), s: o.s.filter(y => y.k !== T.k) } : { ...o, s: o.s.filter(y => y.i !== i) }, w === 't' ? T.k : x.k, w === 't' ? null : x.n) };
}
// Changes the list and everything that uses the old name: classes and ticks. Without a new name the item is removed there.
async function ownChange(fn, k0, s0, k1, s1) {
  await ownFresh(); const jobs = [setKv('syl-own', fn(ownAll()))];
  for (const r of [...state.settings]) if (r.key.startsWith('cov-') && r.value?.t?.[k0]) { const t = structuredClone(r.value.t), had = s0 ? t[k0].filter(s => s === s0) : t[k0]; if (!had.length) continue; t[k0] = s0 ? t[k0].filter(s => s !== s0) : []; if (!t[k0].length) delete t[k0]; if (k1) t[k1] = [...new Set([...(t[k1] || []), ...(s0 ? [s1] : had)])]; jobs.push(setKv(r.key, Object.keys(t).length ? { ...r.value, t } : {})) }
  const tick = k => { const [sec, n] = k.split('|'); return ['syl-' + SYL.findIndex(s => s.s === sec), n] }, [a, n0] = tick(k0), h = structuredClone(kv(a, {}) || {});
  if (h[n0]) { const old = s0 ? (s0 in h[n0] ? { [s0]: h[n0][s0] } : null) : { ...h[n0] }; if (old) { if (s0) delete h[n0][s0]; else delete h[n0]; if (k1) { const [b, n1] = tick(k1), g = b === a ? h : structuredClone(kv(b, {}) || {}); g[n1] = { ...g[n1], ...(s0 ? { [s1]: old[s0] } : old) }; if (b !== a) jobs.push(setKv(b, g)) } jobs.push(setKv(a, h)) } }
  await Promise.all(jobs); if (PK.sel[k0]) { if (s0) PK.sel[k0] = PK.sel[k0].filter(s => s !== s0); if (!s0 || !PK.sel[k0].length) delete PK.sel[k0] } PK.open.delete(k0); ownSync(); fuSaid(k1 ? 'Saved' : 'Deleted'); ownRedraw();
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset;
  if ('ownadd' in d) { e.preventDefault(); return ownSheet({ n: d.n || '', k: d.ownadd, topic: d.topic }) }
  if ('ownlist' in d) return ownList();
  if (d.owned) return ownEdit(...d.owned.split('|'));
  if (d.ownuse) { const T = TOPIC.get(d.ownuse); $('sheet').close(); if (now === 'log') { ownPick(T.k, d.s ? [d.s] : []); redrawPicker(); if (MP.pm) pmGo(chainTo(T)); else pkShow(T.k) } else topicSheet(T.k) }
});
