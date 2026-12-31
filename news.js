// Current affairs: headlines collected by the GitHub job (news.py), sorted into GS 1 to 4.
// The headlines are public. What you save, move or note stays in your own database.
const PAPERS = { 1: ['GS 1', 'Culture, history, geography, society'], 2: ['GS 2', 'Polity, governance, international relations'], 3: ['GS 3', 'Economy, environment, science, security'], 4: ['GS 4', 'Ethics and integrity'], 0: ['Not sorted', 'Pick a paper for the ones that matter'] };
const CA = { months: {}, status: null, state: '', day: '', gs: 'all', all: {}, at: 0 };
const newsBase = () => {
  if (window.NEWS_URL) return window.NEWS_URL;
  const m = location.hostname.match(/^([\w-]+)\.github\.io$/i), repo = location.pathname.split('/')[1];   // read straight from the repository, so new headlines need no site rebuild
  return m ? `https://raw.githubusercontent.com/${m[1]}/${repo && !/\.html$/.test(repo) ? repo : location.hostname}/HEAD/news/` : 'news/';
};
const getNews = async f => { const r = await fetch(newsBase() + f, { cache: 'no-cache' }); if (r.status === 404) return null; if (!r.ok) throw new Error('news ' + r.status); const d = await r.json(); return Array.isArray(d) ? d.filter(x => !/[\u0900-\u097f]/.test(x.t)) : d };          // headlines in Hindi are not shown
async function loadMonth(m) {
  if (CA.months[m]?.fresh) return;
  try { const l = await getNews(m + '.json') || []; CA.months[m] = { l, fresh: true }; if (l.length) devSet(uid + ':news:' + m, l) }
  catch (e) { CA.months[m] = { l: CA.months[m]?.l || await devGet(uid + ':news:' + m) || [] }; throw e }
}
async function openNews(force) {
  if (CA.state === 'loading') return;
  if (force || Date.now() - CA.at > 6e5) { CA.at = Date.now(); for (const m of Object.values(CA.months)) m.fresh = false; CA.status = null }
  const day = CA.day || iso(new Date()), want = [...new Set([day, ...stripDays().map(iso)].map(d => d.slice(0, 7)))];
  if (CA.status && want.every(m => CA.months[m]?.fresh)) return;
  CA.state = 'loading';
  try { const s = await getNews('status.json'); CA.status = s || { none: true }; await Promise.all([...new Set(want)].map(loadMonth)); CA.state = '' }
  catch { for (const m of want) if (!CA.months[m]) await loadMonth(m).catch(() => {}); CA.state = 'offline'; CA.status ??= {} }
  if (!CA.day) CA.day = latestDay() || iso(new Date());
  redrawNews();
}
const latestDay = () => Object.values(CA.months).flatMap(m => m.l).reduce((a, x) => x.d > a ? x.d : a, '');
function redrawNews() { if (now !== 'news') return; const f = document.activeElement?.id, bx = document.querySelector('.board')?.scrollLeft, typing = document.activeElement?.matches?.('[data-newsnote]'); if (typing) { $('ca').outerHTML = newsPanel(); return } const y = scrollY; drawPage(); scrollTo(0, y); if (bx) document.querySelector('.board')?.scrollTo(bx, 0); if (f) $(f)?.focus({ preventScroll: true }) }
const savedNote = i => state.notes.some(n => n.id === 'ca-' + i);
const TI = {
  'Art and culture': '<path d="M4 20h16M6 20v-7M10 20v-7M14 20v-7M18 20v-7M5 13h14M7 13l1-4h8l1 4M9 9l3-5 3 5"/>',
  'History': '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  'Geography': '<path d="M3 19l6-11 4 7 2-3 6 7zM17 7.500a1.800 1.800 0 1 0 0-.1"/>',
  'Society': '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9.500" r="2.200"/><path d="M3.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M16 14.200c2.700 0 4.500 1.700 4.500 4.300"/>',
  'Polity': '<path d="M3 10l9-6 9 6zM5 10v8M9.700 10v8M14.300 10v8M19 10v8M3 20h18"/>',
  'Governance': '<rect x="5" y="4.500" width="14" height="16" rx="2.500"/><path d="M9 3h6v3H9zM8.500 11.500l1.500 1.500 2.500-3M8.500 17h7M14.500 12h1.500"/>',
  'Health and education': '<path d="M12 20s-8-4.700-8-10.500A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 20 9.500C20 15.300 12 20 12 20zM12 10v5M9.500 12.500h5"/>',
  'International relations': '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>',
  'Economy': '<path d="M4 20h16M6.500 20v-5M11 20V11M15.500 20v-6M20 20V8M5 10l5-4 4 3 6-5M16.500 4H20v3.500"/>',
  'Agriculture': '<path d="M12 21V8M12 8c-2-1.500-2-3.500 0-5.500 2 2 2 4 0 5.500zM12 13c-3 0-4.500-1.500-4.800-4.300C10 9 11.700 10.300 12 13zM12 13c3 0 4.500-1.500 4.800-4.300C14 9 12.300 10.300 12 13zM12 18.500c-3 0-4.500-1.500-4.800-4.300 2.800.3 4.500 1.600 4.800 4.300zM12 18.500c3 0 4.500-1.500 4.800-4.300-2.800.3-4.500 1.600-4.800 4.300z"/>',
  'Environment': '<path d="M5 19C4 10 9 4.500 20 4c.500 11-5 16-13 14M4 21c2-5 6-8.500 11-11"/>',
  'Science and tech': '<circle cx="12" cy="12" r="1.600"/><ellipse cx="12" cy="12" rx="9" ry="3.700"/><ellipse cx="12" cy="12" rx="9" ry="3.700" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.700" transform="rotate(120 12 12)"/>',
  'Internal security': '<path d="M12 3l7.500 2.500V11c0 5-3 8-7.500 10-4.500-2-7.500-5-7.500-10V5.500zM8.800 12l2.300 2.300 4.200-4.600"/>',
  'Disaster management': '<path d="M12 4l9 16H3zM12 10v5M12 17.500v.1"/>',
  'Integrity in public life': '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>',
  'Ethics and values': '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
  '': '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2h-1M7 9h7M7 12.500h7M7 16h4"/>'
};
const LEADTOPIC = { 1: 'Art and culture', 2: 'Polity', 3: 'Economy', 4: 'Integrity in public life', 0: '' };
const svgI = (p, n = 22) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const topicIcon = (x, n) => svgI(TI[x.k] || TI[LEADTOPIC[x.g]] || TI[''], n);
const readKey = d => 'news-read-' + d, isRead = x => !!kv(readKey(x.d), {})[x.i];
const DEEP = /editorial|opinion|explained/i;
const dayList = day => { const moved = kv('news-gs', {}); return (CA.months[day.slice(0, 7)]?.l || []).filter(x => x.d === day).map(x => ({ ...x, g: moved[x.i] ?? x.g, k: x.i in moved && moved[x.i] !== x.g ? '' : x.k })) };
function stripDays() { const t = from(iso(new Date())), c = from(CA.day || iso(t)), end = dd(t, c) > 6 ? plus(c, 3) : t; return Array.from({ length: 7 }, (_, i) => plus(end, i - 6)) }
const link = (x, cls) => `<a class="${cls}" data-caread="${esc(x.i)}" href="${esc(/^https?:/.test(x.u) ? x.u : '#')}" target="_blank" rel="noopener noreferrer">${esc(x.t)}</a>`;
const saveBtn = (x, words) => { const on = savedNote(x.i); return `<button class="${words ? 'btn' : 'icb'}" id="nt-${esc(x.i)}" data-canote="${esc(x.i)}" ${on ? 'disabled' : ''} title="${on ? 'In your notes' : 'Add to notes'}" ${words ? '' : `aria-label="${on ? 'In your notes' : 'Add to notes'}"`}>${words ? (on ? 'In your notes' : 'Add to notes') : `<svg viewBox="0 0 24 24" width="20" height="20" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" aria-hidden="true"><path d="M6.500 4h11v16L12 16l-5.500 4z"/></svg>`}</button>` };
const readBtn = x => { const on = isRead(x); return `<button class="icb" id="rd-${esc(x.i)}" data-catick="${esc(x.i)}" aria-pressed="${on}" aria-label="Mark as read" title="${on ? 'Read' : 'Mark as read'}">${svgI('<path d="M5 12.500l4.500 4.500L19 7.500"/>', 20)}</button>` };
const moveSel = x => `<select id="mv-${esc(x.i)}" data-camove="${esc(x.i)}" aria-label="Paper for: ${esc(x.t)}">${optl([[1, 'GS 1'], [2, 'GS 2'], [3, 'GS 3'], [4, 'GS 4'], [0, 'Not sorted']], x.g)}</select>`;
const story = (x, lead) => `<article class="story g${x.g} ${lead ? 'lead' : ''} ${isRead(x) ? 'read' : ''}">${lead ? `<div class="big" aria-hidden="true">${topicIcon(x, 190)}</div>` : ''}<div class="stop"><span class="tic">${topicIcon(x)}</span><span><b>${esc(x.k || PAPERS[x.g][0])}</b><span class="soft small">${esc(x.s)}</span></span></div>${link(x, 'hl')}<div class="sfoot">${moveSel(x)}<span>${readBtn(x)}${saveBtn(x)}</span></div></article>`;
const VIEWS = { cards: 'Cards', board: 'Board', one: 'One at a time' };

function newsPanel() {
  const day = CA.day || iso(new Date()), all = dayList(day), sorted = all.filter(x => x.g), view = local.get('ca-view', 'cards'), at = CA.status?.at, todayK = iso(new Date());
  const bad = (CA.status?.sources || []).filter(s => s.state !== 'ok' && s.state !== 'empty'), names = [...new Set(bad.map(s => s.s))];
  const list = CA.gs === 'all' ? sorted : all.filter(x => x.g === +CA.gs), done = list.filter(isRead).length, loose = all.length - sorted.length;
  const strip = `<div class="strip">${stripDays().map(d => { const k = iso(d), n = dayList(k).filter(x => x.g).length; return `<button id="sd-${k}" data-casd="${k}" ${k === day ? 'aria-current="date"' : ''} ${k > todayK ? 'disabled' : ''} aria-label="${nice(d)}, ${pl(n, 'headline')}"><span>${k === todayK ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' })}</span><b>${d.getDate()}</b><i>${n || '–'}</i></button>` }).join('')}</div>`;
  const tools = `<div class="catools"><label class="pick"><span>Go to a date</span><input type="date" id="ca-day" value="${day}" max="${todayK}"></label><button class="btn" id="ca-load" data-caload>Refresh</button></div>`;
  const tiles = `<div class="papers4" role="group" aria-label="Filter by paper">${[1, 2, 3, 4].map(g => { const l = all.filter(x => x.g === g), t = {}; for (const x of l) if (x.k) t[x.k] = (t[x.k] || 0) + 1; const top = Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]); return `<button id="gs-${g}" class="ptile g${g}" data-cags="${g}" aria-pressed="${CA.gs === String(g)}"><span class="tic">${svgI(TI[LEADTOPIC[g]], 26)}</span><b>${l.length}</b><strong>GS ${g}</strong><span class="ptx">${esc(top.join(', ') || PAPERS[g][1])}</span></button>` }).join('')}</div>`;
  const bar = `<div class="cabar"><div class="prog"><span><b>${done} of ${list.length}</b> read${CA.gs === 'all' ? '' : ' in ' + PAPERS[CA.gs][0]}</span>${meter(list.length ? done / list.length * 100 : 0)}</div>${CA.gs !== 'all' ? '<button class="mini" id="gs-all" data-cags="all">Show all papers</button>' : ''}${loose && CA.gs !== '0' ? `<button class="mini" id="gs-0" data-cags="0">${loose} not sorted</button>` : ''}<div class="seg" role="group" aria-label="Layout">${Object.entries(VIEWS).map(([k, l]) => `<button id="vw-${k}" data-cavw="${k}" aria-pressed="${view === k}">${l}</button>`).join('')}</div></div>`;
  const none = `<div class="panel caempty">${svgI(TI[CA.gs === 'all' ? '' : LEADTOPIC[CA.gs]], 44)}<h2>${CA.gs === 'all' ? 'No headlines for this day' : CA.gs === '4' ? 'No ethics headlines this day' : 'Nothing here for this day'}</h2><p class="soft">${CA.state === 'offline' ? 'They could not be loaded. Check your internet connection.' : CA.gs === '4' ? 'GS 4 has fewer than the rest. Move one in from another paper if it fits.' : 'Pick another day above.'}</p></div>`;
  const cards = () => { const lead = list.find(x => DEEP.test(x.s)) || list[0], rest = list.filter(x => x !== lead), n = CA.all.cards ? rest.length : 11; return `<div class="stories">${story(lead, 1)}${rest.slice(0, n).map(x => story(x)).join('')}</div>${rest.length > n ? `<p style="text-align:center;margin-top:16px"><button class="btn" data-caall="cards">Show ${rest.length - n} more</button></p>` : ''}` };
  const board = () => { const gs = CA.gs === 'all' ? [1, 2, 3, 4] : [+CA.gs]; return `<div class="board n${gs.length}" tabindex="0" role="region" aria-label="Headlines by paper">${gs.map(g => { const l = all.filter(x => x.g === g); return `<section class="g${g}"><h2><span class="tic">${svgI(TI[LEADTOPIC[g]], 20)}</span>${PAPERS[g][0]}<i>${l.length}</i></h2>${l.map(x => `<article class="${isRead(x) ? 'read' : ''}">${link(x, 'hl')}<span class="soft small">${esc(x.k || PAPERS[g][0])}, ${esc(x.s)}</span><div class="sfoot">${moveSel(x)}<span>${readBtn(x)}${saveBtn(x)}</span></div></article>`).join('') || '<p class="soft small">Nothing here this day.</p>'}</section>` }).join('')}</div>` };
  const one = () => { const i = Math.min(CA.pos || 0, list.length - 1), x = list[i]; return `<div class="deck"><article class="solo g${x.g}"><div class="big" aria-hidden="true">${topicIcon(x, 260)}</div><div class="stop"><span class="tic">${topicIcon(x, 26)}</span><span><b>${esc(x.k || PAPERS[x.g][0])}</b><span class="soft small">${esc(x.s)}</span></span><span class="cnt">${i + 1} / ${list.length}</span></div>${link(x, 'hl')}<div class="sfoot">${moveSel(x)}<span>${isRead(x) ? tag('Read', 'g') : ''}</span></div></article><div class="dbtn"><button class="btn" id="dk-back" data-castep="-1" ${i ? '' : 'disabled'}>Back</button>${saveBtn(x, 1)}<button class="btn go" id="dk-next" data-castep="1">${i < list.length - 1 ? 'Done, next' : isRead(x) ? 'Start again' : 'Finish'}</button></div></div>` };
  const body = !CA.status ? '<div class="panel"><p>Loading headlines…</p></div>'
    : CA.status.none ? panel('Daily headlines are not switched on yet', '<p>Upload the news files to your GitHub repository. The first headlines appear a few minutes later.</p><button class="btn" data-caload>Check again</button>')
    : tiles + bar + (list.length ? { cards, board, one }[view]() : none);
  const upd = at ? `Updated ${new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.` : '';
  return `<div id="ca">${CA.status?.none ? '' : `<div class="catop">${strip}${tools}</div>`}${CA.state === 'offline' ? '<p class="soft small">You are offline, so this is the last copy on this device.</p>' : ''}${body}<p class="soft small canote">${upd} ${at && Date.now() - new Date(at) > 36 * 36e5 ? 'This is more than a day old. Open Actions on your GitHub repository to see why.' : ''} ${names.length ? `Could not read: ${esc(names.join(', '))}.` : ''} Papers are picked by keywords. If one looks wrong, change it from the GS menu on the card.</p></div>`;
}
const setRead = (i, on) => { const x = Object.values(CA.months).flatMap(m => m.l).find(x => x.i === i); if (x && isRead(x) !== on) setIn(readKey(x.d), i, on ? 1 : 0) };
VIEW.news = () => {
  setTimeout(openNews);
  const ca = Q.filter(q => q.subject === 'Current affairs'), by = {}; for (const q of ca) ((by[q.book] ??= {})[q.topic] ??= []).push(q.id); const N = kv('news', {}), days = Array.from({ length: 7 }, (_, i) => plus(new Date(), -i));
  return head('Current affairs', 'Daily headlines sorted into GS papers.', ca.length ? `<button class="btn" data-ids="${ca.map(q => q.id).join(' ')}" data-lab="Current affairs">Quiz: ${ca.length} questions</button>` : '') + newsPanel()
    + `<div class="two">${panel('Newspaper habit', `<div class="habit">${[...days].reverse().map(d => { const k = iso(d), on = N[k]?.on; return `<label class="${on ? 'on' : ''}"><input type="checkbox" id="hb-${k}" data-news="${k}" ${on ? 'checked' : ''} aria-label="Read the newspaper on ${nice(d)}"><span>${d.toLocaleDateString('en-IN', { weekday: 'short' })}</span><b>${on ? svgI('<path d="M5 12.500l4.500 4.500L19 7.500"/>', 22) : d.getDate()}</b></label>` }).join('')}</div>${(k => fld('ca-note', `Key points for ${nice(from(k))}`, `<input id="ca-note" data-newsnote="${k}" value="${esc(N[k]?.note || '')}" placeholder="Three points, or a link">`))(CA.day || iso(new Date()))}`, `Read on ${days.filter(d => N[iso(d)]?.on).length} of the last 7 days. Tap a day to tick it.`)}
    ${panel('From your monthly magazines', Object.entries(by).map(([m, t]) => `<h3>${esc(m)}</h3><div class="chips">${Object.entries(t).map(([n, ids]) => `<button class="chip" data-ids="${ids.join(' ')}" data-lab="${esc(n)}">${esc(n)}<i>${ids.length}</i></button>`).join('')}</div>`).join('') || '<p>No magazine questions yet.</p>', 'Tap a topic to try its questions.')}</div>`;
};
function caDay(d) { if (!d || d > iso(new Date())) return; CA.day = d; CA.all = {}; CA.pos = 0; redrawNews() }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.casd) caDay(d.casd);
  if (d.cavw) { local.set('ca-view', d.cavw); CA.pos = 0; redrawNews() }
  if (d.catick) { setRead(d.catick, b.getAttribute('aria-pressed') !== 'true'); redrawNews() }
  if (d.castep) step(+d.castep);
  if (d.cags) { CA.gs = CA.gs === d.cags ? 'all' : d.cags; CA.pos = 0; CA.all = {}; redrawNews() }
  if (d.caall) { CA.all[d.caall] = 1; redrawNews() }
  if ('caload' in d) { b.disabled = true; b.textContent = 'Loading…'; CA.state = ''; const t = CA.day === latestDay(); if (t) CA.day = ''; openNews(true) }
  if (d.canote) {
    const x = Object.values(CA.months).flatMap(m => m.l).find(x => x.i === d.canote); if (!x) return; const g = kv('news-gs', {})[x.i] ?? x.g;
    put('notes', { id: 'ca-' + x.i, day: x.d, title: x.t, subject: g ? 'GS ' + g + ' current affairs' : 'Current affairs', body: x.s + '\n' + x.u + '\n\nMy points: ' }); redrawNews();
  }
});
function step(n) {
  const all = dayList(CA.day), list = CA.gs === 'all' ? all.filter(x => x.g) : all.filter(x => x.g === +CA.gs), i = Math.min(CA.pos || 0, list.length - 1), x = list[i]; if (!x) return;
  const was = isRead(x); if (n > 0) setRead(x.i, true);
  CA.pos = n > 0 && i === list.length - 1 ? (was ? 0 : i) : Math.max(0, i + n); redrawNews();
}
for (const ev of ['click', 'auxclick']) document.addEventListener(ev, e => { const a = e.target.closest('[data-caread]'); if (a && e.button < 2) { setRead(a.dataset.caread, true); setTimeout(redrawNews) } });
document.addEventListener('keydown', e => { if (now !== 'news' || local.get('ca-view', '') !== 'one' || !['ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.matches('input,select,textarea')) return; step(e.key === 'ArrowRight' ? 1 : -1) });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'ca-day') caDay(t.value); if (t.dataset.news) redrawNews(); if (t.dataset.camove) { setIn('news-gs', t.dataset.camove, +t.value); redrawNews() } });
