// UPSC Register: results 2005 to 2025, exam stages, marks tools, and the cadre simulator.
let REG = null, regWait = null;
const CATS = ['GEN', 'OBC', 'SC', 'ST', 'EWS'], CATN = ['General', 'OBC', 'SC', 'ST', 'EWS'], CATC = ['#ff7336', '#ffb938', '#a8472a', '#85756a', '#f3dcc4'];
const RU = { q: '', y: 'All', c: 'All', s: 'All', r: '', n: 40, sq: '', sy: 'All', rq: '' };
async function loadRegister() {
  const d = await library('register'); if (!d) return null;
  const R = d.raw.map(r => ({ y: r[0], roll: String(r[1] ?? ''), name: r[2], cat: r[3] || 'GEN', pw: r[4] || '', wt: r[5], pt: r[6], tot: r[7], rank: r[8], svc: ({ IPOS: 'IPoS', 'IP&TAF': 'IP&TAFS' })[r[9]] || r[9] || '' }));
  const at = new Map(R.map(r => [r.y * 1e4 + r.rank, r]));
  for (const svc of ['IAS', 'IPS']) for (const [y, rk, c, h, io] of d.cadre[svc]) { const r = at.get(y * 1e4 + rk); if (r) { r.svc = svc; r.cadre = d.places[c]; r.home = h >= 0 ? d.places[h] : ''; r.io = io === 1 ? 'Home cadre' : io === 2 ? 'Outside home' : '' } }
  const byName = new Map(); for (const r of R) { const k = r.name.replace(/^(MR|MS|MRS|DR|SHRI|SMT|KUM)\.?\s+/i, '').trim().toUpperCase(); r.key = k; (byName.get(k) || byName.set(k, []).get(k)).push(r) }
  const st = {}; for (const y in d.stages) { const v = d.stages[y]; let a = 0; const rolls = v.d.split(',').map(x => a += +x); st[y] = { rolls, names: v.n.split('|'), mains: v.m ? new Set(v.m) : null, sel: new Map(R.filter(r => r.y === +y && r.roll).map(r => [+r.roll, r])) } }
  const years = [...new Set(R.map(r => r.y))].sort((a, b) => a - b), fin = {}, low = {};
  for (const y of years) { const l = R.filter(r => r.y === y && r.tot); if (l.length > 200) fin[y] = l.map(r => r.tot).sort((a, b) => b - a); if (y >= 2016) low[y] = Object.fromEntries(CATS.map(c => [c, Math.min(...l.filter(r => r.cat === c && !r.pw).map(r => r.tot))])) }
  return REG = { R, byName, st, years, fin, low, cadre: d.cadre, places: d.places };
}
const reg = page => () => {
  if (REG) return page(REG);
  regWait ??= loadRegister().then(r => { regWait = null; if (!r) REG = false; if (VIEW[now]) drawPage() }).catch(e => { regWait = null; const p = $('page').querySelector('.loading'); if (p) p.textContent = 'The register could not be loaded: ' + e.message });
  return head('UPSC Register') + panel('', REG === false ? '<p>The register is not in your database yet. Import your data file in Settings.</p><button class="btn" data-go="settings">Settings</button>' : '<p class="loading">Loading 21 years of results. The first time takes a little longer.</p>');
};
const person = r => `<button class="linkb" data-person="${r.y}-${r.rank}">${esc(r.name)}</button>`;
Object.assign(VIEW, {
  reg: reg(G => {
    const Y = G.years.map(y => { const l = G.R.filter(r => r.y === y); return [y, l.length, CATS.map(c => l.filter(r => r.cat === c).length)] }), mx = Math.max(...Y.map(x => x[1])), t1 = G.R.find(r => r.y === 2025 && r.rank === 1), cd = {}; for (const r of G.R) if (r.cadre) cd[r.cadre] = (cd[r.cadre] || 0) + 1; const top = Object.entries(cd).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const avgs = Object.keys(G.fin).map(y => [y, G.fin[y][0], Math.round(avg(G.fin[y].slice(0, 10))), G.fin[y][Math.floor(G.fin[y].length / 2)]]);
    return head('UPSC Register', 'Every recommended candidate from 2005 to 2025.') + kpis([['Candidates', G.R.length.toLocaleString('en-IN'), '21 years of results', 'hot'], ['In 2025', Y.at(-1)[1], 'recommended'], ['Rank 1 in 2025', `<span style="font-size:20px">${esc(t1.name)}</span>`, t1.tot + ' marks']])
      + panel('Candidates each year', `<div class="scroll"><div class="cols tall">${Y.map(([y, n, c]) => `<div title="${y}: ${n}"><span>${n}</span><i class="st" style="height:${n / mx * 80}%">${c.map((k, i) => `<u style="flex:${k};background:${CATC[i]}"></u>`).join('')}</i><small>${String(y).slice(2)}</small></div>`).join('')}</div></div><div class="key" style="justify-content:flex-start">${CATN.map((c, i) => `<span><i style="background:${CATC[i]}"></i>${c}</span>`).join('')}</div>`, '2013 holds only the IAS and IPS officers from the official cadre lists.')
      + `<div class="two">${panel('Final marks by year', tbl(['Year', 'Rank 1', 'Top 10 average', 'Middle of the list'], avgs.reverse()), 'Out of 2025.')}${panel('Cadres with the most IAS and IPS officers', top.map(([c, n]) => rowBar(esc(c), `<b>${n}</b>`, n / top[0][1] * 100)).join(''))}</div>`;
  }),
  explorer: reg(G => {
    const s = RU.q.trim().toUpperCase(), svcs = [...new Set(G.R.map(r => r.svc).filter(Boolean))].sort(), l = G.R.filter(r => (RU.y === 'All' || r.y === +RU.y) && (RU.c === 'All' || r.cat === RU.c) && (RU.s === 'All' || r.svc === RU.s) && (!+RU.r || r.rank <= +RU.r) && (!s || r.name.toUpperCase().includes(s) || r.roll === s)).sort((a, b) => b.y - a.y || a.rank - b.rank);
    return head('Explorer', `${l.length.toLocaleString('en-IN')} candidates`) + panel('', `<form id="ex-form" class="form" style="margin-bottom:14px"><div class="full">${inp('ex-q', 'Name or roll number', 'text', RU.q)}</div>${fld('ex-y', 'Year', `<select id="ex-y" data-ru="y">${optl(['All', ...[...G.years].reverse()], RU.y)}</select>`)}${fld('ex-c', 'Category', `<select id="ex-c" data-ru="c">${optl(['All', ...CATS], RU.c)}</select>`)}${fld('ex-s', 'Service', `<select id="ex-s" data-ru="s">${optl(['All', ...svcs], RU.s)}</select>`)}${inp('ex-r', 'Rank up to', 'number', RU.r, 'min="1" data-ru="r"')}<button class="btn go">Search</button></form>`
      + (l.length ? tbl(['Year', 'Rank', 'Name', 'Category', 'Service', 'Cadre', 'Marks'], l.slice(0, RU.n).map(r => [r.y, `<b>${r.rank}</b>`, person(r), r.cat + (r.pw ? ', PwBD' : ''), esc(r.svc || '–'), esc(r.cadre || '–'), r.tot || '–']), 'stack') : '<p>No candidate matches.</p>') + (l.length > RU.n ? '<button class="btn" data-more="reg">Show more</button>' : ''));
  }),
  repeats: reg(G => {
    const s = RU.rq.trim().toUpperCase(), l = [...G.byName].filter(([k, v]) => new Set(v.map(r => r.y)).size > 1 && (!s || k.includes(s))).map(([k, v]) => { const a = [...v].sort((x, y) => x.y - y.y); return [k, a, a[0].rank - a.at(-1).rank] }).sort((a, b) => b[2] - a[2]);
    return head('Repeat rankers', `${l.length.toLocaleString('en-IN')} names selected in more than one year`) + panel('', `<form id="rq-form" class="row" style="margin-bottom:14px"><input id="rq" value="${esc(RU.rq)}" placeholder="Name" aria-label="Name" style="flex:1 1 200px"><button class="btn go">Search</button></form>` + tbl(['Name', 'Years and ranks', 'Ranks gained'], l.slice(0, RU.n).map(([k, a, g]) => [person(a.at(-1)), a.map(r => `${r.y}: <b>${r.rank}</b>`).join(', '), g > 0 ? tag('+' + g, 'g') : tag(g, 'x')]), 'stack') + (l.length > RU.n ? '<button class="btn" data-more="reg">Show more</button>' : ''), 'Matched by name only, so two different people with the same name can appear as one.');
  }),
  stages: reg(G => {
    const ys = Object.keys(G.st).reverse(), mx = Math.max(...ys.map(y => G.st[y].rolls.length)), s = RU.sq.trim().toUpperCase(), hits = [];
    if (s.length > 2) for (const y of ys) { if (RU.sy !== 'All' && RU.sy !== y) continue; const v = G.st[y], n = /^\d+$/.test(s) ? +s : 0; if (n) { const i = v.rolls.indexOf(n); if (i >= 0) hits.push([y, i]) } else for (let i = 0; i < v.names.length && hits.length < 200; i++) if (v.names[i].includes(s)) hits.push([y, i]) }
    const row = ([y, i]) => { const v = G.st[y], roll = v.rolls[i], f = v.sel.get(roll); return [y, String(roll).padStart(7, '0'), esc(v.names[i]), f ? tag('Selected, rank ' + f.rank, 'g') : v.mains?.has(i) ? tag('Reached interview') : tag('Cleared Prelims', 'x')] };
    return head('Exam stages', 'Who cleared each stage, from 2021 to 2026.') + panel('Check a roll number or name', `<form id="st-form" class="row" style="margin-bottom:12px"><input id="st-q" value="${esc(RU.sq)}" placeholder="Roll number or name" aria-label="Roll number or name" style="flex:1 1 200px"><select id="st-y" aria-label="Year" data-ru="sy">${optl(['All', ...ys], RU.sy)}</select><button class="btn go">Check</button></form>` + (s ? hits.length ? tbl(['Year', 'Roll number', 'Name', 'Furthest stage'], hits.slice(0, 50).map(row), 'stack') + (hits.length > 50 ? '<p class="soft small">Showing the first 50. Type more of the name to narrow it down.</p>' : '') : `<p>${s.length < 3 ? 'Type at least 3 letters.' : 'Not in the qualified lists.'}</p>` : ''), 'A roll number is exact. A name can belong to several people.')
      + panel('Prelims to final selection', ys.map(y => { const v = G.st[y], p = v.rolls.length, m = v.mains?.size || 0, f = G.R.filter(r => r.y === +y).length, n = x => `<b>${x.toLocaleString('en-IN')}</b>`; return `<div class="fun"><b>${y}</b><div>${rowBar('Cleared Prelims', n(p), p / mx * 100, 'var(--grey)')}${m ? rowBar('Called for interview', n(m), m / mx * 100, 'var(--amber)') : ''}${f ? rowBar('Selected', n(f), f / mx * 100) : '<p class="soft small">Final result not in your data yet</p>'}</div></div>` }).join(''));
  }),
  stand: reg(G => {
    const t = UI.sw + UI.sp, l = Object.keys(G.fin).map(y => [y, G.fin[y].filter(x => x > t).length + 1, G.fin[y].length, G.low[y]?.[UI.sc]]).reverse();
    return head('Where would I stand?', 'Your expected marks, placed among real recommended candidates.') + `<div class="two">${panel('Expected marks', `<div class="form"><div class="full">${fld('s-w', `Mains written: <b>${UI.sw}</b> of 1750`, `<input id="s-w" type="range" min="600" max="950" value="${UI.sw}" data-ui="sw">`)}</div><div class="full">${fld('s-p', `Interview: <b>${UI.sp}</b> of 275`, `<input id="s-p" type="range" min="100" max="230" value="${UI.sp}" data-ui="sp">`)}</div>${fld('s-c', 'Category', `<select id="s-c" data-ui="sc">${optl(CATS, UI.sc)}</select>`)}</div>`)}
      <div class="panel big"><span class="soft">Total</span><b>${t}</b><span class="soft">of 2025</span><p>In ${l[0][0]} that would be ${l[0][1] > l[0][2] ? 'below the last recommended candidate' : `<b class="in">rank ${l[0][1]}</b>`}.</p></div></div>`
      + panel('Your rank in each year', tbl(['Year', 'Predicted rank', 'Lowest total in your category', 'Result'], l.map(([y, r, n, m]) => [y, r > n ? 'Below the list' : `<b>${r}</b>`, m || '–', !m ? '–' : t >= m ? tag('In the list', 'g') : tag('Short by ' + (m - t), 'r')]), 'stack'), 'The lowest total leaves out PwBD candidates. It is blank for 2014 and 2015, where they are not marked in the data.');
  }),
  cadre() { return head('Cadre simulation', 'Runs the 2026 cadre allocation policy on real batches.') + '<div id="cadre-box"><p class="soft">Loading the simulator…</p></div>' }
});
// The simulator is your earlier page, unchanged. It runs in a sealed frame that cannot reach your login or data.
async function mountCadre() {
  const at = $('cadre-box'); if (!at) return; let h; try { h = await library('cadre') } catch (e) { at.textContent = 'The simulator could not be loaded: ' + e.message; return }
  if (!at.isConnected) return; if (!h) { at.innerHTML = '<p>The simulator is not in your database yet. Import your data file in Settings.</p>'; return }
  const f = document.createElement('iframe'); f.title = 'Cadre allocation simulator'; f.setAttribute('sandbox', 'allow-scripts allow-downloads'); f.className = 'cadre'; f.srcdoc = h; at.replaceChildren(f);
}
addEventListener('message', e => { const f = document.querySelector('iframe.cadre'); if (f && e.source === f.contentWindow && +e.data?.cadreHeight) f.style.height = Math.min(12000, Math.max(500, +e.data.cadreHeight)) + 'px' });
function openPerson(k) {
  const [y, rk] = k.split('-').map(Number), r = REG.R.find(x => x.y === y && x.rank === rk); if (!r) return; const all = [...REG.byName.get(r.key)].sort((a, b) => a.y - b.y), line = (a, b) => b ? `<dt>${a}</dt><dd>${b}</dd>` : '';
  $('person-body').innerHTML = `<h2>${esc(r.name)}</h2><div class="infobox"><dl>${line('Rank', `<b>${r.rank}</b> in ${r.y}`)}${line('Roll number', esc(r.roll))}${line('Category', r.cat + (r.pw ? ', PwBD' : ''))}${line('Service', esc(r.svc))}${line('Cadre', esc(r.cadre))}${line('Home state', esc(r.home))}${line('', r.io)}${line('Written', r.wt)}${line('Interview', r.pt)}${line('Total', r.tot && `<b>${r.tot}</b>`)}</dl></div>${all.length > 1 ? `<p><b>Same name in other years</b></p>${list(all.map(a => `${a.y}: rank ${a.rank}${a.svc ? ', ' + esc(a.svc) : ''}${a.tot ? ', ' + a.tot + ' marks' : ''}`))}` : ''}`; $('person').showModal();
}
