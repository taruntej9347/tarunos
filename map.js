// The syllabus map: the road, the mind map, connections between subjects, and choosing the optional.
// What it draws comes from syllabus.js and mapdata.js. Where you are comes from the classes you log with topics.
const M_COL = { 'GS 1': 'gs1', 'GS 2': 'gs2', 'GS 3': 'gs3', 'GS 4': 'gs4', Essay: 'ess', Prelims: 'pre', CSAT: 'csa', 'Language and interview': 'lan', Anthropology: 'ant', Sociology: 'soc' };
const M_PAPERS = Object.keys(M_COL), M_NAME = { Prelims: 'Prelims extras', 'Language and interview': 'Language, interview' }, pName = p => M_NAME[p] || p;
const M_SAY = { 'GS 1': 'Culture, history, geography, society', 'GS 2': 'Constitution, governance, world relations', 'GS 3': 'Economy, science, environment, security', 'GS 4': 'Ethics, integrity, aptitude', Essay: 'Two essays, 250 marks', Prelims: 'Maps and current affairs', CSAT: 'Qualifying paper: 33% needed', 'Language and interview': 'Qualifying papers and the personality test', Anthropology: 'Optional subject', Sociology: 'Optional subject' };
const mCol = p => `--c:var(--m-${M_COL[p]})`;
const T_AT = SYL.map((s, i) => s.t.map(t => TOPIC.get(s.s + '|' + t[0]))), T_REF = new Map(), T_LINE = new Map(), T_GRP = new Map();
T_AT.forEach((l, i) => l.forEach((T, j) => T_REF.set(T.k, i + '.' + j)));
MAP_G.forEach((gs, i) => gs.forEach((g, n) => g[2].forEach(([j, w]) => { T_LINE.set(T_AT[i][j].k, w); T_GRP.set(T_AT[i][j].k, n) })));
const byRef = r => { const [a, b] = r.split('.'); return T_AT[a]?.[b] };
const road = si => MAP_G[si].flatMap(g => g[2].map(([j]) => T_AT[si][j]));                    // the topics of one subject, in the order of the road
const secsOf = p => SYL.map((s, i) => i).filter(i => SYL[i].p === p);
const shortSec = s => s.replace(/^(Anthropology|Sociology) (I+): /, (_, a, b) => `Paper ${b}: `).replace(/^General Science: /, 'Science: ');
const MP = { v: 'way', si: null, pick: null, open: null, flow: null, fsec: '', chain: null, sel: null, cam: { x: 0, y: 0, k: 1 }, big: false, was: false };
const PYQ_OF = {}; for (const k in MAP_PYQ) for (const r of MAP_PYQ[k]) (PYQ_OF[r] ??= []).push(k);
let pyCount = null, pyLen = -1;
function pyqs(T) { if (pyLen !== Q.length) { pyLen = Q.length; pyCount = {}; for (const q of Q) { const k = q.subject + '/' + q.topic; pyCount[k] = (pyCount[k] || 0) + 1 } } return (PYQ_OF[T_REF.get(T.k)] || []).map(k => ({ k, n: pyCount[k] || 0, w: MAP_PYQ[k].length })).filter(x => x.n) }
const heat = T => { const s = pyqs(T).reduce((a, x) => a + x.n / Math.sqrt(x.w), 0); return s >= 20 ? 3 : s >= 8 ? 2 : s > 0 ? 1 : 0 };      // a group of questions shared by several topics counts for less in each
const HEAT = ['', 'Asked now and then', 'Asked often', 'Asked very often'], heatTag = T => { const h = heat(T); return h ? `<span class="mh${h} mheat" title="${HEAT[h]} in Prelims">${'<i></i>'.repeat(3)}<span>${HEAT[h]}</span></span>` : '' };
const share = (T, cov) => { const c = cov(T.k); return T.subs.filter(s => c.done.has(s)).length / T.subs.length };
const secShare = (si, cov) => { const [a, b] = countOf(T_AT[si], cov); return [a, b, a / b] };
const shortDay = d => from(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// ---------- where I am ----------
function whereIAm(cov = coverage()) {
  const cls = [...state.classes].sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.class_no - b.class_no), rank = k => { const T = TOPIC.get(k); return road(T.si).indexOf(T) }, L = [];
  for (const r of cls) { const c = covOf(r.id)?.t, own = c ? Object.keys(c).filter(k => TOPIC.has(k)) : [], t = own.length ? own : (SYL_OLD[r.topic] || []).filter(k => TOPIC.has(k)); if (t.length) L.push({ r, t: [...t].sort((a, b) => TOPIC.get(a).si - TOPIC.get(b).si || rank(a) - rank(b)), exact: own.length > 0 }) }
  const x = L.at(-1), last = cls.at(-1); if (!x) return { none: true, last };
  const T = TOPIC.get(x.t.at(-1)), subs = x.exact ? T.subs.filter(s => covOf(x.r.id).t[T.k].includes(s)) : [], R = road(T.si), i = R.indexOf(T);
  const trail = []; for (const y of L) for (const k of y.t) { const at = trail.findIndex(z => z.k === k); if (at >= 0) trail.splice(at, 1); trail.push({ k, r: y.r }) }
  const later = last && last.id !== x.r.id && cls.indexOf(last) > cls.indexOf(x.r) ? last : null;
  return { T, r: x.r, sub: subs.at(-1) || '', exact: x.exact, trail, later, next: nextSteps(T, cov, 2), skipped: R.slice(0, i).filter(t => !cov(t.k).done.size && !cov(t.k).cls.length) };
}
// What comes next, in the order of the syllabus: the rest of this topic, then the next unfinished topics.
function nextSteps(T, cov, n) {
  const out = [], left = t => t.subs.find(s => !cov(t.k).done.has(s)); if (cov(T.k).done.size && left(T)) out.push({ T, sub: left(T) });
  const R = road(T.si), p = secsOf(SYL[T.si].p), l = [...R.slice(R.indexOf(T) + 1), ...p.slice(p.indexOf(T.si) + 1).flatMap(road), ...M_PAPERS.slice(M_PAPERS.indexOf(SYL[T.si].p) + 1, 4).flatMap(q => secsOf(q).flatMap(road))];
  for (const t of l) { if (out.length >= n) break; if (left(t)) out.push({ T: t, sub: left(t) }) } return out;
}
const crumb = T => `${esc(pName(T.p))} › ${esc(shortSec(T.sec))} › ${esc(MAP_G[T.si][T_GRP.get(T.k)][0])}`;
const PIN = '<svg class="mpin" viewBox="0 0 24 30" width="24" height="30" aria-hidden="true"><path d="M12 29C12 29 22 18 22 11A10 10 0 0 0 2 11C2 18 12 29 12 29Z" fill="currentColor"/><circle cx="12" cy="11" r="4" fill="var(--on)"/></svg>';
function hereCard(H, cov) {
  const lost = bare().length, note = lost ? `<div class="mnote"><p>${H.later ? `Your newest class (${H.later.class_no}, ${shortDay(H.later.day)}) has no topic saved, so the pin cannot move past class ${H.r.class_no}. ` : ''}${pl(lost, 'class')} in your log ${lost === 1 ? 'has' : 'have'} no sub-topics yet. Add them and the map will show your real position.</p><button class="btn" data-mfill>Add topics to old classes</button></div>` : '';
  if (H.none) return `<section class="panel mhere">${PIN}<div><h2>Your pin is not on the map yet</h2><p class="soft">Log a class and choose its topics. The pin will drop there and move forward each time.</p></div><div class="row"><button class="btn go" data-go="log">Log a class</button></div>${note}</section>`;
  const T = H.T, st = (t, c, s, x, nm) => `<li class="${c}"><button data-mt="${esc(t.k)}"><b>${esc(nm || t.n)}</b><span class="small soft">${s}</span></button></li>`, before = H.trail.filter(x => x.k !== T.k).slice(-2);
  return `<section class="panel mhere" style="${mCol(T.p)}"><h2>Tarun, you came till here</h2><p class="small soft mcr">${crumb(T)}</p><ol class="mtrail">${before.map(x => st(TOPIC.get(x.k), 'was', `Class ${x.r.class_no}, ${shortDay(x.r.day)}`)).join('')}${st(T, 'now', `${H.sub ? `Up to: ${esc(H.sub)}` : 'Sub-topics not saved for this class'}<br>Class ${H.r.class_no}, ${shortDay(H.r.day)}`)}${H.next.map((x, i) => st(x.T, 'nx', (i ? 'Then' : 'Next') + (x.T === T ? ', in the same topic' : ', starting with ' + esc(x.sub)), '', x.T === T ? x.sub : '')).join('')}</ol>
    ${H.skipped.length ? `<p class="small">You passed ${pl(H.skipped.length, 'topic')} in this subject without a class: ${H.skipped.slice(0, 3).map(t => `<button class="linkb" data-mt="${esc(t.k)}">${esc(t.n)}</button>`).join(', ')}${H.skipped.length > 3 ? ` and ${H.skipped.length - 3} more` : ''}.</p>` : ''}
    <div class="row"><button class="btn go" data-msec="${T.si}">Open this road</button><button class="btn" data-mmind="${esc(T.k)}">See it on the mind map</button></div>${note}</section>`;
}
// A short line for the Study log.
function mapStrip() { ownSync(); const H = whereIAm(); if (H.none) return ''; const n = H.next[0]; return `<div class="mstrip" style="${mCol(H.T.p)}">${PIN}<span><b>You came till ${esc(H.T.n)}</b><span class="small soft">${n ? `Next: ${esc(n.sub)}${n.T === H.T ? '' : ` in ${esc(n.T.n)}`}` : 'This paper is finished'}</span></span><button class="btn" data-mopen>Map</button></div>` }

