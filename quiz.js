// Quiz: filters, attempts, results and quiz analysis.
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LET = ['a', 'b', 'c', 'd'], DIFF = ['Easy', 'Medium', 'Hard'];
const STATUS = [['all', 'All questions'], ['new', 'Not attempted yet'], ['wrong', 'Got wrong last time']];
let Q = [], byId = {}, attempts = [], run = store.get('run', null), infoOpen = false, tick = 0, revFilter = 'all';
let F = { subject: [], topic: [], difficulty: [], type: [], text: '', from: 0, to: 0, status: 'all', count: '10', shuffle: true, instant: false, ...store.get('filters', {}) };
function fromState() {
  Q = state.questions.map(r => ({ id: r.id, subject: r.subject, topic: r.topic, year: r.year, difficulty: r.difficulty, type: r.type, page: r.page, book: r.book, q: r.question, o: [r.a, r.b, r.c, r.d], a: r.answer, ex: r.explanation, src: r.source, flag: r.flag }));
  const at = Object.keys(SUBJ); Q.sort((a, b) => at.indexOf(a.subject) - at.indexOf(b.subject) || a.page - b.page);
  byId = Object.fromEntries(Q.map(q => [q.id, q]));
  attempts = state.attempts.map(r => ({ id: r.id, end: Date.parse(r.finished_at), secs: r.seconds, label: r.label, mode: r.mode, ans: r.answers })).sort((a, b) => a.end - b.end);
  if (run && Q.length && !run.ids.every(id => byId[id] || TQ.GEN(id))) { run = null; store.set('run', null) }
  TQ.add();
}

