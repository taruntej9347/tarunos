// What is different on the NEET site: how progress is counted, the daily score, the predicted paper and the quiz pages.
// It is loaded after the shared files and replaces a few of their functions.
const SUB3 = ['Physics', 'Chemistry', 'Biology'], subOf = p => String(p).split(' ')[0], CHAPS = () => SYL.map((s, i) => ({ i, s: s.s, p: s.p, sub: subOf(s.p) }));
const me = () => kv('me', {}).name || '', sureDate = () => !!goals().sure;
const kMin = m => m < 60 ? Math.round(m) + ' min' : span(m);

// ---------- progress: counted in topics, not in classes ----------
study = function () {
  const L = logs(), G = goals(), asOf = today(), cov = coverage(), F = [], was = new Set(), by = {};
  for (const r of [...state.classes].sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.class_no - b.class_no)) for (const k in covOf(r.id)?.t || {}) if (TOPIC.has(k) && !was.has(k)) { was.add(k); F.push([r.day, k]) }
  for (const T of topicsOf(() => true)) (by[T.mod] ??= []).push(T);
  const mods = SYL.map((s, i) => { const l = by[s.m] || [], r = L.filter(x => x[2] === s.m), touched = l.filter(T => cov(T.k).done.size || cov(T.k).cls.length).length; return { code: s.m, name: s.s, paper: s.p, i, n: l.length, start: 1, end: 1, done: touched, full: l.filter(T => cov(T.k).done.size >= T.subs.length).length, rows: r, run: r.filter(x => x[6]).length, sh: r.filter(x => x[7]).length } });
  const total = mods.reduce((a, m) => a + m.n, 0), done = mods.reduce((a, m) => a + m.done, 0), first = L.length ? from(L[0][0]) : asOf, inLast = n => F.filter(x => { const k = dd(asOf, from(x[0])); return k >= 0 && k < n }).length, days = new Set([...L.map(x => x[0]), ...attempts.map(a => iso(new Date(a.end)))]), left = total - done, dP = Math.max(1, dd(from(G.pre), asOf)); let act = 0; for (let i = 0; i < 30; i++) if (days.has(iso(plus(asOf, -i)))) act++;
  return { G, L, F, mods, total, done, left, asOf, first, days, act, p7: inLast(7) / 7, p30: inLast(30) / 30, pAll: F.length / (dd(asOf, first) + 1), hours: L.reduce((a, x) => a + x[5], 0), dP, dM: 0, need: left / dP, needRev: left / Math.max(1, dP - G.buffer) };
};
planItems = function () {
  const S = study(), cur = currentMod(S), due = dueList().filter(x => dd(x.w, new Date()) <= 0), weak = weakest()[0], l = [], T0 = iso(new Date()), T = cur && nextTopic(cur.code), sc = scoreDay(T0), mis = mistakes().length;
  if (T) l.push({ k: 'class', t: `Study ${T.n}`, s: `${T.sec}, ${T.p}. ${S.F.filter(x => x[0] === T0).length} of ${S.G.classes} new topics today`, m: 60, go: 'log', b: 'Log it' });
  if (due.length) l.push({ k: 'rev', t: `Revise ${pl(due.length, 'item')} due today`, s: due.slice(0, 2).map(x => x.title).join(', '), m: 40, go: 'revision', b: 'Open' });
  l.push({ k: 'quiz', t: weak ? '20 questions, starting with ' + topicName(weak.k) : '20 questions on likely topics', s: weak ? `Your accuracy there is ${weak.acc}%. ${sc.n} of ${S.G.quizzes} quizzes done today` : `${sc.n} of ${S.G.quizzes} quizzes done today`, m: 25, quiz: 1, b: 'Start' });
  if (mis >= 5) l.push({ k: 'mist', t: 'Go through your mistakes', s: `${pl(mis, 'question')} waiting`, m: 20, go: 'mistakes', b: 'Open' });
  if (new Date().getDay() === 0) l.push({ k: 'mock', t: 'Write a predicted paper', s: '180 questions, 3 hours', m: 180, go: 'mock', b: 'Open' });
  const bib = window.BW?.item(); if (bib) l.splice(new Date().getHours() < 10 ? 0 : 1, 0, bib); if (sleepPlan()?.short) l.sort((a, b) => (b.k === 'rev') - (a.k === 'rev'));
  return l.concat(kv('tasks', []).filter(x => x.d === T0).map(x => ({ k: x.k, t: x.t, s: 'Added by you', m: x.m || 30, own: 1 })));
};
readiness = function () {
  const S = study(), t = group(() => 'x')[0], r = Math.round, all = attempts.reduce((a, x) => { const m = mark(x.ans); a[0] += m.marks; a[1] += (m.right + m.wrong) * 4; return a }, [0, 0]), q = all[1] ? Math.max(0, r(all[0] / all[1] * 100)) : 0, papers = attempts.filter(a => a.mode === 'Mock').map(a => mark(a.ans)).filter(m => m.total >= 90), best = papers.length ? r(Math.max(...papers.slice(-5).map(m => Math.max(0, m.marks) / (m.total * 4))) * 100) : 0;
  const I = [['Coverage', S.total ? r(S.done / S.total * 100) : 0, `${S.done} of ${S.total} topics started`, .3], ['Pace', r(Math.min(100, S.needRev ? S.p7 / S.needRev * 100 : 100)), `${S.p7.toFixed(1)} new topics a day this week, ${S.needRev.toFixed(1)} needed`, .2], ['Consistency', r(S.act / 30 * 100), `Studied on ${S.act} of the last 30 days`, .15], ['Quiz marks', q, t ? 'Marks you kept on the questions you answered, with −1 for each wrong one' : 'No quiz taken yet', .2], ['Full papers', best, papers.length ? 'Your best of the last five long papers' : 'No paper of 90 questions or more yet', .15]];
  const score = r(I.reduce((a, x) => a + x[1] * x[3], 0)); return { I, score, label: score >= 75 ? 'Exam ready' : score >= 55 ? 'On the way' : score >= 35 ? 'Building up' : 'Early stage' };
};
weakest = function () { return group(q => q.subject + '/' + q.topic).filter(x => x.wrong).sort((a, b) => a.acc - b.acc || b.n - a.n) };
const pickAll = refs => Object.fromEntries(refs.map(r => [r, byRef(r).subs.map((_, i) => i)]));
const likely = (sub, n = 40) => Object.entries(NF).filter(([r, f]) => f[1] != null && (!sub || SYL[r.split('.')[0]].p.startsWith(sub))).sort((a, b) => b[1][0] - a[1][0]).slice(0, n).map(x => x[0]);
weakQuiz = async function () {
  const w = weakest().slice(0, 4).flatMap(x => { const i = SYL.findIndex(s => s.s === topicName(x.k)); return i < 0 ? [] : SYL[i].t.map((_, j) => i + '.' + j) }), cov = coverage(), did = topicsOf(T => cov(T.k).done.size || cov(T.k).cls.length).map(T => T_REF.get(T.k)).filter(r => NF[r]), refs = w.length ? w : did.length >= 5 ? did : likely('', 40);
  try { const r = await TQ.build(pickAll(refs), 20); if (r.ids.length) TQ.launch(r, w.length ? 'Weak chapters' : did.length >= 5 ? 'What I studied' : 'Likely topics', { inst: true }) } catch (e) { ask('The quiz could not start', e.message, 'OK', () => {}) }
};

