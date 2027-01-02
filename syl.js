// The syllabus: what each class covered, what is done, and the Syllabus page. The topics themselves are in syllabus.js.
// A topic is known by "Section|Topic". Sub-topics covered by a class are kept in the setting "cov-<class id>".
// Ticks made by hand are kept per section in "syl-<n>" and win over what the classes say.
const TOPIC = new Map(); SYL.forEach((s, n) => s.t.forEach(t => TOPIC.set(s.s + '|' + t[0], { k: s.s + '|' + t[0], n: t[0], st: t[1], subs: t[2], sec: s.s, si: n, mod: s.m, p: s.p })));
const secOf = m => SYL.filter(s => s.m === m), PAPER_TABS = [['GS 1', 'GS 1'], ['GS 2', 'GS 2'], ['GS 3', 'GS 3'], ['GS 4', 'GS 4'], ['Essay', 'Essay'], ['Prelims', 'Prelims extras'], ['CSAT', 'CSAT'], ['Language and interview', 'Language, interview'], ['opt', 'Optional'], ['facts', 'Key facts'], ['off', 'Official wording']];
const SY = { p: '', q: '', st: 'all', todo: false, open: new Set(), mod: null, n: 40 }, PK = { sel: {}, q: '', open: new Set(), all: false, other: '', suggest: [] };
const stageTag = st => `<span class="stg" title="${{ P: 'Asked in Prelims', M: 'Asked in Mains', 'P+M': 'Asked in Prelims and Mains' }[st]}">${{ P: 'Prelims', M: 'Mains', 'P+M': 'Both' }[st]}</span>`;
const covOf = id => kv('cov-' + id, null);
// For every topic: which sub-topics are done, and which classes touched it.
function coverage() {
  ownSync();
  const C = {}, at = k => C[k] ??= { done: new Set(), cls: [] };
  for (const r of state.classes) {
    const c = covOf(r.id); if (c?.t) for (const k in c.t) { const T = TOPIC.get(k); if (!T) continue; const x = at(k); x.cls.push(r.class_no); for (const s of c.t[k]) if (T.subs.includes(s)) x.done.add(s) }
    else for (const k of SYL_OLD[r.topic] || []) at(k).cls.push(r.class_no);
  }
  const old = kv('topics', {}); for (const k in old) if (old[k]) for (const t of SYL_OLD[k.slice(k.indexOf('|') + 1)] || []) { const T = TOPIC.get(t); T.subs.forEach(s => at(t).done.add(s)) }
  SYL.forEach((s, n) => { const h = kv('syl-' + n, {}); for (const k in h) for (const v in h[k]) h[k][v] ? at(s.s + '|' + k).done.add(v) : at(s.s + '|' + k).done.delete(v) });
  return k => C[k] || { done: new Set(), cls: [] };
}
const countOf = (l, cov) => l.reduce((a, T) => { const c = cov(T.k); a[0] += T.subs.filter(s => c.done.has(s)).length; a[1] += T.subs.length; return a }, [0, 0]);
const topicsOf = f => { ownSync(); return [...TOPIC.values()].filter(f) };
const hit = (T, q) => !q || q.split(/\s+/).every(w => (T.n + ' ' + T.sec + ' ' + T.subs.join(' ')).toLowerCase().includes(w));
// The next topic to study in a module: the first one after the last class that still has something left.
function nextTopic(code, cov = coverage()) {
  const l = topicsOf(T => T.mod === code); let at = -1; const seen = l.map(T => Math.max(-1, ...cov(T.k).cls)), top = Math.max(-1, ...seen); if (top >= 0) at = seen.lastIndexOf(top);
  const left = T => cov(T.k).done.size < T.subs.length; if (at >= 0 && left(l[at]) && cov(l[at].k).done.size) return l[at];
  return l.slice(at + 1).find(left) || l.find(left);
}
const covText = (id, n = 6) => { const c = covOf(id); if (!c?.t) return ''; const l = Object.values(c.t).flat(); return l.slice(0, n).join(', ') + (l.length > n ? ` and ${l.length - n} more` : '') };