// ---------- helpers ----------
function mark(ans) {
  let right = 0, wrong = 0, skipped = 0;
  for (const id in ans) { const q = byId[id]; if (!q) continue; if (!ans[id]) skipped++; else if (ans[id] === q.a) right++; else wrong++ }
  return { right, wrong, skipped, total: right + wrong + skipped, acc: right + wrong ? Math.round(right / (right + wrong) * 100) : null, marks: right * 2 - wrong * 2 / 3 };
}
const pct = a => a === null ? '–' : a + '%';
const mins = s => s < 60 ? s + ' sec' : Math.floor(s / 60) + ' min ' + (s % 60 ? s % 60 + ' sec' : '');
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function stem(t) {
  let out = '', cells = [];
  const flush = () => { if (cells.length) out += '<table>' + cells.map(c => '<tr>' + c.map(x => `<td>${esc(x)}</td>`).join('') + '</tr>').join('') + '</table>'; cells = [] };
  for (const l of t.split('\n')) {
    if (l.includes(' | ')) { cells.push(l.split('|').map(x => x.trim())); continue }
    flush(); out += `<p${/^(\d+|[IVX]+|[A-E])\.\s/.test(l) ? ' class="n"' : ''}>${esc(l)}</p>`;
  }
  flush(); return `<div class="stem">${out}</div>`;
}
const info = (q, reveal) => q.gen ? `<div class="infobox"><p><b>A new question</b>, made from checked facts on this topic. It is not from a real UPSC paper.</p><dl><dt>Topic</dt><dd>${esc(q.topic)}</dd><dt>Type</dt><dd>${esc(q.type)}</dd></dl></div>` : `<div class="infobox"><dl>${q.year ? `<dt>Year</dt><dd><b>${q.year}</b></dd>` : ''}${q.page ? `<dt>PDF page</dt><dd><b>${q.page}</b> (printed as ${esc(q.book)})</dd>` : q.book ? `<dt>Magazine</dt><dd><b>${esc(q.book)}</b></dd>` : ''}<dt>Subject</dt><dd>${esc(q.subject)}</dd><dt>Topic</dt><dd>${esc(q.topic)}</dd><dt>Type</dt><dd>${esc(q.type)}</dd><dt>Difficulty</dt><dd>${esc(q.difficulty)}</dd><dt>Source</dt><dd>${esc(q.src)}</dd></dl>${reveal && q.flag ? `<p class="flag">${esc(q.flag)}</p>` : ''}
  <details class="fix"><summary>Correct this question</summary><div class="row"><label class="pick"><span>Difficulty</span><select data-fix="difficulty" data-q="${esc(q.id)}">${DIFF.map(d => `<option ${d === q.difficulty ? 'selected' : ''}>${d}</option>`).join('')}</select></label>${reveal ? `<label class="pick"><span>Correct answer</span><select data-fix="answer" data-q="${esc(q.id)}">${LET.map(l => `<option ${l === q.a ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}</div><p class="small soft">Saved for every future attempt.${reveal ? ' Past scores are worked out again with the new answer.' : ' You can change the answer after you submit.'}</p></details></div>`;
function options(q, mine, reveal) {
  return q.o.map((t, i) => {
    const l = LET[i], ok = reveal && l === q.a, no = reveal && l === mine && l !== q.a;
    const tag = ok ? (l === mine ? 'Your answer, correct' : 'Correct answer') : no ? 'Your answer, wrong' : '';
    return `<button class="opt${ok ? ' ok' : ''}${no ? ' no' : ''}${reveal && l === mine ? ' me' : ''}" data-l="${l}" ${reveal ? 'disabled' : `aria-pressed="${l === mine}"`}><u>${l}</u><span>${esc(t)}</span>${tag ? `<em>${tag}</em>` : ''}</button>`;
  }).join('');
}
const expl = q => q.gen ? TQ.why(q) : q.ex ? `<div class="expl"><b>Why:</b> ${esc(q.ex)}<br><span class="small soft">${esc(q.src)}</span></div>` : '';
function ask(title, text, yes, fn) { $('ask-title').textContent = title; $('ask-text').textContent = text; $('ask-yes').textContent = yes; $('ask-yes').onclick = () => { $('ask').close(); fn() }; $('ask').showModal() }
$('ask-no').onclick = () => $('ask').close();

// ---------- filters ----------
function lastAnswers() { const m = {}; for (const a of attempts) for (const id in a.ans) if (a.ans[id]) m[id] = a.ans[id]; return m }
function matching(skip) {
  const last = lastAnswers(), text = F.text.toLowerCase();
  return Q.filter(q => (skip === 'subject' || !F.subject.length || F.subject.includes(q.subject))
    && (skip === 'topic' || skip === 'subject' || !F.topic.length || F.topic.includes(q.subject + '/' + q.topic))
    && (skip === 'difficulty' || !F.difficulty.length || F.difficulty.includes(q.difficulty))
    && (skip === 'type' || !F.type.length || F.type.includes(q.type))
    && (!text || (q.q + ' ' + q.o.join(' ') + ' ' + q.topic).toLowerCase().includes(text))
    && (!F.from || q.year >= F.from) && (!F.to || (q.year && q.year <= F.to))
    && (skip === 'status' || F.status === 'all' || (F.status === 'new' ? !last[q.id] : last[q.id] && last[q.id] !== q.a)));
}
const tally = (list, f) => { const m = {}; for (const q of list) m[f(q)] = (m[f(q)] || 0) + 1; return m };
const chip = (k, v, label, n, on) => `<button class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}" ${!n && !on ? 'disabled' : ''}>${esc(label)}<i>${n}</i></button>`;
function drawFilters() {
  const subjects = [...new Set(Q.map(q => q.subject))], years = yearList();
  const tk = q => q.subject + '/' + q.topic;
  F.topic = F.topic.filter(t => F.subject.includes(t.split('/')[0]) && Q.some(q => tk(q) === t));
  const cs = tally(matching('subject'), q => q.subject), ct = tally(matching('topic'), tk), cd = tally(matching('difficulty'), q => q.difficulty);
  $('f-subject').innerHTML = subjects.map(s => chip('subject', s, s, cs[s] || 0, F.subject.includes(s))).join('');
  const topics = [...new Set(Q.filter(q => F.subject.includes(q.subject)).map(tk))];
  $('f-topic').innerHTML = topics.length ? topics.map(t => chip('topic', t, t.slice(t.indexOf('/') + 1), ct[t] || 0, F.topic.includes(t))).join('') : '<span class="soft">Choose a subject to see its topics.</span>';
  $('f-difficulty').innerHTML = DIFF.map(d => chip('difficulty', d, d, cd[d] || 0, F.difficulty.includes(d))).join('');
  const types = [...new Set(Q.map(q => q.type).filter(Boolean))], cy = tally(matching('type'), q => q.type);
  $('type-set').hidden = !types.length; $('f-type').innerHTML = types.map(t => chip('type', t, t, cy[t] || 0, F.type.includes(t))).join('');
  $('searching').hidden = !F.text; if (F.text) { $('searching').innerHTML = `<div class="infobox row"><span style="margin-right:auto">Searching for <b>${esc(F.text)}</b></span><button class="btn" id="unsearch">Remove</button></div>`; $('unsearch').onclick = () => { F.text = ''; drawFilters() } }
  const keepS = F.status, cst = STATUS.map(([k]) => { F.status = k; return matching().length }); F.status = keepS;
  $('f-status').innerHTML = STATUS.map(([k, l], i) => chip('status', k, l, cst[i], F.status === k)).join('');
  for (const [id, first] of [['from', 'Earliest'], ['to', 'Latest']]) { $('f-' + id).innerHTML = `<option value="0">${first}</option>` + years.map(y => `<option>${y}</option>`).join(''); $('f-' + id).value = F[id] }
  $('f-count').value = F.count; $('f-shuffle').checked = F.shuffle; $('f-instant').checked = F.instant;
  const n = matching().length, take = +F.count ? Math.min(+F.count, n) : n;
  $('match').innerHTML = `<b>${n}</b> question${n === 1 ? '' : 's'} found${n ? `<br><span class="soft small">You'll get ${take}</span>` : ''}`; $('start').disabled = !n;
  store.set('filters', F);
  $('resume').hidden = !run;
  if (run) { $('resume').innerHTML = `<div class="infobox"><p>You have an unfinished attempt: ${Object.values(run.ans).filter(Boolean).length} of ${run.ids.length} answered.</p><button class="btn go" id="resume-go">Continue it</button></div>`; $('resume-go').onclick = quiz }
}
$('practice').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return; const { k, v } = b.dataset;
  if (k === 'status') F.status = v; else F[k] = F[k].includes(v) ? F[k].filter(x => x !== v) : [...F[k], v];
  drawFilters(); $('f-' + k).querySelector(`[data-v="${CSS.escape(v)}"]`)?.focus();
});
for (const id of ['from', 'to']) $('f-' + id).onchange = e => { F[id] = +e.target.value; if (F.from && F.to && F.from > F.to) F[id === 'from' ? 'to' : 'from'] = F[id]; drawFilters() };
$('f-count').onchange = e => { F.count = e.target.value; drawFilters() };
$('f-shuffle').onchange = e => { F.shuffle = e.target.checked; drawFilters() };
$('f-instant').onchange = e => { F.instant = e.target.checked; drawFilters() };
$('reset').onclick = () => { Object.assign(F, { subject: [], topic: [], difficulty: [], type: [], text: '', from: 0, to: 0, status: 'all' }); drawFilters() };
function label() {
  const p = [F.subject.join(', ') || 'All subjects'];
  if (F.topic.length) p.push(F.topic.map(t => t.slice(t.indexOf('/') + 1)).join(', '));
  if (F.type.length) p.push(F.type.join(', '));
  if (F.text) p.push('Search: ' + F.text);
  if (F.difficulty.length) p.push(F.difficulty.join(', '));
  if (F.from || F.to) p.push(F.from === F.to ? F.from : `${F.from || 'earliest'} to ${F.to || 'latest'}`);
  if (F.status !== 'all') p.push(STATUS.find(s => s[0] === F.status)[1]);
  return p.join(' · ');
}
$('start').onclick = () => {
  const go = () => {
    const l = matching(); if (F.shuffle) for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] }
    begin((+F.count ? l.slice(0, +F.count) : l).map(q => q.id), label());
  };
  run ? ask('Start a new attempt?', 'Your unfinished attempt will be discarded and not saved.', 'Start new', go) : go();
};
function begin(ids, lab, limit) { run = { limit: limit || 0, id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), ids, label: lab, instant: F.instant, i: 0, secs: 0, ans: Object.fromEntries(ids.map(i => [i, ''])) }; quiz() }

