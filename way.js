// The Bible page: what to read today, the road through all 66 books, and where each book sits in history.
// Ticks are kept per book in the setting "bible-<code>": { chapter: "2027-01-03" }, or "x" for chapters read before this page existed.
(() => {
const B = Object.fromEntries(WAY_B.map(([c, n, s, w, by, at, th, no, t, k, v]) => [c, { c, n, s, w, by, at, th, no, t, k, v }])), BASE = WAY_B.map(b => b[0]).filter(c => c !== 'PRO'), ALL = 1189, WPM = 130;
const STAGE = ['Already done', 'Strength for each day', 'How it began', 'Kings and courage', 'Jesus and the first church', 'Songs and big questions', 'The law', 'The prophets', 'Looking back, looking ahead'];
const SAY = ['', 'Short books that help you from the first day.', 'Creation, one family, and the road to freedom.', 'David, Daniel, Esther: ordinary people in hard places.', 'The full story of Jesus, and how it spread.', 'Honest prayers, for good days and bad ones.', 'Harder reading. By now you know the story behind it.', 'Warnings, and some of the greatest words of comfort.', 'The whole story once more, and how it ends.'];
const DAYPLAN = [['07:00', '07:30', 'Prayer', 'prayer'], ['07:30', '07:50', 'Bible reading', 'bible'], ['07:50', '08:00', 'Prayer', 'prayer'], ['08:00', '08:30', 'Walk', 'walk']];
const T = () => iso(new Date()), conf = () => ({ min: 20, ...kv('bible', {}) }), save = o => setKv('bible', { ...kv('bible', {}), ...o });
const marks = c => kv('bible-' + c, null) || (c === 'PRO' ? Object.fromEntries(B.PRO.t.map((_, i) => [i + 1, 'x'])) : {});
const order = () => { const o = (conf().order || BASE).filter(c => B[c]); return [...o, ...BASE.filter(c => !o.includes(c))] };
const readAt = (c, i) => marks(c)[i], isDone = (c, i) => !!readAt(c, i), count = c => B[c].t.filter((_, i) => isDone(c, i + 1)).length, full = c => count(c) === B[c].t.length;
const target = () => conf().min * WPM, minsOf = (c, l) => Math.max(1, Math.round(l.reduce((a, i) => a + B[c].k[i - 1], 0) / WPM));
// Fills one day from the chapters that are left in one book. Never two books in a day, never half a chapter.
function fill(c, left) { const l = []; let w = 0; for (const i of left) { const k = B[c].k[i - 1]; if (l.length && (w + k > target() * 1.2 || l.length > 9)) break; l.push(i); w += k; if (w >= target() * .88) break } return l }
function today() {
  const t = T(); for (const c of order()) { const left = B[c].t.map((_, i) => i + 1).filter(i => { const r = readAt(c, i); return !r || r === t }); if (!left.length) continue; if (left.every(i => isDone(c, i)) && !marks(c)[left[0]]) continue; const l = fill(c, left); return { c, l, done: l.filter(i => isDone(c, i)).length, min: minsOf(c, l) } } return null;
}
const next = () => { for (const c of order()) { const i = B[c].t.findIndex((_, j) => !isDone(c, j + 1)); if (i >= 0) return { c, i: i + 1 } } return null };
// The days to come, if today's part is read today.
function ahead() {
  const d = today(), skip = new Set(d ? d.l.map(i => d.c + i) : []), out = []; for (const c of order()) { let left = B[c].t.map((_, i) => i + 1).filter(i => !isDone(c, i) && !skip.has(c + i)); while (left.length) { const l = fill(c, left); out.push({ c, l }); left = left.slice(l.length) } } return out;
}
const finish = l => plus(new Date(), (l || ahead()).length), dates = () => { const s = {}; for (const c in B) for (const x of Object.values(marks(c))) if (x !== 'x') s[x] = (s[x] || 0) + 1; return s };
const streakB = () => { const s = dates(); let d = new Date(), n = 0; if (!s[iso(d)]) d = plus(d, -1); while (s[iso(d)]) { n++; d = plus(d, -1) } return n };
const total = () => Object.keys(B).reduce((a, c) => a + count(c), 0), run_ = l => { const o = []; for (const i of l) { const p = o.at(-1); p && p[1] === i - 1 ? p[1] = i : o.push([i, i]) } return o.map(([a, b]) => a === b ? a : `${a} to ${b}`).join(', ') }, name = (c, l) => B[c].t.length === 1 ? B[c].n : `${B[c].n} ${run_(l)}`;
const ref = (c, i, v) => `${B[c].n === 'Psalms' ? 'Psalm' : B[c].n} ${i}:${v}`;
function word() {                                                                                 // one verse from today's chapters, the same all day on every device
  const d = today(); if (!d) return null; const n = +T().replace(/-/g, ''), l = d.l.filter(i => B[d.c].v[i - 1]); let i = l.length ? l[n % l.length] : 0;
  if (!i) { const o = B[d.c].v.map((x, j) => x ? j + 1 : 0).filter(Boolean).sort((a, b) => Math.abs(a - d.l[0]) - Math.abs(b - d.l[0])); i = o[0] }
  if (i) { const [v, s] = B[d.c].v[i - 1]; return { r: ref(d.c, i, v), s, own: l.includes(i) } } return null;
}
async function tick(c, l, on) {
  const was = full(c), m = { ...marks(c) }; for (const i of l) on ? m[i] ||= T() : delete m[i]; await setKv('bible-' + c, m); window.refreshUI?.();
  if (on && !was && full(c)) { const n = next(); sheet(`<div class="bw-done"><p class="soft">Book ${Object.keys(B).filter(full).length} of 66</p><h2>You finished ${esc(B[c].n)}</h2><p>${esc(B[c].no)}</p>${n ? `<p>Next on your road: <b>${esc(B[n.c].n)}</b>. ${esc(B[n.c].th)}</p>` : '<p><b>You have read the whole Bible.</b></p>'}</div><div class="row"><button class="btn go" data-shut>Continue</button></div>`) }
}
const all = on => { const d = today(); if (d) return tick(d.c, d.l, on) };

// ---------- today ----------
const bar = (p, c = 'var(--amber)') => `<div class="bw-bar"><i style="width:${Math.min(100, p * 100)}%;background:${c}"></i></div>`;
const chRow = (c, i) => `<label class="bw-ch ${isDone(c, i) ? 'done' : ''}"><input type="checkbox" data-bch="${c}|${i}" ${isDone(c, i) ? 'checked' : ''}><span><b>${B[c].n === 'Psalms' ? 'Psalm' : 'Chapter'} ${i}</b><small>${esc(B[c].t[i - 1])}</small></span><em>${minsOf(c, [i])} min</em></label>`;
function todayCard() {
  const d = today(); if (!d) return `<section class="bw-hero"><h2>You have read the whole Bible</h2><p>All 1,189 chapters. Start again from any book with Change book.</p></section>`;
  const b = B[d.c], ok = d.done === d.l.length, A = ahead(), n = next(), on = running()?.kind === 'bible';
  return `<section class="bw-hero ${ok ? 'ok' : ''}"><div class="bw-h"><div><p>${ok ? 'Read for today' : 'Read today'}</p><h2>${esc(name(d.c, d.l))}</h2><p>About ${d.min} minutes. ${count(d.c)} of ${pl(b.t.length, 'chapter')} done in this book.</p></div><button class="btn" data-bbook>Change book</button></div>
    <div class="bw-list">${d.l.map(i => chRow(d.c, i)).join('')}</div><div class="row">${ok ? n ? `<button class="btn go" data-bmore="${n.c}|${n.i}">I read one more: ${esc(name(n.c, [n.i]))}</button>` : '' : `<button class="btn go" data-ball>I read ${d.l.length > 1 ? `all ${d.l.length}` : 'it'}</button>${on ? '<button class="btn" data-astop>Stop the timer</button>' : '<button class="btn" data-astart="bible">Start the timer</button>'}`}</div>${A[0] ? `<p class="bw-nx">${ok ? 'Tomorrow' : 'After this'}: <b>${esc(name(A[0].c, A[0].l))}</b></p>` : ''}</section>`;
}
const noteKey = () => 'bible-notes-' + T().slice(0, 4), noteB = d => kv('bible-notes-' + d.slice(0, 4), {})[d] || '';
function wordCard() {
  const w = word(), n = noteB(T()); if (!w) return '';
  return `<section class="panel bw-word"><h2>A word for today</h2><blockquote>${esc(w.s)}</blockquote><p><b>${esc(w.r)}</b>${w.own ? ', from today’s reading' : ''}</p>${n ? `<p class="bw-note">${esc(n)}</p>` : ''}<button class="btn" data-bnote="${T()}">${n ? 'Change my note' : 'Write what it says to me'}</button></section>`;
}
const story = c => { const b = B[c]; return `<dl class="bw-st"><dt>When</dt><dd>${esc(b.w)}</dd><dt>Written by</dt><dd>${esc(b.by)}</dd><dt>Where</dt><dd>${esc(b.at)}</dd><dt>Then</dt><dd>${esc(b.th)}</dd><dt>For you now</dt><dd><b>${esc(b.no)}</b></dd></dl>` };
const plan_ = () => conf().plan || DAYPLAN;
function numbers() { const A = ahead(), n = total(), f = finish(A); return `<div class="bw-nums"><div><b>${n.toLocaleString('en-IN')}</b><span>of 1,189 chapters</span>${bar(n / ALL)}</div><div><b>${Object.keys(B).filter(full).length}</b><span>of 66 books</span></div><div><b>${streakB()}</b><span>${streakB() === 1 ? 'day' : 'days'} in a row</span></div><div><b>${nice(f)}</b><span>${f.getFullYear()}, when you finish at this pace</span></div></div>` }
VIEW_('bible', () => {
  const d = today(), M = [10, 15, 20, 30, 45], m = conf().min, notes = Object.entries(kv(noteKey(), {})).sort((a, b) => a[0] < b[0] ? 1 : -1).filter(x => x[0] !== T()).slice(0, 6);
  return `${head('Bible', 'One book at a time, from your own Bible.')}${todayCard()}${numbers()}<div class="bw-two">${wordCard()}${d ? `<section class="panel"><h2>The story behind ${esc(B[d.c].n)}</h2>${story(d.c)}</section>` : ''}
    <section class="panel"><h2>My morning</h2><ol class="bw-am">${plan_().map(r => `<li><time>${clock12(tm(r[0]))}</time><b>${esc(r[2])}</b><span class="soft">${span((tm(r[1]) - tm(r[0]) + 1440) % 1440)}</span></li>`).join('')}</ol><div class="row"><button class="btn" data-bam>Change</button>${dayMode(iso(plus(new Date(), 1))) === 'time' ? '<button class="btn" data-bamadd>Add to tomorrow’s timetable</button>' : ''}</div></section>
    <section class="panel"><h2>Reading time each day</h2><div class="bw-min" role="group" aria-label="Minutes each day">${M.map(x => `<button data-bmin="${x}" aria-pressed="${x === m}">${x} min</button>`).join('')}</div><p class="soft">A missed day costs nothing. The road simply moves one day.</p></section></div>${notes.length ? panel('My notes', notes.map(([k, t]) => `<button class="v-item" data-bnote="${k}"><small>${niceY(from(k))}</small>${esc(t)}</button>`).join('')) : ''}`;
});
// The line on the dashboard
window.bibleLine = () => { const d = today(); if (!d) return ''; const ok = d.done === d.l.length; return `<div class="bw-line"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${ICO.bible}</svg><span><b>${ok ? 'Bible read for today' : esc(name(d.c, d.l))}</b><small>${ok ? esc(name(d.c, d.l)) : `Bible, about ${d.min} min`}</small></span>${ok ? '' : '<button class="btn" data-ball>I read it</button>'}<button class="linkb" data-go="bible">Open</button></div>` };

// ---------- the road ----------
const where = A => { const o = {}; A.forEach((x, i) => { (o[x.c] ??= [i, i])[1] = i }); return o };
VIEW_('broad', () => {
  const A = ahead(), W = where(A), last = c => Object.values(marks(c)).filter(x => x !== 'x').sort().at(-1) || '', o = order().filter(c => !full(c) || c === today()?.c), cur = today()?.c, groups = [{ s: 0, l: ['PRO', ...BASE.filter(c => full(c) && c !== cur).sort((a, b) => last(a) < last(b) ? -1 : 1)] }]; for (const c of o) { const g = groups.at(-1); g.s === B[c].s ? g.l.push(c) : groups.push({ s: B[c].s, l: [c] }) }
  return `${head('My road through the Bible', '66 books, 1,189 chapters, one step each day.', '<button class="btn" data-bbook>Change book</button>')}<p class="bw-fin">You finish on <b>${niceY(finish(A))}</b> if you read ${conf().min} minutes a day.</p><div class="bw-road">${groups.map((g, gi) => { const n = g.l.reduce((a, c) => a + B[c].t.length, 0), dn = g.l.reduce((a, c) => a + count(c), 0); return `<section class="bw-sg s${g.s}"><header><h2>${STAGE[g.s]}</h2><p>${esc(SAY[g.s] || 'Every book you finish comes here.')}</p><span>${dn} of ${pl(n, 'chapter')}</span></header><div class="bw-sn" data-n="${g.l.length}">${g.l.map(c => { const k = count(c), N = B[c].t.length, w = W[c]; return `<button class="bw-nd ${k === N ? 'full' : ''} ${c === cur ? 'now' : ''}" data-binfo="${c}" style="--p:${k / N * 100}%"><i>${k === N ? '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : N}</i><b>${esc(B[c].n)}</b><small>${c === cur ? 'You are here' : k === N ? 'Done' : w ? nice(plus(new Date(), w[0] + 1)) : ''}</small></button>` }).join('')}</div></section>` }).join('')}<p class="bw-end"><b>The whole Bible</b><br>${niceY(finish(A))}</p></div>`;
});
// Places the books on a winding line, and draws the line under them.
function snake() {
  document.querySelectorAll('.bw-sn').forEach((s, si, L) => {
    const W = s.clientWidth, per = Math.max(3, Math.min(6, Math.floor(W / 128))), cw = W / per, rh = 132, N = [...s.querySelectorAll('.bw-nd')], pts = N.map((_, i) => { const r = Math.floor(i / per), k = i % per; return [cw * ((r % 2 ? per - 1 - k : k) + .5), r * rh + 38] }), H = Math.ceil(N.length / per) * rh; s.style.height = H + 'px';
    N.forEach((e, i) => { e.style.left = pts[i][0] - cw / 2 + 'px'; e.style.top = pts[i][1] - 38 + 'px'; e.style.width = cw + 'px' });
    const path = l => l.map((p, i) => { if (!i) return `M${p}`; const a = l[i - 1]; if (a[1] === p[1]) return `L${p}`; const d = a[0] > W / 2 ? 1 : -1, x = a[0] + d * cw * .48; return `C${x} ${a[1]} ${x} ${p[1]} ${p}` }).join(''), last = N.findLastIndex ? N.findLastIndex(e => e.classList.contains('full') || e.classList.contains('now')) : -1;
    let g = s.querySelector('svg.bw-l'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); g.setAttribute('class', 'bw-l'); g.setAttribute('aria-hidden', 'true'); s.prepend(g) } g.setAttribute('width', W); g.setAttribute('height', H); g.innerHTML = `<path class="a" d="${path(pts)}"/><path class="b" d="${path(pts)}"/>${last > 0 ? `<path class="c" d="${path(pts.slice(0, last + 1))}"/>` : ''}`;
  });
}
let snakeRO; window.bibleMount = () => { snakeRO?.disconnect(); if (now === 'broad') { snake(); snakeRO = new ResizeObserver(snake); snakeRO.observe($('page')) } };
function bookSheet(c) {
  const b = B[c], m = marks(c), w = where(ahead())[c], cur = today()?.c === c, k = count(c), g = ERAS.find(e => e[5].includes(c));
  sheet(`<div class="bw-bk"><p class="soft">${STAGE[b.s]}</p><h2>${esc(b.n)}</h2><p>${k === b.t.length ? 'You have read all of it.' : `${k} of ${pl(b.t.length, 'chapter')} read.${w && !cur ? ` Planned for ${nice(plus(new Date(), w[0] + 1))}${w[1] > w[0] ? ' to ' + nice(plus(new Date(), w[1] + 1)) : ''}.` : ''}`}</p>${story(c)}${g ? `<p class="bw-in"><b>In India at that time:</b> ${esc(g[3])}</p>` : ''}<h3>Chapters</h3><div class="bw-chs">${b.t.map((t, i) => `<label class="bw-ch ${m[i + 1] ? 'done' : ''}"><input type="checkbox" data-bch="${c}|${i + 1}" ${m[i + 1] ? 'checked' : ''}><span><b>${i + 1}</b><small>${esc(t)}</small></span></label>`).join('')}</div></div><div class="row bw-ft">${!cur && k < b.t.length ? `<button class="btn go" data-bpick="${c}">Read this book now</button>` : ''}<button class="btn" data-shut>Close</button></div>`);
}
// From a chosen book the road goes on through the rest of its part, and the parts that were skipped come after.
function replan(c, back) {
  const old = today()?.c, o = BASE.filter(x => !full(x)), part = o.filter(x => B[x].s === B[c].s), i = part.indexOf(c), first = part.slice(i); let n = [...first, ...o.filter(x => !first.includes(x))];
  if (old && old !== c) { n = n.filter(x => x !== old); back === 'end' ? n.push(old) : n.splice(1, 0, old) } return save({ order: n });
}
function changeSheet(c = '') {
  const cur = today()?.c, l = BASE.filter(x => !full(x) && x !== cur); if (!l.length) return; const half = cur && count(cur) > 0 && !full(cur);
  sheet(`<form class="form"><h2 class="full">Which book now?</h2><label class="pick full"><span>Start from this book</span><select name="b">${STAGE.map((s, i) => { const g = l.filter(x => B[x].s === i); return g.length ? `<optgroup label="${s}">${g.map(x => `<option value="${x}" ${x === c ? 'selected' : ''}>${esc(B[x].n)}, ${pl(B[x].t.length, 'chapter')}</option>`).join('')}</optgroup>` : '' }).join('')}</select></label><label class="pick full"><span>${esc(B[cur].n)}${half ? ` (${count(cur)} of ${B[cur].t.length} read)` : ''} comes back</span><select name="w"><option value="next">Right after this book</option><option value="end">At the end of the road</option></select></label><p class="soft small full">Your ticks stay. The road and the finish date are planned again from the new book.</p><p class="err full" role="alert"></p><div class="row full"><button class="btn go">Plan again</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => { replan(f.b.value, f.w.value).then(() => window.refreshUI?.()) });
}

// ---------- then and now ----------
const ERAS = [
  ['Long before written history', 'The beginning', 'Creation, the first people, Noah and the flood, and the tower of Babel.', 'Farming villages such as Mehrgarh, and later the first towns on the Indus.', 'Writing begins in Iraq, and the pyramids rise in Egypt.', ['GEN']],
  ['About 2000 to 1700 BC', 'One family', 'Abraham leaves home with a promise. Isaac, Jacob and Joseph follow.', 'The Harappan cities are declining, after about 1900 BC.', 'King Hammurabi writes his laws in Babylon, about 1750 BC.', ['JOB']],
  ['About 1450 or 1250 BC', 'Out of Egypt', 'Moses leads the people out of slavery, through the sea and the desert.', 'The early Vedic age. The hymns of the Rig Veda are being composed.', 'Egypt is at the height of its power.', ['EXO', 'LEV', 'NUM', 'DEU']],
  ['About 1200 to 1050 BC', 'A land without a king', 'Joshua settles the land. Judges such as Deborah and Gideon rescue the people.', 'The use of iron spreads in this period.', 'Large Bronze Age kingdoms around the Mediterranean collapse.', ['JOS', 'JDG', 'RUT']],
  ['About 1050 to 930 BC', 'One kingdom', 'Saul, David and Solomon. The first temple is built in Jerusalem.', 'The later Vedic age. People clear and settle the Ganga plain.', 'Phoenician traders spread the alphabet.', ['1SA', '2SA', '1CH', 'PSA', 'PRO', 'ECC', 'SNG']],
  ['930 to 722 BC', 'A kingdom split in two', 'Elijah, Elisha, Amos and Hosea speak. Assyria takes the northern kingdom.', 'Tribal lands turn into territories, the janapadas.', 'The first recorded Olympic Games, 776 BC.', ['1KI', '2KI', 'AMO', 'HOS', 'JON', 'ISA', 'MIC']],
  ['722 to 586 BC', 'Jerusalem falls', 'Judah stands alone. Jeremiah warns. Babylon burns the temple.', 'The great states, the mahajanapadas, take shape, and towns return.', 'Babylon becomes the greatest power.', ['JER', 'LAM', 'ZEP', 'NAM', 'HAB', 'OBA', '2CH']],
  ['586 to 538 BC', 'Far from home', 'Daniel and Ezekiel live as exiles in Babylon.', 'Near the time of Mahavira and the Buddha. Scholars debate the exact dates.', 'Cyrus builds the Persian empire.', ['DAN', 'EZK']],
  ['538 to 430 BC', 'Coming home', 'The temple and the walls are built again. Esther saves her people.', 'Magadha grows strong. Persia rules Gandhara and the Indus region.', 'Greece and Persia fight at Marathon, 490 BC.', ['EZR', 'EST', 'NEH', 'HAG', 'ZEC', 'MAL', 'JOL']],
  ['430 to 5 BC', 'The quiet years', 'No new book for about 400 years.', 'Alexander reaches the Punjab in 326 BC. Then come the Mauryas and Ashoka.', 'Rome takes Jerusalem in 63 BC.', []],
  ['About 5 BC to AD 30', 'Jesus', 'Born in Bethlehem, he teaches in Galilee. The cross and the resurrection in Jerusalem.', 'The Satavahanas rule in the Deccan, and the Shakas in the north-west.', 'Augustus and then Tiberius rule Rome.', ['MAT', 'MRK', 'LUK', 'JHN']],
  ['AD 30 to 95', 'The first church', 'Peter, Paul and many others carry the message as far as Rome.', 'The Kushans rise. Roman ships trade at Muziris. By tradition, the apostle Thomas reaches Kerala in AD 52.', 'Rome destroys the temple in Jerusalem, AD 70.', ['ACT', 'JAS', 'GAL', '1TH', '2TH', '1CO', '2CO', 'ROM', 'EPH', 'PHP', 'COL', 'PHM', '1TI', '2TI', 'TIT', 'HEB', '1PE', '2PE', 'JUD', '1JN', '2JN', '3JN', 'REV']],
  ['After that, until today', 'How it reached you', 'Copied by hand for centuries, then printed and translated into thousands of languages.', 'The Tamil New Testament is printed at Tranquebar, near 1715.', 'Gutenberg prints his Bible about 1455.', []]
];
VIEW_('btime', () => { const cur = today()?.c, at = ERAS.findIndex(e => e[5].includes(cur)); return `${head('Then and now', 'Where each book sits in history, and what India was living through.')}<ol class="bw-time">${ERAS.map((e, i) => `<li class="${i === at ? 'now' : ''}"><p class="bw-yr">${e[0]}</p><div class="panel"><h2>${e[1]}</h2><p>${e[2]}</p><dl class="bw-st"><dt>India</dt><dd>${e[3]}</dd><dt>World</dt><dd>${e[4]}</dd></dl>${e[5].length ? `<div class="bw-tags">${e[5].map(c => `<button data-binfo="${c}" class="${full(c) ? 'full' : ''} ${c === cur ? 'on' : ''}">${esc(B[c].n)}</button>`).join('')}</div>` : ''}</div></li>`).join('')}</ol><p class="soft small">Early dates are traditional or approximate, and scholars differ on them.</p>` });

// ---------- buttons ----------
document.addEventListener('change', e => { const k = e.target.dataset.bch; if (!k) return; const [c, i] = k.split('|'), inSheet = e.target.closest('dialog'); e.target.closest('.bw-ch').classList.toggle('done', e.target.checked); tick(c, [+i], e.target.checked); if (inSheet) return; });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('ball' in d) all(true); if (d.bmore) { const [c, i] = d.bmore.split('|'); tick(c, [+i], true) } if (d.bmin) save({ min: +d.bmin }).then(() => window.refreshUI?.());
  if (d.binfo) bookSheet(d.binfo); if ('bbook' in d) changeSheet(); if (d.bpick) changeSheet(d.bpick);
  if (d.bnote) sheet(`<form><h2>${d.bnote === T() && word() ? esc(word().r) : niceY(from(d.bnote))}</h2>${d.bnote === T() && word() ? `<p>${esc(word().s)}</p>` : ''}<label class="pick"><span>What does it say to you?</span><textarea name="t" rows="4" maxlength="1000">${esc(noteB(d.bnote))}</textarea></label><p class="err" role="alert"></p><div class="row"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => { const k = 'bible-notes-' + d.bnote.slice(0, 4), o = { ...kv(k, {}) }, x = f.t.value.trim(); if (x) o[d.bnote] = x; else delete o[d.bnote]; setKv(k, o).then(() => window.refreshUI?.()) });
  if ('bam' in d) sheet(`<form class="form"><h2 class="full">My morning</h2>${plan_().map((r, i) => `<div class="full bw-amr"><b>${esc(r[2])}</b>${inField('a' + i, 'From', 'time', r[0], 'required')}${inField('b' + i, 'To', 'time', r[1], 'required')}</div>`).join('')}<p class="err full" role="alert"></p><div class="row full"><button class="btn go">Save</button><button type="button" class="btn" data-shut>Cancel</button></div></form>`, f => { const l = plan_().map((r, i) => [f['a' + i].value, f['b' + i].value, r[2], r[3]]); if (l.some(r => tm(r[1]) <= tm(r[0]))) return 'Each part must end after it starts.'; save({ plan: l }).then(() => window.refreshUI?.()) });
  if ('bamadd' in d) { const k = iso(plus(new Date(), 1)), l = slots(k), add = plan_().filter(r => !l.some(s => s.a < tm(r[1]) && s.b > tm(r[0]))); savePlan(k, [...l, ...add.map(r => ({ from: r[0], to: r[1], name: r[2], act: r[3] }))].sort((x, y) => tm(x.from) - tm(y.from))).then(() => { b.textContent = add.length === plan_().length ? 'Added' : add.length ? 'Added where there was space' : 'Those times are already taken'; b.disabled = true }) }
});