// ---------- choosing topics while logging a class ----------
function pickerFor(ed, mod) {
  const c = ed && covOf(ed[9]); PK.sel = structuredClone(c?.t || {}); PK.q = ''; PK.all = false; PK.mod = mod; PK.other = c ? c.other || '' : ed ? ed[4] : ''; PK.sec = null; PK.lines = false; PK.paper = kv('course', []).find(m => m.code === mod)?.paper || 'GS 1'; if (!M_COL[PK.paper]) PK.paper = 'GS 1'; PK.suggest = !c && ed ? SYL_OLD[ed[4]] || (MAP_CLASS[ed[4]] || []).map(r => byRef(r).k) : [];
  if (PK.suggest.length) PK.other = '';
  const n = !ed && nextTopic(mod); PK.open = new Set(PK.suggest.length ? PK.suggest : c ? Object.keys(PK.sel).slice(0, 1) : n ? [n.k] : []); PK.old = PK.suggest.length ? ed[4] : ''; PK.next = n?.k || '';
}
// The topics of this module: its own subjects, and the ones your class list teaches with it.
const pkLines = () => (kv('course', []).find(m => m.code === PK.mod)?.topics || []).filter(x => MAP_CLASS[x.t]);
const pkNear = () => [...new Set(pkLines().flatMap(x => MAP_CLASS[x.t]).map(byRef))].filter(T => T && T.mod !== PK.mod);
// Searches everything: names, sub-topics and the wording of your class list. The module you chose comes first.
function pkFind(q) {
  const w = q.split(/\s+/), line = new Set(Object.keys(MAP_CLASS).filter(k => w.every(x => k.toLowerCase().includes(x))).flatMap(k => MAP_CLASS[k]).map(byRef)), near = new Set(pkNear()), all = topicsOf(T => hit(T, q) || line.has(T)), rank = T => (T.mod === PK.mod ? 0 : near.has(T) ? 1 : 2) * 10 + (w.every(x => T.n.toLowerCase().includes(x)) ? 0 : w.every(x => (T.n + ' ' + T.subs.join(' ')).toLowerCase().includes(x)) ? 1 : 2);
  const l = all.map((T, i) => [T, rank(T), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]); return l.length ? { l, close: false } : { l: [...new Set(ownLike(q, 8).map(x => x.T))], close: true };
}
function pickerHtml() {
  const cov = coverage(), q = PK.q.toLowerCase().trim(), sel = Object.keys(PK.sel), own = T => T.mod === PK.mod; let sec = '';
  const row = (T, where) => {
    const on = PK.sel[T.k] || [], open = PK.open.has(T.k), c = cov(T.k), before = T.subs.filter(s => c.done.has(s)).length, head = where !== 0 && T.sec !== sec ? `<h3>${where ? esc(pName(T.p)) + ', ' : ''}${esc(shortSec(sec = T.sec))}</h3>` : '', inside = q && !q.split(/\s+/).every(w => T.n.toLowerCase().includes(w)) ? T.subs.filter(s => q.split(/\s+/).some(w => w.length > 2 && s.toLowerCase().includes(w))).slice(0, 3) : [];
    return head + `<div class="pt ${on.length ? 'on' : ''}"><button type="button" class="pth" id="po-${esc(T.k)}" data-pkopen="${esc(T.k)}" aria-expanded="${open}"><span><b>${esc(T.n)}</b>${PK.next === T.k ? '<em>Next up</em>' : ''}${T.own ? '<em class="own-t">Added by you</em>' : ''}${inside.length && !open ? `<small class="pk-in">Has: ${inside.map(esc).join(', ')}</small>` : ''}</span><span class="small">${on.length ? `${on.length} of ${T.subs.length} chosen` : before ? `${before} of ${T.subs.length} done` : pl(T.subs.length, 'sub-topic')}</span></button>${open ? `<div class="chips"><button type="button" class="chip all" id="pa-${esc(T.k)}" data-pkall="${esc(T.k)}" aria-pressed="${on.length === T.subs.length}">${on.length === T.subs.length ? 'Clear all' : 'Whole topic'}</button>${T.subs.map((s, i) => `<button type="button" class="chip ${c.done.has(s) ? 'was' : ''}" id="ps-${esc(T.k)}-${i}" data-pk="${esc(T.k)}" data-s="${i}" aria-pressed="${on.includes(s)}">${esc(s)}</button>`).join('')}<button type="button" class="chip add" data-ownadd="${esc(T.k)}">+ Add a sub-topic</button></div>` : ''}</div>`;
  };
  let body;
  if (q) {
    const { l, close } = pkFind(q), A = l.filter(own), B = l.filter(T => !own(T)), put = (h, x) => x.length ? `<p class="pk-h">${h}</p>${x.map(T => row(T, 1)).join('')}` : '';
    body = (close ? put(l.length ? 'No exact match. These are close' : '', l) : put('In this module', A.slice(0, 40)) + (sec = '', put(A.length ? 'Elsewhere in the syllabus' : 'In the syllabus, outside this module', B.slice(0, 40)))) + (l.length > 80 ? '<p class="soft small">Type more of the name to narrow it down.</p>' : '') + (l.length ? '' : '<p class="soft">Nothing in the syllabus has these words.</p>') + `<button type="button" class="btn pk-add" data-ownadd="" data-n="${esc(PK.q.trim())}">Add "${esc(PK.q.trim())}" to the syllabus</button>`;
  } else if (PK.all) {
    PK.paper ||= 'GS 1'; body = `<div class="chips pk-p" role="group" aria-label="Paper">${M_PAPERS.map(p => `<button type="button" class="chip" id="pp-${M_COL[p]}" data-pkpaper="${esc(p)}" aria-pressed="${PK.paper === p}">${esc(pName(p))}</button>`).join('')}</div>` + secsOf(PK.paper).map(i => { const o = PK.sec === i, n = T_AT[i].filter(T => PK.sel[T.k]).length; return `<div class="pk-s ${o ? 'open' : ''}"><button type="button" class="pth" id="pc-${i}" data-pksec="${i}" aria-expanded="${o}"><span><b>${esc(shortSec(SYL[i].s))}</b></span><span class="small">${n ? `${n} chosen` : pl(T_AT[i].length, 'topic')}</span></button>${o ? road(i).map(T => row(T, 0)).join('') : ''}</div>` }).join('');
  } else {
    const L = pkLines(), mine = topicsOf(own), near = pkNear();
    body = (L.length ? `<details class="pk-l" ${PK.lines ? 'open' : ''}><summary>Find it by your class list</summary><div class="chips">${L.map(x => `<button type="button" class="chip" data-pkline="${esc(x.t)}">${esc(x.t)}</button>`).join('')}</div></details>` : '') + (mine.length ? mine.map(T => row(T)).join('') : '<p class="soft small">This module has no topics of its own. Use "Whole syllabus" or the mind map.</p>') + (near.length ? `<p class="pk-h">Often taught with this module</p>${(sec = '', near).map(T => row(T, 1)).join('')}` : '');
  }
  return `<div class="row pkh"><b>What did this class cover?</b><div class="seg small-seg" role="group" aria-label="Topics to show"><button type="button" id="pk-m" data-pkscope="0" aria-pressed="${!PK.all}">This module</button><button type="button" id="pk-a" data-pkscope="1" aria-pressed="${PK.all}">Whole syllabus</button></div></div>
    ${PK.old ? `<p class="small soft">You logged this as "${esc(PK.old)}". The matching topics are open below.</p>` : ''}
    <button type="button" class="pk-map" data-pkmap><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="2.500"/><circle cx="19" cy="5" r="2.500"/><circle cx="19" cy="12" r="2.500"/><circle cx="19" cy="19" r="2.500"/><path d="M7.500 12h9M7.300 11c4-1 4-5.500 9.200-6M7.300 13c4 1 4 5.500 9.200 6"/></svg><span><b>Choose from the mind map</b><small>See where the topic sits and how it flows</small></span></button>
    <input id="pk-q" value="${esc(PK.q)}" placeholder="Search all topics and sub-topics" aria-label="Search all topics and sub-topics" autocomplete="off">
    ${sel.length ? `<div class="chips chosen" aria-label="Chosen topics">${sel.map(k => `<button type="button" class="chip" data-pkdel="${esc(k)}" aria-label="Remove ${esc(TOPIC.get(k)?.n || k)}" aria-pressed="true">${esc(TOPIC.get(k)?.n || k)}<i>${PK.sel[k].length}</i> ×</button>`).join('')}</div>` : ''}
    <div class="ptl" id="pk-l" tabindex="0" role="region" aria-label="Topics">${body}</div><div class="own-row"><span class="small">Not in the list?</span><button type="button" class="btn" data-ownadd="" data-topic="1" data-n="${esc(PK.q.trim())}">+ Add a topic</button><button type="button" class="linkb" data-ownlist>Added by you</button></div>`;
}
function redrawPicker() { const b = $('picker'); if (!b) return; const y = $('pk-l')?.scrollTop, a = document.activeElement?.id, p = document.activeElement?.selectionStart; b.innerHTML = pickerHtml(); if ($('pk-l')) $('pk-l').scrollTop = y || 0; const f = a && $(a); if (f) { f.focus({ preventScroll: true }); if (a === 'pk-q') f.setSelectionRange(p, p) } }
// Called when the form is saved. Gives the text shown in the log and remembers the sub-topics.
function savePicked(id, other) {
  const t = Object.fromEntries(Object.entries(PK.sel).filter(x => x[1].length)), names = Object.keys(t).map(k => TOPIC.get(k)?.n || k);
  if (names.length || covOf(id)) setKv('cov-' + id, names.length ? { t, other } : {});
  return [...names, other].filter(Boolean).join(', ') || PK.old;
}
const bare = () => state.classes.filter(r => !covOf(r.id)?.t).sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.class_no - b.class_no);