// ---------- quiz ----------
function quiz() { show('quiz'); infoOpen = false; drawQ(); let last = Date.now(); tick = setInterval(() => { const n = Date.now(); run.secs += Math.min(2, (n - last) / 1000); last = n; clock(); if (run) store.set('run', run) }, 1000) }
const clock = () => { const s = run.limit ? Math.max(0, run.limit - Math.round(run.secs)) : Math.round(run.secs); if (run.limit && !s) return finish(); $('q-time').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + (run.limit ? ' left' : '') };
function drawQ() {
  if (!byId[run.ids[run.i]]) { $('q-card').innerHTML = '<p>Loading the question…</p>'; return TQ.ready(run.ids).then(() => { if (!run) return; if (!byId[run.ids[run.i]]) { const was = run.ids[run.i]; run.ids = run.ids.filter(x => byId[x]); delete run.ans[was]; run.i = 0; if (!run.ids.length) { run = null; store.set('run', null); return show('practice') } } drawQ() }, () => { $('q-card').innerHTML = '<p>This question could not be loaded. Check your internet connection and open the quiz again.</p>' }) }
  const q = byId[run.ids[run.i]], mine = run.ans[q.id], reveal = run.instant && !!mine, end = run.i === run.ids.length - 1;
  $('q-pos').innerHTML = `Question <b>${run.i + 1}</b> of ${run.ids.length}`; clock();
  $('q-info').setAttribute('aria-expanded', infoOpen);
  $('q-card').innerHTML = (infoOpen ? info(q, reveal) : '') + TQ.tagOf(q, run.tq) + stem(q.q) + options(q, mine, reveal) + (reveal ? expl(q) : '');
  $('q-prev').disabled = !run.i; $('q-next').disabled = end; $('q-clear').disabled = !mine || reveal;
  $('q-sheet').innerHTML = run.ids.map((id, i) => `<button data-i="${i}" class="${run.ans[id] ? 'done' : ''}" ${i === run.i ? 'aria-current="true"' : ''} aria-label="Question ${i + 1}${run.ans[id] ? ', answered' : ''}">${i + 1}</button>`).join('');
  store.set('run', run);
}
const go = i => { run.i = i; infoOpen = false; drawQ(); scrollTo(0, 0) };
$('q-info').onclick = () => { infoOpen = !infoOpen; drawQ() };
$('q-card').onclick = e => { const b = e.target.closest('.opt'); if (!b || b.disabled) return; run.ans[run.ids[run.i]] = b.dataset.l; drawQ(); $('q-card').querySelector(`[data-l=${b.dataset.l}]`)?.focus({ preventScroll: true }) };
$('q-prev').onclick = () => go(run.i - 1); $('q-next').onclick = () => go(run.i + 1);
$('q-clear').onclick = () => { run.ans[run.ids[run.i]] = ''; drawQ() };
$('q-sheet').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i) };
$('q-submit').onclick = () => { const left = Object.values(run.ans).filter(x => !x).length; ask('Submit this attempt?', left ? `${left} question${left > 1 ? 's are' : ' is'} unanswered and will count as skipped.` : 'You answered every question.', 'Submit', finish) };
function finish() {
  const ans = Object.fromEntries(run.ids.map(i => [i, run.ans[i]])), m = mark(ans);
  const a = { id: run.id, end: Date.now(), secs: Math.round(run.secs), label: run.label, mode: run.limit ? 'Mock' : run.instant ? 'Practice' : 'Test', ans };
  attempts.push(a); run = null; store.set('run', null);
  put('attempts', { id: a.id, finished_at: new Date(a.end).toISOString(), seconds: a.secs, label: String(a.label).slice(0, 300), mode: a.mode, total: m.total, correct: m.right, wrong: m.wrong, skipped: m.skipped, answers: ans });
  result(a);
}