// ---------- the wheel ----------
const polar = (r, a) => [180 + r * Math.sin(a), 180 - r * Math.cos(a)].map(x => x.toFixed(1)).join(' ');
const mArc = (r0, r1, a, b) => `M${polar(r1, a)}A${r1} ${r1} 0 ${b - a > Math.PI ? 1 : 0} 1 ${polar(r1, b)}L${polar(r0, b)}A${r0} ${r0} 0 ${b - a > Math.PI ? 1 : 0} 0 ${polar(r0, a)}Z`;
function wheel(cov, H) {
  const tot = T_AT.reduce((a, l) => a + l.length + 6, 0), gap = .012; let a = 0, g = '', pin = '';
  for (const p of M_PAPERS) {
    const S = secsOf(p), w = S.reduce((x, i) => x + T_AT[i].length + 6, 0) / tot * Math.PI * 2, [d, n] = countOf(S.flatMap(i => T_AT[i]), cov), on = MP.pick === 'p' + p, mid = a + w / 2, big = w > .5;
    g += `<g style="${mCol(p)}" class="${MP.pick && !on && !S.some(i => MP.pick === 's' + i) ? 'dim' : ''}"><path class="wp" data-mw="p${p}" d="${mArc(62, 92, a + gap / 2, a + w - gap / 2)}"/>${big ? `<text x="${polar(77, mid).split(' ')[0]}" y="${+polar(77, mid).split(' ')[1] + 4}" text-anchor="middle" class="wt">${p.replace('Anthropology', 'Anth').replace('Sociology', 'Soc')}</text>` : ''}`;
    let b = a; for (const i of S) { const v = (T_AT[i].length + 6) / tot * Math.PI * 2, f = secShare(i, cov)[2], b0 = b + gap / 2, b1 = b + v - gap / 2; g += `<path class="ws ${MP.pick === 's' + i ? 'on' : ''}" data-mw="s${i}" d="${mArc(97, 162, b0, b1)}"/>${f ? `<path class="wf" d="${mArc(97, 97 + Math.max(3, 65 * f), b0, b1)}"/>` : ''}`; if (H.T?.si === i) pin = `<g class="wpin" transform="translate(${polar(166, b + v / 2)})"><circle r="11"/><circle r="4.500"/></g>`; b += v } g += '</g>'; a += w;
  }
  const S = MP.pick?.[0] === 's' ? +MP.pick.slice(1) : null, P = MP.pick?.[0] === 'p' ? MP.pick.slice(1) : null, L = S != null ? T_AT[S] : P ? secsOf(P).flatMap(i => T_AT[i]) : topicsOf(T => /^(GS|Essay)/.test(T.p)), [d, n] = countOf(L, cov), pc = d / n * 100;
  return `<section class="panel mwheel"><h2>The whole syllabus on one wheel</h2><p class="small soft">Inner ring: papers. Outer ring: subjects, wider when they have more topics. Colour grows outward as you finish.</p><svg viewBox="0 0 360 360" role="group" aria-label="Wheel of papers and subjects">${g}${pin}<text x="180" y="180" text-anchor="middle" class="wc">${pc && pc < 10 ? pc.toFixed(1) : Math.round(pc)}%</text><text x="180" y="201" text-anchor="middle" class="wd">${MP.pick ? 'done' : 'of GS, Essay'}</text></svg>
    <div class="mpick" style="${S != null ? mCol(SYL[S].p) : P ? mCol(P) : ''}" aria-live="polite">${MP.pick ? `<span><b>${esc(S != null ? shortSec(SYL[S].s) : pName(P))}</b><span class="small soft">${S != null ? esc(pName(SYL[S].p)) + ', ' : ''}${pl(L.length, 'topic')}, ${d} of ${pl(n, 'sub-topic')} done</span></span>${S != null ? `<button class="btn go" data-msec="${S}">Open</button>` : `<button class="btn" data-mline="${esc(P)}">Subjects</button>`}` : '<span class="soft">Tap any part of the wheel. The white dot shows where you are.</span>'}</div></section>`;
}
function lines(cov, H) {
  MP.open ??= H.T?.p || 'GS 1';
  return `<section class="mlines"><h2>Papers and subjects, in syllabus order</h2>${M_PAPERS.map(p => {
    const S = secsOf(p), [d, n] = countOf(S.flatMap(i => T_AT[i]), cov), o = MP.open === p;
    return `<div class="panel mline ${o ? 'open' : ''}" style="${mCol(p)}" id="ml-${M_COL[p]}"><button class="pth" data-mpaper="${esc(p)}" aria-expanded="${o}"><i class="mbig" aria-hidden="true"></i><span><b>${esc(pName(p))}</b><span class="small soft">${M_SAY[p]}</span></span><span class="pc">${Math.round(d / n * 100)}%</span></button>${o ? `<ol>${S.map(i => { const [a, b, f] = secShare(i, cov), hot = T_AT[i].filter(T => heat(T) === 3).length; return `<li class="${H.T?.si === i ? 'now' : f === 1 ? 'full' : ''}"><button data-msec="${i}"><span class="dot" style="--p:${f * 100}%" aria-hidden="true"></span><span><b>${esc(shortSec(SYL[i].s))}</b><span class="small soft">${pl(T_AT[i].length, 'topic')}, ${a} of ${b} sub-topics done${hot ? `. ${pl(hot, 'topic')} asked very often` : ''}</span>${H.T?.si === i ? '<em>You are here</em>' : ''}</span></button></li>` }).join('')}</ol>` : ''}</div>`;
  }).join('')}</section>`;
}