// ---------- the daily score ----------
const scW = () => ({ t: 40, m: 40, q: 20, ...goals().w });
function scoreDay(k) {
  const G = goals(), W = scW(), logged = state.classes.filter(r => r.day === k).reduce((a, r) => a + (+r.hours || 0) * 60, 0), min = Math.max(logged, dayTotals(k).g.study || 0), A = attempts.filter(a => iso(new Date(a.end)) === k).map(a => ({ a, m: mark(a.ans) })).filter(x => x.m.total >= 5), got = A.reduce((s, x) => s + x.m.marks, 0), max = A.reduce((s, x) => s + x.m.total * 4, 0);
  const p = { t: Math.min(1, min / 60 / G.hours), m: max ? Math.max(0, got / max) : 0, q: Math.min(1, A.length / G.quizzes) }, all = W.t + W.m + W.q || 1, pt = { t: p.t * W.t / all * 100, m: p.m * W.m / all * 100, q: p.q * W.q / all * 100 };
  return { k, min, got, max, n: A.length, qs: A.reduce((s, x) => s + x.m.total, 0), p, pt, of: { t: W.t / all * 100, m: W.m / all * 100, q: W.q / all * 100 }, s: Math.round(pt.t + pt.m + pt.q), any: min > 0 || A.length > 0 };
}
const scWord = s => s >= 80 ? 'Excellent' : s >= 60 ? 'Strong' : s >= 40 ? 'Good start' : s > 0 ? 'Keep going' : 'Not started';
function scoreCard() { const d = scoreDay(iso(new Date())); return `<div class="s3 panel mid n-sc"><h2>Today's score</h2>${ring2(d.s, d.s, 'out of 100')}<p class="small soft">${d.any ? `${kMin(d.min)} studied, ${pl(d.n, 'quiz')}` : 'Study or take a quiz to start it'}</p><button class="btn go wide" data-go="score">Details</button></div>` }
function nInsights() {
  const out = [], ch = group(q => q.subject + '/' + q.topic).filter(x => x.n >= 5).sort((a, b) => a.acc - b.acc), kinds = group(q => q.type).filter(x => x.n >= 8).sort((a, b) => a.acc - b.acc), add = (t, b) => out.push({ t, b }), si = x => SYL.findIndex(s => s.s === topicName(x.k)), tot = group(() => 'x')[0];
  const tm_ = attempts.reduce((a, x) => { const m = mark(x.ans), n = m.right + m.wrong; if (n >= 5 && x.secs) { a[0] += x.secs; a[1] += n } return a }, [0, 0]), sp = tm_[1] ? tm_[0] / tm_[1] : 0;
  if (ch[0] && ch[0].acc < 70) add(`<b>${esc(topicName(ch[0].k))}</b> is your weakest chapter: ${ch[0].acc}% of ${ch[0].n} answers.`, si(ch[0]) >= 0 ? `<button class="linkb" data-tqsec="${si(ch[0])}">Quiz on it</button>` : ''); if (ch[1] && ch[1].acc < 60) add(`Next weakest: <b>${esc(topicName(ch[1].k))}</b>, ${ch[1].acc}% of ${ch[1].n}.`, si(ch[1]) >= 0 ? `<button class="linkb" data-tqsec="${si(ch[1])}">Quiz on it</button>` : '');
  const top = ch.at(-1); if (top && top.acc >= 75) add(`<b>${esc(topicName(top.k))}</b> is your strongest: ${top.acc}% of ${top.n}.`, '');
  if (sp) add(sp > 63 ? `You take <b>${Math.round(sp)} seconds</b> on a question. NEET gives 60, so practise with the timer.` : `You take <b>${Math.round(sp)} seconds</b> on a question. NEET gives 60, so your speed is fine.`, '');
  if (tot && tot.wrong && tot.n >= 20) { const keep = (tot.right * 4 - tot.wrong) / 4; add(`Wrong answers have cost you <b>${pl(tot.wrong, 'mark')}</b>${tot.acc < 60 ? '. Skip a question when you cannot rule out at least two options' : ''}.`, '') }
  if (kinds[0] && kinds[0].acc < 60) add(`<b>${esc(kinds[0].k)}</b> questions are the hardest for you: ${kinds[0].acc}%.`, '');
  const cov = coverage(), miss = likely('', 60).find(r => { const T = byRef(r), c = cov(T.k); return !c.done.size && !c.cls.length }); if (miss) add(`<b>${esc(byRef(miss).n)}</b> is asked often (${NF[miss][1]} of the last 10 papers) and you have not studied it yet.`, `<button class="linkb" data-mt="${esc(byRef(miss).k)}">Open it</button>`);
  return out.slice(0, 6);
}
VIEW.score = () => {
  const G = goals(), d = scoreDay(iso(new Date())), W = scW(), days = Array.from({ length: 14 }, (_, i) => scoreDay(iso(plus(new Date(), i - 13)))), past = days.filter(x => x.any), wk = days.slice(-7), avg7 = Math.round(avg(wk.map(x => x.s))), ins = nInsights(), subs = group(q => q.subject).filter(x => SUB3.includes(x.k));
  const row = (n, v, k, c) => rowBar(`${n}<br><span class="small soft">${v}</span>`, `<b>${Math.round(d.pt[k])}</b> <span class="small soft">of ${Math.round(d.of[k])}</span>`, d.p[k] * 100, c);
  return head('Daily score', 'Study time, quiz marks and quizzes done, put into one number.')
    + `<div class="two">${panel('Today', `<div class="n-top">${ring2(d.s, d.s, 'out of 100')}<div><h2>${scWord(d.s)}</h2><p class="small soft">${avg7 ? `Average of the last 7 days: <b>${avg7}</b>` : 'Your average shows here after a few days'}</p></div></div>` + row('Study time', `${kMin(d.min)} of ${G.hours} hours`, 't', 'var(--form)') + row('Quiz marks', d.max ? `${d.got} of ${d.max} marks, +4 and −1` : 'No quiz yet today', 'm', 'var(--amber)') + row('Quizzes done', `${d.n} of ${G.quizzes}. A quiz counts from 5 questions`, 'q', 'var(--coral)') + `<div class="row" style="margin-top:14px"><button class="btn go" data-weak="1">Start a quiz</button><button class="btn" data-go="log">Log study</button></div>`)}
    ${panel('What this tells you', ins.length ? `<ul class="plain n-ins">${ins.map(x => `<li>${x.t} ${x.b}</li>`).join('')}</ul>` : '<p class="soft">Take a few quizzes, and your weak chapters, speed and lost marks will show here.</p>')}</div>`
    + panel('Last 14 days', past.length ? cols(days.map(x => [from(x.k).getDate(), x.s, x.s >= 60 ? '' : x.any ? 'var(--amber)' : 'var(--line)', `${nice(from(x.k))}: ${x.s}. ${kMin(x.min)}, ${pl(x.n, 'quiz')}`]), 100) + '<p class="small soft">Orange: 60 or more. Yellow: below 60.</p>' : '<p class="soft">Your days will show here.</p>')
    + (subs.length ? panel('Marks by subject', SUB3.map(s => subs.find(x => x.k === s)).filter(Boolean).map(x => rowBar(x.k, `<b>${x.acc}%</b> <span class="small soft">${x.right * 4 - x.wrong} marks from ${pl(x.n, 'answer')}</span>`, x.acc)).join('')) : '')
    + panel('My targets and weights', `<form id="score-form" class="form">${inp('w-h', 'Study hours a day', 'number', G.hours, 'min="1" max="16" step="0.5" required')}${inp('w-q', 'Quizzes a day', 'number', G.quizzes, 'min="1" max="10" required')}${inp('w-t', 'Weight of study time', 'number', W.t, 'min="0" max="100" required')}${inp('w-m', 'Weight of quiz marks', 'number', W.m, 'min="0" max="100" required')}${inp('w-n', 'Weight of quizzes done', 'number', W.q, 'min="0" max="100" required')}<button class="btn go">Save</button></form><p id="msg" class="small" role="status"></p>`, 'The weights are scaled to 100, so only their sizes against each other matter.');
};
document.addEventListener('submit', e => { if (e.target.id !== 'score-form') return; e.preventDefault(); const v = i => +$(i).value; if (!(v('w-t') + v('w-m') + v('w-n'))) return msg('Give at least one weight.'); setKv('goals', { ...kv('goals', {}), hours: v('w-h'), quizzes: v('w-q'), w: { t: v('w-t'), m: v('w-m'), q: v('w-n') } }); drawPage(); msg('Saved.') });