// ---------- result ----------
function result(a) {
  show('result'); revFilter = 'all'; const m = mark(a.ans), w = n => `width:${m.total ? n / m.total * 100 : 0}%`;
  $('result').innerHTML = `<h1>${m.right} of ${m.total} correct</h1><p class="soft">${esc(a.label)}. ${when(a.end)}, ${mins(a.secs)}.</p>
  <div class="score"><div><b>${m.right}</b>Correct</div><div><b>${m.wrong}</b>Wrong</div><div><b>${m.skipped}</b>Skipped</div></div>
  <div class="split" aria-hidden="true"><i style="${w(m.right)};background:var(--ok)"></i><i style="${w(m.wrong)};background:var(--no)"></i><i style="${w(m.skipped)};background:var(--line)"></i></div>
  <p>Accuracy on answered questions: <b>${pct(m.acc)}</b>. UPSC marks: <b>${m.marks.toFixed(2)}</b> of ${m.total * 2} <span class="soft">(+2 for correct, −0.67 for wrong)</span></p>
  <div class="row" style="margin:20px 0 28px"><button class="btn go" id="again">Attempt these again</button>${TQ.again(a)}<button class="btn" id="new">New attempt</button></div>
  <h2>Review</h2><div class="chips tabs" id="rev-f"></div><div id="rev"></div>`;
  $('new').onclick = () => show('practice');
  $('again').onclick = () => { const f = () => begin(Object.keys(a.ans).filter(i => byId[i]), a.label); run ? ask('Start a new attempt?', 'Your unfinished attempt will be discarded and not saved.', 'Start new', f) : f() };
  const kind = id => !a.ans[id] ? 'skipped' : a.ans[id] === byId[id].a ? 'right' : 'wrong';
  const draw = () => {
    $('rev-f').innerHTML = [['all', 'All', m.total], ['wrong', 'Wrong', m.wrong], ['skipped', 'Skipped', m.skipped], ['right', 'Correct', m.right]].map(([k, l, n]) => chip('rev', k, l, n, revFilter === k)).join('');
    $('rev').innerHTML = Object.keys(a.ans).filter(id => byId[id]).map((id, i) => [id, i]).filter(([id]) => revFilter === 'all' || kind(id) === revFilter).map(([id, i]) => { const q = byId[id]; return `<div class="rev"><div class="qhead"><span>Question <b>${i + 1}</b>${a.ans[id] ? '' : ', skipped'}</span><button class="info" data-q="${esc(id)}" aria-label="Year and page number" aria-expanded="false">i</button></div><div></div>${TQ.tagOf(q, Object.keys(a.ans).some(TQ.GEN))}${stem(q.q)}${options(q, a.ans[id], true)}${expl(q)}</div>` }).join('');
  };
  draw();
  $('rev-f').onclick = e => { const b = e.target.closest('.chip'); if (b) { revFilter = b.dataset.v; draw() } };
  $('rev').onclick = e => { const b = e.target.closest('.info'); if (!b) return; const box = b.parentElement.nextElementSibling, on = !box.innerHTML; box.innerHTML = on ? info(byId[b.dataset.q], true) : ''; b.setAttribute('aria-expanded', on) };
}