// ---------- the road through one subject ----------
function roadView(cov, H) {
  const si = MP.si, s = SYL[si], R = road(si), [d, n] = countOf(R, cov), hi = H.T?.si === si ? R.indexOf(H.T) : -1, nx = H.next?.find(x => x.T !== H.T)?.T, same = secsOf(s.p), at = same.indexOf(si), off = MAP_OFF[si]; let k = -1;
  const stop = T => { k++; const f = share(T, cov), c = cov(T.k), cl = [...new Set(c.cls)].sort((a, b) => a - b), here = k === hi, x = Math.round(24 + 20 * Math.sin(k * .85)), st = f === 1 ? 'full' : f || cl.length ? 'part' : k < hi ? 'skip' : 'new'; return `<li class="${st} ${here ? 'now' : ''}" style="--x:${x}px" data-k="${k}"><span class="mnode" style="--p:${f * 100}%">${here ? PIN : f === 1 ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : ''}</span><button data-mt="${esc(T.k)}">${here ? '<em>You are here</em>' : nx === T ? '<em class="n">Next</em>' : ''}<b>${esc(T.n)}</b><span class="ml">${esc(T_LINE.get(T.k))}</span><span class="mmeta small soft"><span>${Math.round(f * T.subs.length)} of ${T.subs.length} done</span>${cl.length ? `<span>Class ${cl.slice(-3).join(', ')}</span>` : st === 'skip' ? '<span>No class yet</span>' : ''}${heatTag(T)}</span></button></li>` };
  return `<div style="${mCol(s.p)}" class="mroadp"><button class="linkb mup" data-mup>‹ Whole syllabus</button><section class="panel mhead"><span class="mtag">${esc(pName(s.p))}</span><h2>${esc(shortSec(s.s))}</h2><p class="soft">${pl(MAP_G[si].length, 'stage')}, ${pl(R.length, 'topic')}. ${d} of ${pl(n, 'sub-topic')} done.</p>${meter(d / n * 100, 'var(--c)')}<div class="row"><button class="btn" data-mmind="s${si}">Mind map</button><button class="btn" data-mlinks="${si}">Links</button></div>
    <details class="moff"><summary>What UPSC itself prints</summary>${off ? `<ul class="plain">${off.map(i => `<li>${esc(SYL_OFFICIAL[i].replace(/^- */, ''))}</li>`).join('')}</ul><p class="small soft">These lines are the official syllabus. The topics below break them into parts you can study and tick.</p>` : `<p>Part ${esc(MAP_OPT_AT[si])} of the official ${esc(s.p)} syllabus. The full official wording is in Topics, under Optional.</p>`}</details></section>
    <div class="mroad" id="mroad"><svg aria-hidden="true"></svg>${MAP_G[si].map((g, i) => `<div class="mstage"><span>${i + 1}</span><h3>${esc(g[0])}</h3>${g[1] ? `<small>${esc(g[1])}</small>` : ''}</div><ol>${g[2].map(([j]) => stop(T_AT[si][j])).join('')}</ol>`).join('')}</div>
    <div class="row mends">${at ? `<button class="btn" data-msec="${same[at - 1]}">‹ ${esc(shortSec(SYL[same[at - 1]].s))}</button>` : ''}${same[at + 1] != null ? `<button class="btn go" data-msec="${same[at + 1]}">${esc(shortSec(SYL[same[at + 1]].s))} ›</button>` : ''}</div></div>`;
}
function drawRoad() {
  const box = $('mroad'); if (!box) return; const svg = box.firstElementChild, o = box.getBoundingClientRect(), P = [...box.querySelectorAll('.mnode')].map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, e.parentElement] });
  svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`); svg.style.height = o.height + 'px'; const now_ = P.findIndex(p => p[2].classList.contains('now'));
  const curve = l => l.map(([x, y], i) => i ? `C${l[i - 1][0]} ${(l[i - 1][1] + y) / 2} ${x} ${(l[i - 1][1] + y) / 2} ${x} ${y}` : `M${x} ${y}`).join('');
  svg.innerHTML = `<path class="r0" d="${curve(P)}"/><path class="r1" d="${curve(P)}"/>${now_ > 0 ? `<path class="r2" d="${curve(P.slice(0, now_ + 1))}"/>` : ''}`;
}

// ---------- one topic, opened ----------
function topicSheet(k, keep) {
  ownSync(); const T = TOPIC.get(k); if (!T) return; const cov = coverage(), c = cov(k), ref = T_REF.get(k), H = whereIAm(cov), R = road(T.si), i = R.indexOf(T), n = T.subs.filter(s => c.done.has(s)).length, y = keep && $('sheet')?.scrollTop, foc = keep && document.activeElement?.id;
  const cls = state.classes.filter(r => c.cls.includes(r.class_no)).sort((a, b) => a.class_no - b.class_no), py = pyqs(T), ac = Object.fromEntries(group(q => q.subject + '/' + q.topic).map(x => [x.k, x.acc])), fl = MAP_FLOW.map((f, i) => [f, i]).filter(([f]) => f[2].some(s => s[0] === ref));
  const ov = (MAP_OV[ref] || []).map(byRef), back = Object.keys(MAP_OV).filter(r => MAP_OV[r].includes(ref)).map(byRef), news = mentions(T), go = (t, w) => t ? `<button type="button" class="btn" data-mt="${esc(t.k)}">${w}</button>` : '';
  const d = sheet(`<div class="mtop" style="${mCol(T.p)}"><p class="small mcr">${crumb(T)}</p><h2>${esc(T.n)}</h2><p>${esc(T_LINE.get(k))}</p><div class="row">${stageTag(T.st)}${H.T === T ? '<span class="mtag">You are here</span>' : ''}${heatTag(T)}</div>
    <h3>Sub-topics: ${n} of ${T.subs.length} done</h3><p class="small soft">Classes you log tick these. You can also tap to tick.</p><div class="chips">${T.subs.map((s, i) => `<button type="button" class="chip" id="mk-${i}" data-mtick="${i}" data-mk="${esc(k)}" aria-pressed="${c.done.has(s)}">${esc(s)}</button>`).join('')}<button type="button" class="chip add" data-ownadd="${esc(k)}">+ Add a sub-topic</button></div><button type="button" class="btn go" data-tqt="${esc(k)}" style="margin-top:14px">Quiz on this topic</button>
    ${cls.length ? `<h3>Your classes</h3><p>${cls.map(r => `Class ${r.class_no} (${shortDay(r.day)})`).join(', ')}</p>` : ''}
    ${py.length ? `<h3>Past Prelims questions</h3>${py.map(x => `<div class="mpy"><span><b>${esc(topicName(x.k))}</b><span class="small soft">${pl(x.n, 'question')} in your bank${x.w > 1 ? `, shared with ${pl(x.w - 1, 'other topic')}` : ''}${ac[x.k] == null ? '' : `. Your accuracy: ${ac[x.k]}%`}</span></span><button type="button" class="btn" data-mpy="${esc(x.k)}">Practise</button></div>`).join('')}` : ''}
    ${fl.length ? `<h3>Where it connects</h3>${fl.map(([f, i]) => { const at = f[2].findIndex(s => s[0] === ref), a = f[2][at - 1], b = f[2][at + 1]; return `<button type="button" class="mconn" data-mflow="${i}"><b>${esc(f[0])}</b><span class="small soft">${a ? `Comes from ${esc(byRef(a[0]).n)}. ` : ''}${b ? `Leads to ${esc(byRef(b[0]).n)}.` : ''}</span></button>` }).join('')}` : ''}
    ${ov.length || back.length ? `<h3>${ov.length ? 'You also study this in GS' : 'Helps your optional too'}</h3><div class="chips">${[...ov, ...back].map(t => `<button type="button" class="chip" style="${mCol(t.p)}" data-mt="${esc(t.k)}"><i class="mbul"></i>${esc(t.n)}<i>${esc(pName(t.p))}</i></button>`).join('')}</div>` : ''}
    ${news.length ? `<h3>Headlines that mention it</h3>${news.map(x => `<p class="mnews">${link(x, '')}<span class="small soft">${esc(x.s)}, ${shortDay(x.d)}</span></p>`).join('')}` : ''}
    <div class="row mshf">${go(R[i - 1], '‹ Previous')}${go(R[i + 1], 'Next topic ›')}</div></div>`);
  d.classList.add('msheet'); d.dataset.k = k; if (keep) { d.scrollTop = y; foc && $(foc)?.focus({ preventScroll: true }) }
  const m = iso(new Date()).slice(0, 7); if (!keep && !CA.months[m]) loadMonth(m).then(() => { if ($('sheet')?.open && $('sheet').dataset.k === k && mentions(T).length) topicSheet(k, true) }, () => {});
}
// Headlines with the same words: only phrases of two words or more, or short forms such as RTI, so that common words do not match.
function mentions(T) {
  const w = [T.n, ...T.subs].flatMap(s => s.split(/[(),;:]| and /)).map(s => s.trim()).filter(s => /^[A-Z]{3,}$/.test(s) || (/\S \S/.test(s) && s.length > 9)); if (!w.length) return []; const re = new RegExp('\\b(' + w.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'i'), sh = w.filter(s => /^[A-Z]{3,}$/.test(s));
  return Object.values(CA.months).flatMap(m => m.l).filter(x => { const m = x.t.match(re); return m && (!sh.some(s => s.toLowerCase() === m[0].toLowerCase()) || sh.includes(m[0])) }).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 3);
}

// ---------- the mind map ----------
// One branch is open at each level, so there is always room to read. Node names: r, p<paper>, s<subject>, g<s.branch>, t<s.topic>, u<s.topic.sub>.
const kids = id => { const v = id.slice(1); return id === 'r' ? M_PAPERS.map(p => 'p' + p) : id[0] === 'p' ? secsOf(v).map(i => 's' + i) : id[0] === 's' ? MAP_G[v].map((_, i) => `g${v}.${i}`) : id[0] === 'g' ? (([s, g]) => MAP_G[s][g][2].map(([j]) => `t${s}.${j}`))(v.split('.')) : id[0] === 't' ? byRef(v).subs.map((_, i) => `u${v}.${i}`) : [] };
const chainTo = T => ['r', 'p' + T.p, 's' + T.si, `g${T.si}.${T_GRP.get(T.k)}`, 't' + T_REF.get(T.k)];
function chainOf(id) { const v = id.slice(1); return id === 'r' ? ['r'] : id[0] === 'p' ? ['r', id] : id[0] === 's' ? ['r', 'p' + SYL[v].p, id] : id[0] === 'g' ? ['r', 'p' + SYL[v.split('.')[0]].p, 's' + v.split('.')[0], id] : chainTo(byRef(id[0] === 't' ? v : v.split('.').slice(0, 2).join('.'))) }
function nodeInfo(id, cov) {
  const v = id.slice(1), pct_ = l => { const [a, b] = countOf(l, cov); return [a / b, `${a} of ${pl(b, 'sub-topic')} done`] };
  if (id === 'r') { const l = topicsOf(T => /^(GS|Essay)/.test(T.p)); return ['UPSC syllabus', ...pct_(l), '', 'Every paper of the exam, and both your optionals.'] }
  if (id[0] === 'p') return [pName(v), ...pct_(secsOf(v).flatMap(i => T_AT[i])), v, M_SAY[v]];
  if (id[0] === 's') return [shortSec(SYL[v].s), ...pct_(T_AT[v]), SYL[v].p, pl(T_AT[v].length, 'topic')];
  if (id[0] === 'g') { const [s, g] = v.split('.'), x = MAP_G[s][g]; return [x[0], ...pct_(x[2].map(([j]) => T_AT[s][j])), SYL[s].p, x[1] || pl(x[2].length, 'topic')] }
  const T = byRef(v.split('.').slice(0, 2).join('.')); if (id[0] === 't') return [T.n, ...pct_([T]), T.p, T_LINE.get(T.k)];
  const s = T.subs[v.split('.')[2]], on = cov(T.k).done.has(s); return [s, +on, on ? 'Done' : 'Not done yet', T.p, 'Part of ' + T.n];
}
function mindView() { return `<section class="panel mmind ${MP.big ? 'big' : ''}" id="mm"><div class="mmbar"><button class="btn go" data-mmhere>${PIN}Where I am</button><span></span><button class="icb2" data-mmz="-1" aria-label="Zoom out">−</button><button class="icb2" data-mmz="1" aria-label="Zoom in">+</button><button class="btn" data-mmbig>${MP.big ? 'Close' : 'Full screen'}</button></div><div class="mmc" id="mmc" tabindex="-1"><div class="mmw" id="mmw"></div></div><div class="mmi" id="mmi" aria-live="polite"></div></section><p class="small soft">Tap a box to open its branch. Drag to move, pinch to zoom.</p>` }
function drawMind(jump) {
  const w = $('mmw'); if (!w) return; const cov = coverage(), H = whereIAm(cov), hs = H.T ? new Set(chainTo(H.T)) : new Set(); MP.chain ??= H.T ? chainTo(H.T).slice(0, 3) : ['r']; MP.sel = MP.chain.at(-1);
  const C = $('mmc'), W = C.clientWidth, HT = C.clientHeight, cw = W < 620 ? 148 : 204, gap = W < 620 ? 32 : 64, cols_ = [['r'], ...MP.chain.map(kids).filter(l => l.length)];
  w.innerHTML = '<svg aria-hidden="true"></svg>' + cols_.map((l, d) => l.map(id => { const [t, f, s, p] = nodeInfo(id, cov), on = MP.chain.includes(id); return `<button class="mn ${on ? 'on' : ''} ${f === 1 ? 'full' : ''} ${hs.has(id) ? 'here' : ''} ${MP.pm ? pmClass(id) : ''} l${id[0]}" data-mn="${esc(id)}" style="${p ? mCol(p) : '--c:var(--form)'};left:${d * (cw + gap)}px;width:${cw}px" ${kids(id).length ? `aria-expanded="${on}"` : ''}><span class="dot" style="--p:${f * 100}%" aria-hidden="true"></span><span>${esc(t)}</span></button>` }).join('')).join('');
  const el = {}, pos = {}; w.querySelectorAll('.mn').forEach(e => el[e.dataset.mn] = e); let mid = 0, cable = '';
  cols_.forEach((l, d) => { const hs_ = l.map(id => el[id].offsetHeight), tot = hs_.reduce((a, b) => a + b + 8, -8); let y = mid - tot / 2; if (d && l.length > 1) { const pi = MP.chain[d - 1]; y = pos[pi].m - tot / 2 } l.forEach((id, i) => { el[id].style.top = y + 'px'; pos[id] = { x: d * (cw + gap), y, m: y + hs_[i] / 2 }; y += hs_[i] + 8 }); if (d) { const a = pos[MP.chain[d - 1]]; for (const id of l) { const b = pos[id], x0 = a.x + cw, x1 = b.x; cable += `<path class="${MP.chain.includes(id) ? 'on' : ''}" style="${el[id].getAttribute('style').split(';')[0]}" d="M${x0} ${a.m}C${x0 + gap / 2} ${a.m} ${x1 - gap / 2} ${b.m} ${x1} ${b.m}"/>` } } const nxt = MP.chain[d]; if (pos[nxt]) mid = pos[nxt].m });
  w.firstElementChild.innerHTML = cable;
  const last = MP.chain.at(-1), ks = kids(last), a = pos[last]; if (jump !== false) { const show_ = ks.length ? ks : [last], top = Math.min(a.y, pos[show_[0]].y), bot = Math.max(a.y + el[last].offsetHeight, pos[show_.at(-1)].y + el[show_.at(-1)].offsetHeight), k = Math.max(W < 620 ? .74 : .7, Math.min(1, (HT - 24) / (bot - top))), need = (cw * 2 + gap) * k, lead = W < 620 ? Math.max(6, (W - need) / 2) : Math.max(24, Math.min(a.x * k + 24, W - need - 40)); MP.cam = { k, x: lead - a.x * k, y: (bot - top) * k <= HT - 16 ? HT / 2 - (top + bot) / 2 * k : Math.min(HT / 2 - a.m * k, 12 - top * k) } }
  camera(jump); if (MP.pm) return pmBar(cov); const [t, , s, p, line] = nodeInfo(MP.sel, cov), T = MP.sel[0] === 't' ? byRef(MP.sel.slice(1)) : null, si = MP.sel[0] === 's' ? +MP.sel.slice(1) : null;
  $('mmi').innerHTML = `<span style="${p ? mCol(p) : ''}"><b>${esc(t)}</b><span class="small soft">${esc(line)}<br>${esc(s)}</span></span>${T ? `<button class="btn" data-mt="${esc(T.k)}">Details</button>` : si != null ? `<button class="btn" data-msec="${si}">Road</button>` : ''}`;
}
function camera(smooth) { const w = $('mmw'); if (!w) return; w.classList.toggle('glide', smooth === true); w.style.transform = `translate(${MP.cam.x}px,${MP.cam.y}px) scale(${MP.cam.k})` }
function zoomAt(f, cx, cy) { const c = MP.cam, k = Math.max(.35, Math.min(2, c.k * f)), r = k / c.k; MP.cam = { k, x: cx - (cx - c.x) * r, y: cy - (cy - c.y) * r } }
function mindTouch() {
  const c = $('mmc'); if (!c) return; const P = new Map(); let moved = 0, from_ = 0; const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  c.addEventListener('pointerdown', e => { P.set(e.pointerId, at(e)); if (P.size === 1) { moved = 0; from_ = at(e) } });
  c.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId)) return; const old = P.get(e.pointerId), n = at(e); if (P.size === 2) { const o = [...P].find(x => x[0] !== e.pointerId)[1], d0 = Math.hypot(old[0] - o[0], old[1] - o[1]), d1 = Math.hypot(n[0] - o[0], n[1] - o[1]); if (d0 > 10) zoomAt(d1 / d0, (n[0] + o[0]) / 2, (n[1] + o[1]) / 2); MP.cam.x += (n[0] - old[0]) / 2; MP.cam.y += (n[1] - old[1]) / 2; moved = 99 }
    else { moved = Math.max(moved, Math.hypot(n[0] - from_[0], n[1] - from_[1])); if (moved > 6) { if (!c.hasPointerCapture(e.pointerId)) { c.setPointerCapture(e.pointerId); const s = n; P.set(e.pointerId, s); MP.cam.x += n[0] - from_[0]; MP.cam.y += n[1] - from_[1]; camera(false); return } MP.cam.x += n[0] - old[0]; MP.cam.y += n[1] - old[1] } }
    P.set(e.pointerId, n); if (moved > 6) camera(false);
  });
  const up = e => { P.delete(e.pointerId); MP.dragged = moved > 6; if (MP.dragged) setTimeout(() => { MP.dragged = false }, 60) }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomAt(Math.exp(-e.deltaY / 200), ...at(e)); camera(false) }, { passive: false }); c.addEventListener('scroll', () => { c.scrollLeft = c.scrollTop = 0 });
}

// ---------- connections ----------
const flowSecs = f => [...new Set(f[2].map(s => +s[0].split('.')[0]))];
function flowView(cov) {
  const N = SYL.map((s, i) => i).filter(i => MAP_FLOW.some(f => flowSecs(f).includes(i))).sort((a, b) => M_PAPERS.indexOf(SYL[a].p) - M_PAPERS.indexOf(SYL[b].p) || a - b), ang = Object.fromEntries(N.map((i, n) => [i, n / N.length * Math.PI * 2])), at = (i, r = 140) => polar(r, ang[i]).split(' ').map(Number), F = MP.fsec === '' ? null : +MP.fsec, act = MP.flow != null ? MAP_FLOW[MP.flow] : null, inA = new Set(act ? flowSecs(act) : F != null ? [F, ...MAP_FLOW.filter(f => flowSecs(f).includes(F)).flatMap(flowSecs)] : N);
  let ch = ''; const seen = new Set(); MAP_FLOW.forEach((f, n) => f[2].forEach((s, j) => { if (!j) return; const a = +f[2][j - 1][0].split('.')[0], b = +s[0].split('.')[0]; if (a === b) return; const on = act ? act === f : F != null && (a === F || b === F), id = a + '-' + b + on; if (seen.has(id)) return; seen.add(id); const [x, y] = at(a, 130), [u, v] = at(b, 130); ch += `<path class="${on ? 'on' : act || F != null ? 'off' : ''}" style="${mCol(SYL[b].p)}" d="M${x} ${y}Q180 180 ${u} ${v}"/>` }));
  const l = MAP_FLOW.map((f, i) => [f, i]).filter(([f]) => F == null || flowSecs(f).includes(F));
  return `<section class="panel mwheel"><h2>How subjects feed each other</h2><p class="small soft">Mains questions often mix papers. Each line joins two subjects through one story below.</p><svg viewBox="0 0 360 360" role="group" aria-label="Circle of connected subjects"><g class="chords">${ch}</g>${N.map(i => { const [x, y] = at(i); return `<g style="${mCol(SYL[i].p)}" class="${inA.has(i) ? '' : 'dim'}"><circle class="cd ${F === i ? 'on' : ''}" cx="${x}" cy="${y}" r="7"/><path class="hit" data-mfs="${i}" d="${mArc(118, 172, ang[i] - Math.PI / N.length, ang[i] + Math.PI / N.length)}"/></g>` }).join('')}</svg>
    <div class="mleg">${M_PAPERS.filter(p => N.some(i => SYL[i].p === p)).map(p => `<span style="${mCol(p)}"><i></i>${esc(pName(p))}</span>`).join('')}</div><label class="pick" for="mf-s"><span>Show the connections of</span><select id="mf-s">${optl([['', 'All subjects'], ...N.map(i => [i, `${pName(SYL[i].p)}: ${shortSec(SYL[i].s)}`])], MP.fsec)}</select></label></section>
    <div class="mflows">${l.map(([f, i]) => { const o = MP.flow === i; return `<section class="panel mfl ${o ? 'open' : ''}" id="mf-${i}"><button class="pth" data-mfo="${i}" aria-expanded="${o}"><span><b>${esc(f[0])}</b><span class="small soft">${esc(f[1])}</span><span class="mdots" aria-hidden="true">${f[2].map(s => `<i style="${mCol(byRef(s[0]).p)}"></i>`).join('')}</span></span></button>${o ? `<ol>${f[2].map(([r, w]) => { const T = byRef(r), h = share(T, cov); return `<li style="${mCol(T.p)}" class="${h === 1 ? 'full' : ''}"><button data-mt="${esc(T.k)}"><span class="mtag">${esc(pName(T.p))}</span><b>${esc(w)}</b><span class="small soft">${esc(T.n)}${h ? `, ${Math.round(h * 100)}% done` : ''}</span></button></li>` }).join('')}</ol><p class="small soft">Practice: answer the question above in 150 words, using one point from each step.</p>` : ''}</section>` }).join('')}</div>`;
}

// ---------- choosing the optional ----------
const OPT2 = {
  Anthropology: { fit: ['You like science, diagrams and exact facts', 'Human evolution and genetics sound interesting', 'You want a large part of the syllabus to stay the same every year'], hard: ['Biology and genetics need steady memory work', 'Less of it is reused in GS and Essay'], ans: 'Exact terms, drawings, tribe case studies', taste: ['Fossil ancestors', 'Kinship', 'Tribal situation in India'], app: 4170, rec: 329 },
  Sociology: { fit: ['You like ideas, debate and asking why people behave as they do', 'Caste, gender, villages and cities interest you', 'You want help with GS 1, GS 2 and Essay as well'], hard: ['Thinkers and theories are abstract at first', 'Answers need examples from today, so keep reading'], ans: 'Thinkers, concepts and Indian examples', taste: ['Karl Marx', 'Perspectives on caste', 'Sociology and common sense'], app: 4168, rec: 350 }
};
function optionalView(cov) {
  const X = Object.keys(OPT2), R = X.map(x => { const S = secsOf(x), T = S.flatMap(i => T_AT[i]), refs = T.map(t => MAP_OV[T_REF.get(t.k)] || []), gs = new Set(refs.flat()), by = {}; for (const r of gs) { const p = byRef(r).p; by[p] = (by[p] || 0) + 1 } const ts = kv('opt-taste', {})[x] || {}, sum = OPT2[x].taste.map(n => ts[n]).filter(Boolean); return { x, S, T, sub: countOf(T, cov), linked: refs.filter(l => l.length).length, gs, by, ts, avg: sum.length ? sum.reduce((a, b) => a + b, 0) / sum.length : 0, cnt: sum.length, o: OPT2[x] } }), mx = Math.max(...R.flatMap(r => Object.values(r.by))), chosen = kv('optional', '');
  const row = (h, f) => `<div class="mo-h">${h}</div>${R.map(r => `<div style="${mCol(r.x)}">${f(r)}</div>`).join('')}`, bio = R[0].S.filter(i => /human origins|biology/.test(SYL[i].s)).reduce((a, i) => a + T_AT[i].length, 0), done = R.every(r => r.cnt === 3), d = R[0].avg - R[1].avg;
  return `<section class="panel"><h2>Anthropology or Sociology?</h2><p class="soft">Both are on the map in full. Read the comparison, then try three topics from each and give marks. Your marks matter more than anyone's advice.</p><div class="mo">${R.map(r => `<div class="mo-t" style="${mCol(r.x)}"><b>${r.x}</b>${chosen === r.x ? '<em>Chosen</em>' : ''}</div>`).join('')}
    ${row('Size on this map', r => `<b>${pl(r.T.length, 'topic')}</b><span class="small soft">${r.sub[1]} sub-topics in ${pl(r.S.length, 'subject')}</span>`)}
    ${row('Topics that also help GS', r => `<b>${r.linked} of ${r.T.length}</b>${meter(r.linked / r.T.length * 100, 'var(--c)')}<div class="mo-b">${['GS 1', 'GS 2', 'GS 3', 'GS 4'].map(p => `<span style="${mCol(p)}"><small>${p}</small><i style="width:${(r.by[p] || 0) / mx * 100}%"></i><small>${r.by[p] || 0}</small></span>`).join('')}</div>`)}
    ${row('Science in it', r => r.x === 'Anthropology' ? `<b>${bio} of ${r.T.length} topics</b><span class="small soft">Evolution, prehistory, genetics and growth</span>` : '<b>None</b><span class="small soft">Theory and Indian society</span>')}
    ${row('How you answer', r => `<span>${r.o.ans}</span>`)}
    ${row('It may suit you if', r => list(r.o.fit))}${row('The hard part', r => list(r.o.hard))}
    ${row('Selected, 2020 to 2022', r => `<b>${(r.o.rec / r.o.app * 100).toFixed(1)}%</b><span class="small soft">${r.o.rec} of ${r.o.app.toLocaleString('en-IN')} who wrote Mains with it</span>`)}</div>
    <p class="small soft">The selection figures are from UPSC annual reports, as added up by LotusArise. They are almost equal, so do not choose on that. The GS count shows links marked on this map, not an official figure.</p></section>
    <section class="panel"><h2>Try before you choose</h2><p class="soft">Read each topic for about 30 minutes. Then mark how much you enjoyed it: 1 is boring, 5 is "I want more".</p><div class="mtaste">${R.map(r => `<div style="${mCol(r.x)}"><h3>${r.x}${r.cnt ? `: ${r.avg.toFixed(1)} of 5` : ''}</h3>${r.o.taste.map(n => { const T = r.T.find(t => t.n === n); return `<div class="mts"><button class="linkb" data-mt="${esc(T.k)}">${esc(n)}</button><span role="group" aria-label="Marks for ${esc(n)}">${[1, 2, 3, 4, 5].map(v => `<button data-mrate="${r.x}|${esc(n)}|${v}" id="mr-${r.x}-${T_REF.get(T.k)}-${v}" aria-label="${v}" aria-pressed="${r.ts[n] === v}">${v}</button>`).join('')}</span></div>` }).join('')}</div>`).join('')}</div>
    <p aria-live="polite"><b>${!done ? `${pl(6 - R[0].cnt - R[1].cnt, 'topic')} left to mark.` : Math.abs(d) < .5 ? 'Your marks are very close. Compare the "hard part" of each, and pick the one you can revise three times.' : `You enjoyed ${d > 0 ? 'Anthropology' : 'Sociology'} more, by ${Math.abs(d).toFixed(1)}. That is a good sign for a subject worth 500 marks.`}</b></p>
    <div class="row">${X.map(x => `<button class="btn ${chosen === x ? 'go' : ''}" data-mopt="${x}" aria-pressed="${chosen === x}">${chosen === x ? `${x} chosen` : `Choose ${x}`}</button>`).join('')}</div><p class="small soft">You can change it at any time. Nothing is lost.</p></section>
    <section class="mlines">${X.map(x => `<h2 style="margin-top:18px">${x}</h2><div class="panel mline open" style="${mCol(x)}"><ol>${secsOf(x).map(i => { const [a, b, f] = secShare(i, cov); return `<li><button data-msec="${i}"><span class="dot" style="--p:${f * 100}%" aria-hidden="true"></span><span><b>${esc(shortSec(SYL[i].s))}</b><span class="small soft">${pl(T_AT[i].length, 'topic')}, ${a} of ${b} sub-topics done</span></span></button></li>` }).join('')}</ol></div>`).join('')}</section>`;
}

// ---------- the page ----------
const M_VIEWS = [['way', 'My road'], ['mind', 'Mind map'], ['link', 'Links'], ['opt', 'Optional']];
VIEW.map = () => {
  const cov = coverage(), H = whereIAm(cov), top = head('Syllabus map', 'See every subject, where you are, and what comes next.') + `<div class="seg mseg" role="group" aria-label="What to show">${M_VIEWS.map(([k, l]) => `<button id="mv-${k}" data-mv="${k}" aria-pressed="${MP.v === k}">${l}</button>`).join('')}</div>`;
  return `<div id="map">${MP.v === 'way' && MP.si != null ? roadView(cov, H) : top + (MP.v === 'way' ? `<div class="mtwo">${hereCard(H, cov)}${wheel(cov, H)}</div>${lines(cov, H)}` : MP.v === 'mind' ? mindView() : MP.v === 'link' ? flowView(cov) : optionalView(cov))}</div>`;
};
let mapRO;
function mapMount() { mapRO?.disconnect(); if (MP.v === 'way' && MP.si != null) { drawRoad(); mapRO = new ResizeObserver(drawRoad); mapRO.observe($('mroad')) } if (MP.v === 'mind') { let w = 0; mindTouch(); mapRO = new ResizeObserver(() => { const c = $('mmc'); if (c && c.clientWidth + c.clientHeight !== w) { w = c.clientWidth + c.clientHeight; drawMind('fit') } }); mapRO.observe($('mmc')) } document.fonts?.ready.then(() => { if (now === 'map') drawRoad() }) }
const redrawMap = keep => { if (now !== 'map') return; const y = scrollY, f = document.activeElement?.id; drawPage(); scrollTo(0, keep ? y : 0); if (keep && f) $(f)?.focus({ preventScroll: true }) };
function openMap(o) { Object.assign(MP, o); if (now === 'map') redrawMap(); else show('map') }
// Back inside the map: first out of full screen, then from a subject to the whole syllabus.
function mapBack() { if (MP.big) { MP.big = false; redrawMap(true); return true } if (MP.v === 'way' && MP.si != null) { const from_ = MP.si; MP.si = null; MP.open = SYL[from_].p; redrawMap(); $('ml-' + M_COL[MP.open])?.scrollIntoView({ block: 'start' }); return true } return false }
function openRoad(si) { $('sheet')?.close(); openMap({ v: 'way', si, big: false }); const e = document.querySelector('.mroad .now'); if (e) setTimeout(() => e.scrollIntoView({ block: 'center' }), 60) }

document.addEventListener('click', e => {
  const w = e.target.closest?.('[data-mw],[data-mfs]'); if (w) { if (w.dataset.mw) { MP.pick = MP.pick === w.dataset.mw ? null : w.dataset.mw; return redrawMap(true) } MP.fsec = MP.fsec === w.dataset.mfs ? '' : w.dataset.mfs; MP.flow = null; return redrawMap(true) }
  const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset;
  if (d.mv) { MP.v = d.mv; MP.big = false; return redrawMap() }
  if ('mopen' in d) return openMap({ v: 'way', si: null });
  if (d.mt) return topicSheet(d.mt);
  if (d.mtick) { const T = TOPIC.get(d.mk); tickSub(d.mk, [T.subs[d.mtick]], b.getAttribute('aria-pressed') !== 'true'); topicSheet(d.mk, true); if (now === 'map') MP.v === 'mind' ? drawMind(false) : redrawMap(true); return }
  if (d.mpy) { $('sheet').close(); const [s, t] = [d.mpy.slice(0, d.mpy.indexOf('/')), topicName(d.mpy)]; return practise({ subject: [s], topic: [d.mpy] }) }
  if (d.msec) return openRoad(+d.msec);
  if ('mup' in d) return void mapBack();
  if (d.mpaper) { MP.open = MP.open === d.mpaper ? '' : d.mpaper; return redrawMap(true) }
  if (d.mline) { MP.open = d.mline; redrawMap(true); return $('ml-' + M_COL[d.mline]).scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  if (d.mmind) { const T = TOPIC.get(d.mmind); return openMap({ v: 'mind', si: null, chain: T ? chainTo(T) : chainOf(d.mmind) }) }
  if (d.mlinks) return openMap({ v: 'link', si: null, flow: null, fsec: MAP_FLOW.some(f => flowSecs(f).includes(+d.mlinks)) ? d.mlinks : '' });
  if (d.mflow) { $('sheet').close(); openMap({ v: 'link', si: null, big: false, fsec: '', flow: +d.mflow }); return $('mf-' + d.mflow)?.scrollIntoView({ block: 'start' }) }
  if (d.mfo) { MP.flow = MP.flow === +d.mfo ? null : +d.mfo; return redrawMap(true) }
  if (d.mn) { if (MP.dragged) return; const id = d.mn; if (MP.pm) return pmTap(id); if (id[0] === 'u') return topicSheet(byRef(id.slice(1).split('.').slice(0, 2).join('.')).k); MP.chain = id === MP.chain.at(-1) && id !== 'r' ? chainOf(id).slice(0, -1) : chainOf(id); drawMind(true); return document.querySelector(`[data-mn="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }) }
  if ('mmhere' in d) { const H = whereIAm(); MP.chain = H.T ? chainTo(H.T) : ['r']; if (MP.pm) MP.foc = null; return drawMind(true) }
  if (d.mmz) { const c = $('mmc'); zoomAt(d.mmz > 0 ? 1.25 : .8, c.clientWidth / 2, c.clientHeight / 2); return camera(true) }
  if ('mmbig' in d) { MP.big = !MP.big; $('mm').classList.toggle('big', MP.big); b.textContent = MP.big ? 'Close' : 'Full screen'; return }
  if ('mfill' in d) { UI.logMod = 'none'; UI.logN = 12; const id = bare().at(-1)?.id || ''; show('log'); UI.edit = id; drawPage(); return scrollTo(0, 0) }
  if (d.mrate) { const [x, n, v] = d.mrate.split('|'), t = kv('opt-taste', {}); setKv('opt-taste', { ...t, [x]: { ...t[x], [n]: +v } }); return redrawMap(true) }
  if (d.mopt) { setKv('optional', kv('optional', '') === d.mopt ? '' : d.mopt); return redrawMap(true) }
});
document.addEventListener('change', e => { if (e.target.id === 'mf-s') { MP.fsec = e.target.value; MP.flow = null; redrawMap(true) } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && now === 'map' && MP.big && !document.querySelector('dialog[open]')) mapBack() });