// ---------- quiz by chapter ----------
const NC_ = { p: '' };
VIEW.chap = () => {
  const ac = Object.fromEntries(group(q => q.topic).map(x => [x.k, x])), cov = coverage(); NC_.p ||= currentMod(study())?.paper || M_PAPERS[0]; const T0 = iso(plus(new Date(), -6)), wk = [...new Set(state.classes.filter(r => r.day >= T0).flatMap(r => Object.keys(covOf(r.id)?.t || {})))].filter(k => TOPIC.has(k));
  return head('Quiz', `${Q.length ? Q.length.toLocaleString('en-IN') + ' past questions, and' : 'New questions, with'} new ones made fresh every time.`) + (run ? `<div class="infobox row"><span style="margin-right:auto">You have an unfinished quiz: ${Object.values(run.ans).filter(Boolean).length} of ${run.ids.length} answered.</span><button class="btn go" data-nres>Continue it</button></div>` : '')
    + `<div class="n-quick"><button class="btn go" data-weak="1">${weakest().length ? 'My weak chapters' : 'Quick 20'}</button>${wk.length ? '<button class="btn" data-nwk>What I studied this week</button>' : ''}<button class="btn" data-nlik>Likely topics</button><button class="btn" data-go="mock">Predicted paper</button></div>
    <div class="chips sytabs" role="group" aria-label="Subject">${M_PAPERS.map(p => `<button class="chip" id="ncp-${M_COL[p]}" data-ncp="${esc(p)}" aria-pressed="${NC_.p === p}">${esc(p)}</button>`).join('')}</div>`
    + panel('', `<div class="n-ch">${secsOf(NC_.p).map(i => { const a = ac[SYL[i].s], f = secShare(i, cov)[2], e = NC[i][0]; return `<div><span class="dot" style="--p:${f * 100}%;${mCol(SYL[i].p)}" aria-hidden="true"></span><span><b>${esc(SYL[i].s)}</b><small class="soft">${a?.n ? `${a.acc}% of ${pl(a.n, 'answer')}` : 'No quiz yet'}. About ${e < 1 ? 'one question or none' : pl(Math.round(e), 'question')} in the paper</small></span><button class="btn" data-tqsec="${i}" aria-label="Quiz on ${esc(SYL[i].s)}">Quiz</button></div>` }).join('')}</div>`);
};
async function quickOn(refs, lab, n = 20) { try { const r = await TQ.build(pickAll(refs), n); r.ids.length ? TQ.launch(r, lab, { inst: true }) : ask('Nothing new here', 'You have answered everything on these topics. New questions are added every night.', 'OK', () => {}) } catch (e) { ask('The quiz could not start', e.message, 'OK', () => {}) } }

