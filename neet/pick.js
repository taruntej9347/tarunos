// Choosing topics for a class on the mind map, and checking that the Study log and the syllabus agree.
const pkShow = k => { const e = $('po-' + k), b = $('pk-l'); if (e && b) b.scrollTop += e.getBoundingClientRect().top - b.getBoundingClientRect().top - 40 };
const pmN = () => Object.values(PK.sel).reduce((a, l) => a + l.length, 0);
function openPick() {
  let d = $('pm'); if (!d) { d = document.createElement('dialog'); d.id = 'pm'; d.setAttribute('aria-label', 'Choose from the mind map'); document.body.append(d); d.addEventListener('close', () => { MP.pm = false; MP.chain = MP.keep; d.innerHTML = ''; redrawPicker(); $('picker')?.scrollIntoView({ block: 'start' }) }) }
  const H = whereIAm(), k = Object.keys(PK.sel).at(-1) || [...PK.open].at(-1) || PK.next, T = TOPIC.get(k), first = SYL.findIndex(s => s.m && s.m === PK.mod); MP.keep = MP.chain; MP.pm = true; MP.foc = null; MP.chain = T ? chainTo(T) : first >= 0 ? chainOf('s' + first) : H.T ? chainTo(H.T).slice(0, 3) : ['r'];
  d.innerHTML = `<div class="pm-top"><div><b>What did you study?</b><small>Open a branch, then tap the sub-topics you studied.</small></div><button type="button" class="s-x" data-pmx aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="pm-q"><input id="pm-q" placeholder="Search, then jump there" aria-label="Search the mind map" autocomplete="off"><button type="button" class="icb2" data-mmz="-1" aria-label="Zoom out">−</button><button type="button" class="icb2" data-mmz="1" aria-label="Zoom in">+</button><button type="button" class="icb2" data-mmhere aria-label="Where I am" title="Where I am">${PIN}</button><div id="pm-r"></div></div>
    <div class="mmc" id="mmc" tabindex="-1"><div class="mmw" id="mmw"></div></div><div class="mmi pm-i" id="mmi" aria-live="polite"></div><div class="pm-f"><span id="pm-n"></span><button type="button" class="btn go" data-pmx>Done</button></div>`;
  d.showModal(); mindTouch(); drawMind('fit');
}
function pmGo(chain, foc) { MP.chain = chain; MP.foc = foc || null; drawMind(true) }
function pmClass(id) { const v = id.slice(1); if (id === 'r') return ''; const has = T => (PK.sel[T.k] || []).length; if (id[0] === 'u') { const p = v.split('.'), T = byRef(p.slice(0, 2).join('.')); return (PK.sel[T.k] || []).includes(T.subs[p[2]]) ? 'sel' : '' } const l = id[0] === 't' ? [byRef(v)] : id[0] === 'g' ? (([s, g]) => MAP_G[s][g][2].map(([j]) => T_AT[s][j]))(v.split('.')) : id[0] === 's' ? T_AT[v] : secsOf(v).flatMap(i => T_AT[i]); return l.some(has) ? 'sel' : '' }
function pmToggle(T, subs) { const on = PK.sel[T.k] || [], all = subs.every(s => on.includes(s)), nx = T.subs.filter(s => subs.includes(s) ? !all : on.includes(s)); if (nx.length) PK.sel[T.k] = nx; else delete PK.sel[T.k]; PK.open.add(T.k); if (T.mod !== PK.mod && !pkNear().includes(T)) { PK.all = true; PK.paper = T.p; PK.sec = T.si } }
function pmTap(id) {
  if (id[0] === 'u') { const p = id.slice(1).split('.'), T = byRef(p.slice(0, 2).join('.')); pmToggle(T, [T.subs[p[2]]]); MP.foc = id; drawMind(false) } else { MP.foc = null; MP.chain = id === MP.chain.at(-1) && id !== 'r' ? chainOf(id).slice(0, -1) : chainOf(id); drawMind(true) }
  document.querySelector(`#pm [data-mn="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}
function pmBar(cov) {
  const id = MP.chain.at(-1), [t, , , p, line] = nodeInfo(id, cov), v = id.slice(1), T = id[0] === 't' ? byRef(v) : null, n = pmN(); let act = '', flow = '';
  if (T) { const R = road(T.si), i = R.indexOf(T), on = PK.sel[T.k] || [], ref = T_REF.get(T.k), to = [...new Set(MAP_FLOW.flatMap(f => { const a = f[2].findIndex(s => s[0] === ref); return a >= 0 && f[2][a + 1] ? [f[2][a + 1][0]] : [] }))].slice(0, 2).map(byRef), b = (x, c) => `<button type="button" class="${c || ''}" style="${mCol(x.p)}" data-pmt="${esc(x.k)}">${esc(x.n)}</button>`;
    flow = `<div class="pm-flow"><span>Flow</span>${R[i - 1] ? b(R[i - 1]) + '<i>›</i>' : ''}<b style="${mCol(T.p)}">${esc(T.n)}</b>${R[i + 1] ? '<i>›</i>' + b(R[i + 1]) : ''}</div>${to.length ? `<div class="pm-flow"><span>Leads to</span>${to.map(x => b(x, 'o')).join('')}</div>` : ''}`;
    act = `<button type="button" class="btn" data-pmall="${esc(T.k)}">${on.length === T.subs.length ? 'Clear topic' : 'Choose all'}</button><button type="button" class="btn" data-ownadd="${esc(T.k)}">+ Sub-topic</button>` }
  else if (id[0] === 'g' || id[0] === 's') { const l = id[0] === 's' ? road(+v) : (([s, g]) => MAP_G[s][g][2].map(([j]) => T_AT[s][j]))(v.split('.')); act = `<button type="button" class="btn" data-ownadd="${esc(l.at(-1).k)}" data-topic="1">+ Add a topic here</button>` }
  $('mmi').innerHTML = `<div style="${p ? mCol(p) : ''}"><b>${esc(t)}</b><span class="small soft">${esc(line)}</span></div>${flow}${act ? `<div class="row">${act}</div>` : ''}`; $('pm-n').textContent = n ? `${pl(n, 'sub-topic')} chosen` : 'Nothing chosen yet';
}
function pmSearch(q) {
  const b = $('pm-r'); q = q.toLowerCase().trim(); if (q.length < 2) { b.innerHTML = ''; return } const { l } = pkFind(q);
  b.innerHTML = l.slice(0, 7).map(T => { const s = T.n.toLowerCase().includes(q) ? '' : T.subs.find(s => s.toLowerCase().includes(q)); return `<button type="button" data-pmt="${esc(T.k)}"><b>${esc(s || T.n)}</b><small>${esc(pName(T.p))}, ${esc(s ? T.n : shortSec(T.sec))}</small></button>` }).join('') + `<button type="button" data-ownadd="" data-n="${esc($('pm-q').value.trim())}"><b>+ Add "${esc($('pm-q').value.trim())}"</b><small>${l.length ? 'If none of these is right' : 'It is not in the syllabus yet'}</small></button>`;
}
document.addEventListener('input', e => { if (e.target.id === 'pm-q') pmSearch(e.target.value) });
document.addEventListener('click', e => {
  const b = e.target.closest?.('button'), d = b?.dataset; if (!d) return;
  if ('pmx' in d) return $('pm').close();
  if (d.pmt) { $('pm-q').value = ''; $('pm-r').innerHTML = ''; return pmGo(chainTo(TOPIC.get(d.pmt))) }
  if (d.pmall) { const T = TOPIC.get(d.pmall); pmToggle(T, T.subs); return drawMind(false) }
  if ('ownadd' in d && MP.pm) { $('pm-q').value = ''; $('pm-r').innerHTML = '' }
});

// ---------- does the log match the syllabus? ----------
// lost: a saved topic that the syllabus no longer has. text: something typed by hand that is not linked to a topic.
function logCheck() {
  ownSync(); const lost = [], text = [], skip = kv('log-ok', {}) || {}; let linked = 0;
  for (const r of state.classes) {
    const c = covOf(r.id); if (c?.t) { let good = true; for (const k in c.t) { const T = TOPIC.get(k); if (!T) { lost.push({ r, k }); good = false } else for (const s of c.t[k]) if (!T.subs.includes(s)) { lost.push({ r, k, s }); good = false } } if (good) linked++ }
    const w = c?.t ? (c.other || '') : (SYL_OLD[r.topic] || MAP_CLASS[r.topic] ? '' : r.topic || ''); if (w.trim() && skip[r.id] !== w && (!c?.t || ownLike(w, 1).length)) text.push({ r, w: w.trim() });
  }
  return { lost, text, linked, bare: bare().length, n: state.classes.length };
}
function logCheckLine() {
  if (!state.classes.length) return ''; const C = logCheck(), bad = C.lost.length + C.text.length;
  const tell = (c, i, h, s, x) => `<div class="lc ${c}"><span class="lc-i" aria-hidden="true">${svgI(i, 18)}</span><span><b>${h}</b><small>${s}</small></span>${x}</div>`, warn = '<path d="M12 5v9M12 18.500v.1"/>', linked = `${C.linked} of ${pl(C.n, 'session')} linked`;
  if (bad) return tell('bad', warn, bad === 1 ? '1 entry is not linked to the syllabus' : `${bad} entries are not linked to the syllabus`, linked + (C.bare ? `, ${C.bare} still need sub-topics` : ''), '<button class="btn" data-lcopen>Fix</button>' + (C.bare ? '<button class="btn" data-mfill>Add</button>' : ''));
  if (C.bare) return tell('wait', warn, `${pl(C.bare, 'session')} still ${C.bare === 1 ? 'needs' : 'need'} sub-topics`, `${linked}${C.linked ? ', and all of those match the syllabus' : ''}`, '<button class="btn" data-mfill>Add</button>');
  return tell('', '<path d="M5 12.500l4.500 4.500L19 7.500"/>', 'Your log and the syllabus match', `All ${pl(C.n, 'session')} are linked`, '');
}
function logCheckSheet() {
  const C = logCheck(), item = (x, i, w) => { const name = w === 'text' ? x.w : x.s || x.k.split('|')[1], m = ownLike(name, 2); return `<div class="lc-x"><p><b>${esc(name)}</b><small>Session ${x.r.class_no}, ${shortDay(x.r.day)}, ${esc(x.r.subject)}</small></p><div class="row">${m.map(y => `<button type="button" class="btn" data-lcto="${w}|${i}" data-k="${esc(y.T.k)}" data-s="${esc(y.s || '')}">Link to ${esc(y.s || y.T.n)}</button>`).join('')}<button type="button" class="btn" data-lcadd="${w}|${i}">Add to syllabus</button>${w === 'text' ? `<button type="button" class="linkb" data-lcok="${i}">Leave as it is</button>` : ''}</div></div>` };
  sheet(`<h2>Match your log</h2>${C.lost.length + C.text.length ? '<p class="soft">These are in your Study log, but not linked to a syllabus topic.</p>' : '<p>Everything matches now.</p>'}${C.lost.map((x, i) => item(x, i, 'lost')).join('')}${C.text.map((x, i) => item(x, i, 'text')).join('')}`);
}
async function lcLink(w, i, k, subs) {
  const x = logCheck()[w][i]; if (!x) return; const c = structuredClone(covOf(x.r.id) || {}), t = c.t || {};
  if (w === 'lost') { if (x.s) { t[x.k] = t[x.k].filter(s => s !== x.s); if (!t[x.k].length) delete t[x.k] } else delete t[x.k] } else c.other = '';
  t[k] = TOPIC.get(k).subs.filter(s => subs.includes(s) || (t[k] || []).includes(s)); await setKv('cov-' + x.r.id, { t, other: c.other || '' });
  await put('classes', { ...state.classes.find(r => r.id === x.r.id), topic: [...Object.keys(t).map(k => TOPIC.get(k)?.n || k.split('|')[1]), c.other].filter(Boolean).join(', ') }); drawPage(); logCheckSheet();
}
document.addEventListener('click', async e => {
  const d = e.target.closest?.('button')?.dataset; if (!d) return;
  if ('lcopen' in d) return logCheckSheet();
  if (d.lcto) { const [w, i] = d.lcto.split('|'), T = TOPIC.get(d.k); return lcLink(w, +i, d.k, d.s ? [d.s] : [...T.subs]) }
  if (d.lcok != null) { const x = logCheck().text[+d.lcok]; if (x) await setKv('log-ok', { ...kv('log-ok', {}), [x.r.id]: x.w }); drawPage(); return logCheckSheet() }
  if (d.lcadd) {
    const [w, i] = d.lcadd.split('|'), x = logCheck()[w][+i]; if (!x) return; const name = ownTidy(w === 'text' ? x.w : x.s || x.k.split('|')[1]), T0 = x.k && TOPIC.get(x.k), si = T0 ? T0.si : x.k ? SYL.findIndex(s => s.s === x.k.split('|')[0]) : SYL.findIndex(s => s.m === x.r.module), v = ownAll(), S = Math.max(0, si);
    if (T0) { await setKv('syl-own', { t: v.t, s: [...v.s, { i: newId('o'), k: x.k, n: name }] }); ownSync(); return lcLink(w, +i, x.k, [name]).catch(() => 0) }
    const k = SYL[S].s + '|' + name, subs = w === 'lost' ? covOf(x.r.id).t[x.k] : ['Whole topic']; if (!TOPIC.has(k)) await setKv('syl-own', { t: [...v.t, { i: newId('o'), si: S, n: name, after: '' }], s: [...v.s, ...subs.map(n => ({ i: newId('o'), k, n }))] }); ownSync(); if (w === 'text') return lcLink(w, +i, k, TOPIC.get(k).subs); drawPage(); logCheckSheet();
  }
});