// ---------- the Tarun Box: a quiet verse while it rests, and a short note three times a day ----------
if (window.BOX) {
  const el = document.createElement('p'); el.id = 'bw-amb'; document.body.append(el); let was = ''; const draw = () => { if (!uid) return; const w = word(), h = w ? `${esc(w.s)}<b>${esc(w.r)}</b>` : ''; if (h !== was) el.innerHTML = was = h; el.classList.toggle('long', (w?.s.length || 0) > 170) };
  const slot = () => { const h = new Date().getHours(), k = [18, 14, 10].find(x => h >= x && h < x + 2), w = k && word(), id = T() + '-' + k; if (!w || local.get('bible-told', '') === id || document.querySelector('dialog[open]')) return; local.set('bible-told', id); OUR.note({ name: w.r, say: w.s, kind: 'msg', tone: 'word', at: new Date().toISOString(), corner: 'br' }) };
  setInterval(() => { draw(); if (uid) slot() }, 20000); setTimeout(draw, 3000);
}
function VIEW_(k, f) { if (typeof VIEW !== 'undefined') VIEW[k] = f }
window.BW = { today, all, tick, next, ahead, finish, order, word, replan, name, keys: () => ['bible', ...[today()?.c, next()?.c].filter(Boolean).map(c => 'bible-' + c)], item() { const d = today(); return d ? { k: 'bible', t: `Read ${name(d.c, d.l)}`, s: 'Bible, one book at a time', m: d.min, go: 'bible', b: 'Open' } : null }, done() { const d = today(); return !d || d.done === d.l.length } };
})();