// ---------- past papers ----------
drawYears = function () {
  const seen = lastAnswers(), by = {}; for (const q of Q) (by[q.src] ??= []).push(q); const l = Object.entries(by).sort((a, b) => b[1][0].year - a[1][0].year || (a[0] < b[0] ? 1 : -1));
  const tile = ([n, q]) => { const d = q.filter(x => seen[x.id]).length; return `<button data-src="${esc(n)}"><b>${esc(n.replace(' (3 May, cancelled)', ' May').replace(' (Gujarati paper)', ' Gujarat'))}</b><span class="small soft">${pl(q.length, 'question')}</span><i><i style="width:${d / q.length * 100}%"></i></i></button>` }, a = l.filter(x => x[1][0].year >= 2013), b = l.filter(x => x[1][0].year < 2013);
  $('years').innerHTML = `<h1>Past papers</h1><p class="soft">Pick a paper to start it, at one minute a question. The bar shows how much you have answered.</p>${Q.length ? `<h2 style="margin-top:22px">2013 to 2026</h2><div class="yrs">${a.map(tile).join('')}</div><h2 style="margin-top:28px">2005 to 2012</h2><div class="yrs">${b.map(tile).join('')}</div><p class="small soft">Questions that need a printed drawing are missing from these papers, so they are a little shorter than the real ones.</p>` : '<p>Import the past questions in Settings first.</p><button class="btn go" data-go="settings">Settings</button>'}`;
  $('years').onclick = e => { const b = e.target.closest('[data-src]'); if (!b) return; const q = by[b.dataset.src], ids = SUB3.flatMap(s => q.filter(x => x.subject === s).map(x => x.id)); startSet(ids, b.dataset.src, ids.length * 60) };
};