// ---------- the Syllabus page ----------
const topicRow = (T, cov) => {
  const c = cov(T.k), n = T.subs.filter(s => c.done.has(s)).length, open = SY.open.has(T.k), full = n === T.subs.length;
  return `<div class="st ${full ? 'full' : ''}"><button class="pth" id="so-${esc(T.k)}" data-syopen="${esc(T.k)}" aria-expanded="${open}"><span class="dot" style="--p:${n / T.subs.length * 100}%" aria-hidden="true"></span><span><b>${esc(T.n)}</b>${T.own ? '<em class="own-t">Added by you</em>' : ''}<span class="small soft">${n} of ${T.subs.length} done${c.cls.length ? `, class ${[...new Set(c.cls)].sort((a, b) => a - b).join(', ')}` : ''}</span></span>${stageTag(T.st)}</button>${open ? `<div class="chips"><button class="chip all" id="sa-${esc(T.k)}" data-syall="${esc(T.k)}">${full ? 'Untick all' : 'Tick all'}</button>${T.subs.map((s, i) => `<button class="chip" id="ss-${esc(T.k)}-${i}" data-sytick="${esc(T.k)}" data-s="${i}" aria-pressed="${c.done.has(s)}">${esc(s)}</button>`).join('')}<button class="chip add" data-ownadd="${esc(T.k)}">+ Add a sub-topic</button><button class="chip add" data-tqt="${esc(T.k)}">Quiz on this topic</button></div>` : ''}</div>`;
};
const secHtml = (secs, cov) => secs.map(n => { const l = topicsOf(T => T.sec === n && (SY.st === 'all' || T.st.includes(SY.st)) && (!SY.todo || cov(T.k).done.size < T.subs.length)); return l.length ? `<h3>${esc(n)}</h3>${l.map(T => topicRow(T, cov)).join('')}` : '' }).join('') || '<p class="soft">Nothing left here with these filters.</p>';
const mdLinks = t => esc(t).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, a, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${a}</a>`);
let OPTS = null;
const T_OPT = n => ['Anthropology', 'Sociology'].includes(n);
const optHead = name => { const [d, n] = countOf(topicsOf(T => T.p === name), coverage()); return panel('Optional subject', `<div class="row"><select id="opt-s" aria-label="Your optional subject">${optl([['', 'Choose your optional'], ...Object.keys(OPTS)], name)}</select><span class="soft">${d} of ${n} sub-topics done</span></div>${meter(d / n * 100)}`, 'Papers VI and VII, 250 marks each. Not sure yet? Compare Anthropology and Sociology in Map, under Optional.') };
function optView() {
  const name = kv('optional', ''); if (!OPTS) { fetch('optionals.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { OPTS = j; if (now === 'syllabus') redrawSyl() }, () => { const e = $('opt-l'); if (e) e.textContent = 'Could not load the optional subjects. Check your internet connection.' }); return panel('Optional subject', '<p id="opt-l">Loading…</p>') }
  const tk = kv('opt-' + name, {}), P = OPTS[name], all = P?.flatMap((p, i) => p[1].map((l, j) => l[0] === '#' ? '' : i + '.' + j)).filter(Boolean) || [], d = all.filter(k => tk[k]).length;
  if (T_OPT(name)) return optHead(name) + `<section class="panel sm">${secHtml(SYL.filter(s => s.p === name).map(s => s.s), coverage())}</section><details class="panel mis"><summary><b>Official wording</b></summary>${P.map(([t, l]) => `<h3>${esc(t)}</h3>${l.map(x => x[0] === '#' ? `<h3>${esc(x.slice(1))}</h3>` : `<p>${esc(x)}</p>`).join('')}`).join('')}</details>`;
  return panel('Optional subject', `<div class="row"><select id="opt-s" aria-label="Your optional subject">${optl([['', 'Choose your optional'], ...Object.keys(OPTS)], name)}</select>${P ? `<span class="soft">${d} of ${all.length} parts done</span>` : ''}</div>${P ? meter(d / all.length * 100) : ''}`, 'Papers VI and VII, 250 marks each. Not sure yet? Compare Anthropology and Sociology in Map, under Optional.')
    + (P || []).map(([t, l], i) => panel(esc(t), l.map((x, j) => x[0] === '#' ? `<h3>${esc(x.slice(1))}</h3>` : `<label class="check optl"><input type="checkbox" data-opt="${i}.${j}" ${tk[i + '.' + j] ? 'checked' : ''}><span>${esc(x)}</span></label>`).join(''))).join('');
}
VIEW.syllabus = () => {
  const S = study(), cov = coverage(), q = SY.q.toLowerCase().trim(), gs = topicsOf(T => /^(GS|Essay)/.test(T.p)), [d, n] = countOf(gs, cov), ac = Object.fromEntries(group(q => q.subject).map(x => [x.k, x.acc]));
  SY.p ||= currentMod(S)?.paper || 'GS 1';
  const rings = ['GS 1', 'GS 2', 'GS 3', 'GS 4', 'Essay'].map(p => { const [a, b] = countOf(gs.filter(T => T.p === p), cov), m = S.mods.filter(x => x.paper === p), dn = m.reduce((s, x) => s + x.done, 0), t = m.reduce((s, x) => s + x.n, 0); return `<div>${ring(Math.round(a / b * 100), 'var(--link)')}<span><b>${p}</b><br><span class="small soft">${a} of ${b} sub-topics<br>${dn} of ${pl(t, 'class')}</span></span></div>` }).join('');
  const top = head('Syllabus', `${d.toLocaleString('en-IN')} of ${n.toLocaleString('en-IN')} sub-topics done. Classes you log tick them off for you.`) + `<div class="papers">${rings}</div>`
    + `<div class="row syt"><input id="sy-q" type="search" value="${esc(SY.q)}" placeholder="Search the whole syllabus" aria-label="Search the whole syllabus" autocomplete="off"><select id="sy-st" aria-label="Exam stage">${optl([['all', 'Prelims and Mains'], ['P', 'Asked in Prelims'], ['M', 'Asked in Mains']], SY.st)}</select>${`<label class="check"><input type="checkbox" id="sy-todo" ${SY.todo ? 'checked' : ''}>Only what is left</label>`}<button class="btn" data-ownadd="" data-topic="1">+ Add a topic</button><button class="linkb" data-ownlist>Added by you</button></div>`;
  if (q) { const l = topicsOf(T => hit(T, q) && (SY.st === 'all' || T.st.includes(SY.st)) && (!SY.todo || cov(T.k).done.size < T.subs.length)); return top + panel(`${pl(l.length, 'topic')} found`, l.slice(0, SY.n).map((T, i) => (i && l[i - 1].sec === T.sec ? '' : `<h3>${esc(T.p)}, ${esc(T.sec)}</h3>`) + topicRow(T, cov)).join('') + (l.length > SY.n ? '<button class="btn" data-symore>Show more</button>' : '')) }
  const tabs = `<div class="chips sytabs" role="group" aria-label="Paper">${PAPER_TABS.map(([k, l]) => `<button class="chip" id="sp-${k}" data-syp="${k}" aria-pressed="${SY.p === k}">${l}</button>`).join('')}</div>`; let body;
  if (SY.p === 'opt') body = optView();
  else if (SY.p === 'off') body = panel('Official wording', `<div class="off">${SYL_OFFICIAL.map(l => /^#/.test(l) ? `<h3>${esc(l.replace(/^#+ */, ''))}</h3>` : l.startsWith('- ') ? `<p class="li">${esc(l.slice(2))}</p>` : `<p>${esc(l)}</p>`).join('')}</div>`, 'The syllabus as UPSC prints it, from your document.');
  else if (SY.p === 'facts') body = '<p class="tipb">These come from your syllabus document. Some figures were read only as search summaries, so confirm them before the exam.</p>' + SYL_FACTS.map(f => `<details class="panel mis"><summary><b>${esc(f.s)}</b></summary>${tbl(f.h.map(esc), f.r.map(r => r.map(mdLinks)), 'stack')}</details>`).join('');
  else {
    const code = S.mods.filter(m => m.paper === SY.p && secOf(m.code).length), used = new Set(code.map(m => m.code)), rest = SYL.filter(s => s.p === SY.p && !used.has(s.m)).map(s => s.s), cur = currentMod(S)?.code; SY.mod ??= cur || '';
    body = code.map(m => { const l = topicsOf(T => T.mod === m.code), [a, b] = countOf(l, cov), o = SY.mod === m.code, s = LINK[m.code]; return `<section class="panel sm"><button class="pth mh" id="sm-${m.code}" data-symod="${m.code}" aria-expanded="${o}"><span><b>${esc(m.name)}</b>${m.code === cur ? '<em>Studying now</em>' : ''}<span class="small soft">${a} of ${b} sub-topics, ${m.done} of ${pl(m.n, 'class')}</span></span><span class="pc">${Math.round(a / b * 100)}%</span></button>${meter(a / b * 100)}${o ? secHtml(secOf(m.code).map(x => x.s), cov) + (s ? `<div class="row" style="margin-top:14px"><button class="btn" data-sub="${esc(s)}">Practise PYQs</button><span class="small soft">${ac[s] == null ? '' : `Your quiz accuracy in ${esc(s)} is ${ac[s]}%`}</span></div>` : '') : ''}</section>` }).join('')
      + (rest.length ? `<section class="panel sm">${/^GS/.test(SY.p) ? '<p class="small soft">Not in your class list, so study these on your own.</p>' : ''}${secHtml(rest, cov)}</section>` : '');
  }
  return top + tabs + body;
};
function redrawSyl() { const y = scrollY, a = document.activeElement, i = a?.id, p = i === 'sy-q' ? a.selectionStart : 0; drawPage(); scrollTo(0, y); const f = i && $(i); if (f) { f.focus({ preventScroll: true }); if (i === 'sy-q') f.setSelectionRange(p, p) } }
function tickSub(k, list, on) { const T = TOPIC.get(k), h = { ...kv('syl-' + T.si, {}) }; h[T.n] = { ...h[T.n], ...Object.fromEntries(list.map(s => [s, on ? 1 : 0])) }; setKv('syl-' + T.si, h) }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, flip = (s, k) => s.has(k) ? s.delete(k) : s.add(k);
  if (d.pkpaper) { PK.paper = d.pkpaper; PK.sec = null; return redrawPicker() }
  if (d.pksec) { PK.sec = PK.sec === +d.pksec ? null : +d.pksec; return redrawPicker() }
  if (d.pkline) { const l = MAP_CLASS[d.pkline].map(byRef); PK.open = new Set(l.map(T => T.k)); PK.lines = false; redrawPicker(); return pkShow(l[0].k) }
  if ('pkmap' in d) return openPick();
  if (d.pkopen) { flip(PK.open, d.pkopen); return redrawPicker() }
  if (d.pkscope) { PK.all = d.pkscope === '1'; return redrawPicker() }
  if (d.pk) { const s = TOPIC.get(d.pk).subs[d.s], l = PK.sel[d.pk] || []; PK.sel[d.pk] = l.includes(s) ? l.filter(x => x !== s) : TOPIC.get(d.pk).subs.filter(x => x === s || l.includes(x)); if (!PK.sel[d.pk].length) delete PK.sel[d.pk]; return redrawPicker() }
  if (d.pkall) { const T = TOPIC.get(d.pkall); if (PK.sel[T.k]?.length === T.subs.length) delete PK.sel[T.k]; else PK.sel[T.k] = [...T.subs]; return redrawPicker() }
  if (d.pkdel) { delete PK.sel[d.pkdel]; redrawPicker(); return $('pk-q').focus({ preventScroll: true }) }
  if (d.syp) { SY.p = d.syp; return redrawSyl() }
  if (d.symod) { SY.mod = SY.mod === d.symod ? '' : d.symod; return redrawSyl() }
  if (d.syopen) { flip(SY.open, d.syopen); return redrawSyl() }
  if (d.sytick) { tickSub(d.sytick, [TOPIC.get(d.sytick).subs[d.s]], b.getAttribute('aria-pressed') !== 'true'); return redrawSyl() }
  if (d.syall) { const T = TOPIC.get(d.syall); tickSub(T.k, T.subs, b.textContent === 'Tick all'); return redrawSyl() }
  if ('symore' in d) { SY.n += 40; return redrawSyl() }
  if ('addsubs' in d) { UI.logMod = 'none'; UI.logN = 12; UI.edit = bare()[0]?.id || ''; drawPage(); scrollTo(0, 0) }
});
document.addEventListener('input', e => { const t = e.target; if (t.id === 'pk-q') { PK.q = t.value; redrawPicker() } if (t.id === 'sy-q') { SY.q = t.value; SY.n = 40; redrawSyl() } });
document.addEventListener('keydown', e => { if (e.target.id === 'pk-q' && e.key === 'Enter') e.preventDefault() });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'l-mod') { const o = PK.other; pickerFor(null, t.value); PK.other = o; redrawPicker() }
  if (t.id === 'sy-st') { SY.st = t.value; redrawSyl() } if (t.id === 'sy-todo') { SY.todo = t.checked; redrawSyl() }
  if (t.id === 'opt-s') { setKv('optional', t.value); redrawSyl() }
  if (t.dataset.opt) { setIn('opt-' + kv('optional', ''), t.dataset.opt, t.checked ? 1 : 0); redrawSyl() }
});