// ---------- analysis ----------
function group(f) {
  const g = {}; for (const a of attempts) for (const id in a.ans) { const q = byId[id]; if (!q) continue; const k = f(q), x = g[k] ??= { k, right: 0, wrong: 0, skipped: 0 }; !a.ans[id] ? x.skipped++ : a.ans[id] === q.a ? x.right++ : x.wrong++ }
  return Object.values(g).map(x => ({ ...x, n: x.right + x.wrong, acc: x.right + x.wrong ? Math.round(x.right / (x.right + x.wrong) * 100) : null }));
}
const bars = (title, l) => `<div class="bars"><h2>${title}</h2>${l.map(x => `<div class="bar"><div><span>${esc(x.k)}</span><span><b>${pct(x.acc)}</b> <span class="soft small">${x.right}/${x.n}${x.skipped ? ', ' + x.skipped + ' skipped' : ''}</span></span></div><div class="track"><i style="width:${x.acc || 0}%"></i></div></div>`).join('')}</div>`;
let trendRO;
function drawAnalysis() {
  const el = $('analysis'); trendRO?.disconnect();
  if (!attempts.length) { el.innerHTML = '<h1>No attempts yet</h1><p class="soft">Submit your first attempt and your accuracy by subject, topic, difficulty and year will show here.</p><button class="btn go" id="first">Choose questions</button>'; $('first').onclick = () => show('practice'); return }
  const t = { right: 0, wrong: 0, skipped: 0 }; for (const a of attempts) { const m = mark(a.ans); for (const k in t) t[k] += m[k] }
  const acc = t.right + t.wrong ? Math.round(t.right / (t.right + t.wrong) * 100) : null, seen = Object.keys(lastAnswers()).filter(i => byId[i]).length;
  const by = (a, b) => (a.acc ?? 101) - (b.acc ?? 101), topics = group(q => q.topic).sort(by), weak = topics.filter(x => x.wrong).slice(0, 5);
  el.innerHTML = `<h1>${pct(acc)} accuracy so far</h1><p class="soft">${attempts.length} attempt${attempts.length > 1 ? 's' : ''}. You have answered ${seen} of ${Q.length} questions at least once.</p>
  <div class="score"><div><b>${t.right}</b>Correct</div><div><b>${t.wrong}</b>Wrong</div><div><b>${t.skipped}</b>Skipped</div></div>
  ${attempts.length > 1 ? '<h2>Accuracy by attempt</h2><svg id="trend" role="img" aria-label="Accuracy for each attempt"></svg>' : ''}
  ${weak.length ? bars('Topics to revise first', weak) : ''}
  ${bars('By subject', group(q => q.subject).sort(by))}${Q.some(q => q.type) ? bars('By question type', group(q => q.type).sort(by)) : ''}${bars('By difficulty', group(q => q.difficulty).sort((a, b) => DIFF.indexOf(a.k) - DIFF.indexOf(b.k)))}
  <details class="bars"><summary style="min-height:44px"><b>All topics</b> (${topics.length})</summary>${bars('', topics)}</details>
  <details class="bars"><summary style="min-height:44px"><b>By year</b></summary>${bars('', group(q => q.year).filter(x => x.k).sort((a, b) => b.k - a.k))}</details>
  <h2>All attempts</h2><div id="hist">${attempts.map((a, i) => [a, i]).reverse().map(([a, i]) => { const m = mark(a.ans); return `<button class="att" data-i="${i}"><span>${when(a.end)}<br><span class="soft small">${esc(a.label)}</span></span><span class="small" style="margin:0;text-align:right"><b>${m.right}/${m.total}</b><br>${m.wrong} wrong, ${m.skipped} skipped</span></button>` }).join('')}</div>`;
  $('hist').onclick = e => { const b = e.target.closest('.att'); if (b) result(attempts[+b.dataset.i]) };
  const svg = $('trend');
  if (svg) {
    const pts = attempts.map(a => mark(a.ans).acc).map((v, i) => [i + 1, v]).filter(p => p[1] !== null).slice(-30);
    const draw = () => {
      const W = svg.clientWidth, H = 190, x = i => pts.length < 2 ? W / 2 : 44 + i * (W - 70) / (pts.length - 1), y = v => 160 - v * 1.3;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const every = Math.ceil(pts.length / (W / 50));
      svg.innerHTML = [0, 50, 100].map(v => `<line x1="40" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="0" y="${y(v) + 4}" font-size="13" fill="var(--soft)">${v}%</text>`).join('')
        + `<polyline points="${pts.map((p, i) => x(i) + ',' + y(p[1])).join(' ')}" fill="none" stroke="var(--link)" stroke-width="3"/>`
        + pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p[1])}" r="5" fill="var(--link)"><title>Attempt ${p[0]}: ${p[1]}%</title></circle>${i % every ? '' : `<text x="${x(i)}" y="182" font-size="13" text-anchor="middle" fill="var(--soft)">${p[0]}</text>`}`).join('');
    };
    trendRO = new ResizeObserver(draw); trendRO.observe(svg);
  }
}