// ---------- the predicted paper ----------
const PP = { v: 30, st: 'mix', n: 180, sub: '', busy: '', ...local.get('paper', {}) }, P_ST = [['mix', 'Mixed: all three recent papers'], ['s25', 'Like NEET 2025: long, with reasoning'], ['m26', 'Like May 2026: lists to match, sets of statements'], ['j26', 'Like the June 2026 re-exam: short and direct']];
const V_SAY = { 10: 'Almost everything from topics asked in 2025 and 2026.', 20: 'Mostly recent topics, with a few others.', 30: 'The closest to how recent papers were made.', 40: 'More topics that were not asked lately.', 50: 'Half from topics that the last three papers left out. Good for wide revision.' };
VIEW.mock = () => {
  const past = attempts.filter(a => a.mode === 'Mock').map(a => ({ a, m: mark(a.ans) })).filter(x => x.m.total >= 45).slice(-10), scaled = past.map(({ a, m }) => [nice(new Date(a.end)), Math.round(m.marks / (m.total * 4) * 720)]);
  return head('Predicted paper', 'A new paper each time, built from what NEET asked in the last 21 years.')
    + `<div class="two">${panel('Make a paper', `<h3>Length</h3><div class="seg n-seg" role="group" aria-label="Length">${[[180, 'Full, 180'], [90, 'Half, 90'], [45, 'One subject, 45']].map(([n, l]) => `<button data-ppn="${n}" aria-pressed="${PP.n === n}">${l}</button>`).join('')}</div>${PP.n === 45 ? `<div class="chips" style="margin-top:10px">${SUB3.map(s => `<button class="chip" data-pps="${s}" aria-pressed="${(PP.sub || 'Physics') === s}">${s}</button>`).join('')}</div>` : ''}
      <h3>Variation</h3><div class="seg n-seg" role="group" aria-label="Variation">${[10, 20, 30, 40, 50].map(v => `<button data-ppv="${v}" aria-pressed="${PP.v === v}">${v}%${v === 30 ? '<small>Best</small>' : ''}</button>`).join('')}</div><p class="small soft" aria-live="polite">${V_SAY[PP.v]}</p>
      <h3>Style</h3><select id="pp-st" aria-label="Style of the paper">${optl(P_ST, PP.st)}</select>
      <div class="row" style="margin-top:18px"><button class="btn go" id="pp-go" ${PP.busy ? 'disabled' : ''}>${PP.busy || 'Make my paper'}</button></div><p id="msg" class="small" role="status"></p>`)}
      ${panel('How it works', list(['<b>Variation</b> is the share of questions from topics that the last three papers did not ask', 'In recent papers, 66 to 78% of the questions came from topics asked in the three papers before. That is why 30% is marked best', 'Each chapter gets about as many questions as it usually has', '+4 for correct, −1 for wrong. 180 questions in 3 hours', 'You can close the page and continue later. The clock stops while it is closed']) + '<p class="small soft">This is practice. It shows what is likely, not what will come. Nobody outside NTA knows the real paper.</p>')}</div>`
    + panel('Your papers', scaled.length ? cols(scaled.map(([n, v]) => [n, v, v >= 360 ? '' : 'var(--amber)']), 720) + '<p class="small soft">Marks out of 720. Shorter papers are scaled up. Orange bars are 360 or more.</p>' : '<p class="soft">Your marks out of 720 will show here.</p>');
};
VIEW.likely = () => {
  const cov = coverage(), sub = NC_.l || 'Biology', r = likely(sub, 25), ch = SYL.map((s, i) => i).filter(i => SYL[i].p.startsWith(sub)).sort((a, b) => NC[b][0] - NC[a][0]).slice(0, 8);
  return head('What may come', 'From 4,170 past questions, 2005 to 2026.') + `<div class="chips sytabs" role="group" aria-label="Subject">${SUB3.map(s => `<button class="chip" data-nls="${s}" aria-pressed="${s === sub}">${s}</button>`).join('')}</div>`
    + `<div class="two">${panel('Chapters with the most questions', ch.map(i => rowBar(esc(SYL[i].s), `<b>about ${Math.round(NC[i][0])}</b> <span class="small soft">${NC[i][1]} to ${NC[i][2]}</span>`, NC[i][0] / NC[ch[0]][0] * 100)).join(''), 'Questions to expect in one paper, and the usual range.')}
    ${panel('Topics most likely in 2027', `<div class="n-lik">${r.map(x => { const T = byRef(x), c = cov(T.k), f = NF[x], on = c.done.size || c.cls.length; return `<button data-mt="${esc(T.k)}"><span class="pc">${Math.round(f[0] * 100)}%</span><span><b>${esc(T.n)}</b><small class="soft">${esc(T.sec)}. In ${f[1]} of the last 10 papers</small></span><em class="${on ? 'ok' : ''}">${on ? 'Started' : 'Not yet'}</em></button>` }).join('')}</div>`, 'The chance that at least one question comes from it.')}</div><p class="small soft">A topic that was skipped for long is less likely, not more. Study every chapter once before you lean on this list.</p>`;
};
document.addEventListener('change', e => { if (e.target.id === 'pp-st') { PP.st = e.target.value; ppKeep() } });
const ppKeep = () => local.set('paper', { v: PP.v, st: PP.st, n: PP.n, sub: PP.sub });
document.addEventListener('click', async e => {
  const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset, again_ = s => { const y = scrollY; drawPage(); scrollTo(0, y); document.querySelector(s)?.focus({ preventScroll: true }) };
  if (d.ncp) { NC_.p = d.ncp; return again_(`[data-ncp="${d.ncp}"]`) } if (d.nls) { NC_.l = d.nls; return again_(`[data-nls="${d.nls}"]`) } if ('nres' in d) return quiz();
  if ('nwk' in d) { const T0 = iso(plus(new Date(), -6)), t = {}; for (const r of state.classes) if (r.day >= T0) { const c = covOf(r.id)?.t; for (const k in c || {}) if (TOPIC.has(k)) t[k] = [...new Set([...(t[k] || []), ...c[k]])] } return TQ.openFor(t, 'Quiz on this week', 'This week') }
  if ('nlik' in d) return quickOn(likely('', 60), 'Likely topics', 20);
  if (d.ppn) { PP.n = +d.ppn; ppKeep(); return again_(`[data-ppn="${d.ppn}"]`) } if (d.ppv) { PP.v = +d.ppv; ppKeep(); return again_(`[data-ppv="${d.ppv}"]`) } if (d.pps) { PP.sub = d.pps; ppKeep(); return again_(`[data-pps="${d.pps}"]`) }
  if (b.id === 'pp-go') {
    PP.busy = 'Making it…'; b.disabled = true; b.textContent = PP.busy; await new Promise(r => setTimeout(r, 30)); let r; try { r = await TQ.paper({ n: PP.n, sub: PP.n === 45 ? PP.sub || 'Physics' : '', vary: PP.v, style: PP.st }) } catch (x) { PP.busy = ''; drawPage(); return msg(x.message) } PP.busy = '';
    const lab = `Predicted paper${PP.n === 45 ? ', ' + (PP.sub || 'Physics') : ''}, ${PP.v}% variation`; TQ.launch(r, lab, { limit: r.ids.length * 60 }); if (now === 'mock') drawPage();
  }
});

// ---------- the Syllabus page ----------
VIEW.syllabus = () => {
  const S = study(), cov = coverage(), q = SY.q.toLowerCase().trim(), all = topicsOf(() => true), [d, n] = countOf(all, cov), cur = currentMod(S); if (!M_PAPERS.includes(SY.p)) SY.p = cur?.paper || M_PAPERS[0]; SY.mod ??= cur?.code || '';
  const rings = M_PAPERS.map(p => { const l = all.filter(T => T.p === p), [a, b] = countOf(l, cov), m = S.mods.filter(x => x.paper === p); return `<div>${ring(Math.round(a / b * 100), `var(--m-${M_COL[p]})`)}<span><b>${p}</b><br><span class="small soft">${a} of ${b} sub-topics<br>${m.reduce((s, x) => s + x.done, 0)} of ${pl(l.length, 'topic')} started</span></span></div>` }).join('');
  const top = head('Syllabus', `${d.toLocaleString('en-IN')} of ${n.toLocaleString('en-IN')} sub-topics done. What you log ticks them off for you.`) + `<div class="papers">${rings}</div><div class="row syt"><input id="sy-q" type="search" value="${esc(SY.q)}" placeholder="Search the whole syllabus" aria-label="Search the whole syllabus" autocomplete="off"><label class="check"><input type="checkbox" id="sy-todo" ${SY.todo ? 'checked' : ''}>Only what is left</label><button class="btn" data-ownadd="" data-topic="1">+ Add a topic</button><button class="linkb" data-ownlist>Added by you</button></div>`;
  if (q) { const l = topicsOf(T => hit(T, q) && (!SY.todo || cov(T.k).done.size < T.subs.length)); return top + panel(`${pl(l.length, 'topic')} found`, l.slice(0, SY.n).map((T, i) => (i && l[i - 1].sec === T.sec ? '' : `<h3>${esc(T.p)}, ${esc(T.sec)}</h3>`) + topicRow(T, cov)).join('') + (l.length > SY.n ? '<button class="btn" data-symore>Show more</button>' : '')) }
  return top + `<div class="chips sytabs" role="group" aria-label="Subject">${M_PAPERS.map(p => `<button class="chip" id="sp-${M_COL[p]}" data-syp="${p}" aria-pressed="${SY.p === p}">${p}</button>`).join('')}</div>`
    + S.mods.filter(m => m.paper === SY.p).map(m => { const [a, b] = countOf(all.filter(T => T.mod === m.code), cov), o = SY.mod === m.code; return `<section class="panel sm"><button class="pth mh" id="sm-${m.code}" data-symod="${m.code}" aria-expanded="${o}"><span><b>${esc(m.name)}</b>${m.code === cur?.code ? '<em>Studying now</em>' : ''}<span class="small soft">${a} of ${b} sub-topics done. About ${Math.max(1, Math.round(NC[m.i][0]))} in the paper</span></span><span class="pc">${Math.round(a / b * 100)}%</span></button>${meter(a / b * 100)}${o ? secHtml([m.name], cov) + `<div class="row" style="margin-top:14px"><button class="btn go" data-tqsec="${m.i}">Quiz on this chapter</button><button class="btn" data-msec="${m.i}">See it on the map</button></div>` : ''}</section>` }).join('');
};
const chanceLine = ref => { const f = NF[ref]; return !f ? '' : f[1] == null ? '<h3>In the exam</h3><p class="soft">This chapter came back into the syllabus, so there are too few past questions to count.</p>' : `<h3>In the exam</h3><p>Asked in <b>${f[1]} of the last 10 papers</b>, ${pl(f[2], 'question')} since 2005${f[3] ? `, last in ${f[3]}` : ''}. The chance in 2027 is about <b>${Math.round(f[0] * 100)}%</b>.</p>` };