const SUBJ = {
  'Polity & Governance': ['#ebe3ff', '#33274f', '#6b35f0', '<path d="M4 16L20 6l16 10z" fill="A"/><path d="M8 19h4v12H8zM18 19h4v12h-4zM28 19h4v12h-4z" fill="A" opacity=".55"/><rect x="4" y="32" width="32" height="4" rx="1.5" fill="A"/>'],
  'Economy': ['#fff0cc', '#40341a', '#b97700', '<ellipse cx="15" cy="31" rx="11" ry="5" fill="A" opacity=".5"/><ellipse cx="15" cy="26" rx="11" ry="5" fill="A" opacity=".75"/><circle cx="25" cy="15" r="11" fill="A"/><path d="M20.5 10h9M20.5 14h9M21 10c8 0 8 7.5 0 7.500l6 5" fill="none" stroke="#fff" stroke-width="1.900"/>'],
  'History & Culture': ['#ffe2ea', '#46222e', 'var(--coral)', '<path d="M8 36V18a12 12 0 0124 0v18h-6V20a6 6 0 00-12 0v16z" fill="A"/><path d="M20 2l3 4h-6z" fill="A"/><rect x="4" y="34" width="32" height="3" rx="1.500" fill="A" opacity=".55"/>'],
  'Geography': ['#d9f0ff', '#1b3648', '#1479b8', '<circle cx="20" cy="18" r="14" fill="A" opacity=".45"/><path d="M12 8c5-1 8 2 6 6s-6 3-7 8c-6-4-5-11 1-14zM24 17c5-2 9 0 9 3-1 6-4 9-8 11-3-4-5-10-1-14z" fill="A"/><path d="M12 37h16" stroke="A" stroke-width="3" stroke-linecap="round"/>'],
  'Environment & Ecology': ['#def5dc', '#1f3a22', '#2c8a3a', '<path d="M34 5C16 5 7 13 8 26c12 3 24-3 26-21z" fill="A"/><path d="M5 36C10 25 17 18 26 13" fill="none" stroke="#1c0d05" stroke-width="2" stroke-linecap="round"/><path d="M5 36l4-8" stroke="A" stroke-width="3" stroke-linecap="round"/>'],
  'Science & Technology': ['#d8f5f0', '#173b37', '#0d857a', '<path d="M15 4h10v10l9 17a4 4 0 01-3.500 6h-21A4 4 0 016 31l9-17z" fill="A" opacity=".4"/><path d="M12 22h16l6 10a3.500 3.500 0 01-3 5H9a3.500 3.500 0 01-3-5z" fill="A"/><circle cx="17" cy="30" r="2.200" fill="#fff"/><circle cx="24" cy="27" r="1.600" fill="#fff"/>'],
  'Agriculture, IR & Misc': ['#ffe6d5', '#45291a', '#c65a17', '<path d="M20 38V14" stroke="A" stroke-width="2.500"/><path d="M20 12c-4-3-4-7 0-10 4 3 4 7 0 10zM19 21c-6 0-9-3-9-8 6 0 9 3 9 8zM21 21c6 0 9-3 9-8-6 0-9 3-9 8zM19 31c-6 0-9-3-9-8 6 0 9 3 9 8zM21 31c6 0 9-3 9-8-6 0-9 3-9 8z" fill="A"/>'],
  'Current affairs': ['', '', '', '<path d="M5 7h24v27H9a4 4 0 01-4-4z" fill="A"/><path d="M29 14h6v16a4 4 0 01-4 4h-2z" fill="A" opacity=".5"/><path d="M10 13h14M10 19h14M10 25h9" stroke="#1c0d05" stroke-width="2.200" stroke-linecap="round"/>']
};
const ring = (p, col) => `<svg class="ring" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="none" stroke="${col}" stroke-opacity=".22" stroke-width="5"/>${p ? `<circle cx="23" cy="23" r="19" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 23 23)"/>` : ''}<text x="23" y="27" text-anchor="middle">${p === null ? '–' : p + '%'}</text></svg>`;
function practise(set) { Object.assign(F, { subject: [], topic: [], difficulty: [], type: [], text: '', from: 0, to: 0, status: 'all' }, set); show('practice') }
function startSet(ids, lab, limit) { const f = () => begin(ids, lab, limit); run ? ask('Start a new attempt?', 'Your unfinished attempt will be discarded and not saved.', 'Start new', f) : f() }