// ---------- choosing subject and chapter in the Study log ----------
const chapSel = code => { const s = SYL.find(x => x.m === code) || SYL[0]; return fld('l-pap', 'Subject', `<select id="l-pap">${optl(M_PAPERS, s.p)}</select>`) + fld('l-mod', 'Chapter', `<select id="l-mod">${optl(SYL.filter(x => x.p === s.p).map(x => [x.m, x.s]), s.m)}</select>`) };
document.addEventListener('change', e => { if (e.target.id !== 'l-pap') return; const l = SYL.filter(x => x.p === e.target.value); $('l-mod').innerHTML = optl(l.map(x => [x.m, x.s]), l[0].m); $('l-mod').dispatchEvent(new Event('change', { bubbles: true })) });

// ---------- her name ----------
const nameForm = first => panel(first ? 'Welcome' : 'My name', `<form id="me-form" class="row"><label class="pick" for="me-n" style="flex:1 1 200px"><span>What should this site call you?</span><input id="me-n" maxlength="30" value="${esc(me())}" required autocomplete="given-name"></label><button class="btn go">Save</button></form>`);
document.addEventListener('submit', e => { if (e.target.id !== 'me-form') return; e.preventDefault(); setKv('me', { ...kv('me', {}), name: $('me-n').value.trim() }); drawPage() });
for (const k of ['mains', 'calc', 'stand', 'cadre', 'news', 'reg', 'explorer', 'stages', 'repeats']) delete VIEW[k];

// The chosen subject is always in sight in the sideways rows of buttons.
const seeChip = () => document.querySelectorAll('.sytabs').forEach(r => { const c = r.querySelector('[aria-pressed=true]'); if (c) r.scrollLeft = c.offsetLeft - r.offsetLeft - 20 });
new MutationObserver(() => requestAnimationFrame(seeChip)).observe($('page'), { childList: true });