function yearTiles(list) {
  const seen = lastAnswers();
  return list.map(y => { const l = Q.filter(q => q.year === y && q.subject !== 'Current affairs'), d = l.filter(q => seen[q.id]).length; return `<button data-y="${y}"><b>${y}</b><span class="small soft">${l.length} question${l.length > 1 ? 's' : ''}</span><i><i style="width:${d / l.length * 100}%"></i></i></button>` }).join('');
}
const yearList = () => [...new Set(Q.map(q => q.year))].filter(Boolean).sort((a, b) => b - a);
const yearClick = e => { const b = e.target.closest('[data-y]'); if (b) startSet(Q.filter(q => q.year === +b.dataset.y && q.subject !== 'Current affairs').map(q => q.id), b.dataset.y + ' paper', +b.dataset.y >= 2011 ? 7200 : 0) };
function drawYears() {
  const l = yearList(), a = l.filter(y => y >= 2011), b = l.filter(y => y < 2011);
  $('years').innerHTML = `<h1>Year papers</h1><p class="soft">Pick a year to start its paper. Papers from 2011 run for 2 hours, like the real exam. The bar shows how much you have answered.</p>
  <h2 style="margin-top:22px">2011 onwards: nearly full papers</h2><div class="yrs">${yearTiles(a)}</div><h2 style="margin-top:28px">Before 2011: selected questions</h2><div class="yrs">${yearTiles(b)}</div>`;
  $('years').onclick = yearClick;
}
