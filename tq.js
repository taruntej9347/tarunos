// Quiz on the topics of a class. New questions are put together from short checked facts in qz/<section>.json and from
// the nightly files in qz/new/, and are mixed with past questions matched to the same topic in qz/past.json.
// A fact is one line such as "The RBI was set up in {1935|1949}." The first choice in the brackets is the right one.
// A question's id holds its whole recipe ("g~20~S3~3.0.0.0,3.0.1.1,..."), so old attempts can always be shown again.
// Recipe parts: topic.sub-topic.fact.choice. "n2701.5.0" is line 5 of the nightly file 2701. Files only ever grow at the end.
(() => {
  const SEC = {}, NEW = {}, W = {}; let PAST = null, IDX = null, NIDX = null, last = null;
  const load = (u, none) => W[u] ??= fetch(u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : r.status === 404 && none !== undefined ? none : Promise.reject(new Error('The questions could not be loaded.'))).catch(e => { delete W[u]; throw e });
  const base = async () => { [IDX, NIDX, PAST] = await Promise.all([load('qz/index.json', []), load('qz/new/index.json', []), load('qz/past.json', {})]) };
  const sec = async n => { if (!SEC[n] && IDX.includes(+n)) SEC[n] = await load(`qz/${n}.json`) };
  const nw = async k => { NEW[k] ??= await load(`qz/new/${k}.json`, []) };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 };
  const rnd = n => Math.floor(Math.random() * n), mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = rnd(i + 1); [l[i], l[j]] = [l[j], l[i]] } return l };
  const choices = x => x.match(/\{([^{}]*)\}/)[1].split('|').map(s => s.trim());
  const fill = (x, v) => { const c = choices(x)[v] ?? choices(x)[0], s = x.replace(/\{[^{}]*\}/, () => c); return s[0].toUpperCase() + s.slice(1) };
  const GEN = id => id[1] === '~' && id[0] === 'g';

  // ---------- one question from its recipe ----------
  function item(s, p) {
    if (p[0] === 'n') { const [f, i, v] = p.slice(1).split('.'), e = NEW[f]?.[+i]; return e && { key: `n${f}.${i}`, x: e.x, v: +v, ca: e.c ? e : null } }
    const [t, u, f, v] = p.split('.').map(Number), x = SEC[s]?.t[t]?.f[u]?.[f]; return x && { key: [s, t, u, f].join('.'), x, v, sub: t + '.' + u };
  }
  const term = (s, p) => { const [t, i] = p.split('.'); return SEC[s]?.t[t]?.t[+i] };
  const HOW = ['None', 'Only one', 'Only two', 'All three'], CODE = ['1 only', '2 only', '3 only', '1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'];
  const code = ok => CODE.indexOf(ok.length === 1 ? ok[0] + ' only' : ok.length === 3 ? '1, 2 and 3' : ok.join(' and ') + ' only');
  function make(id) {
    const [, s, form, rec, pos] = id.split('~'), S = SYL[s]; if (!S || !SEC[s]) return null; let q, o, a, L = [], keys = [], ca = null, type = 'Statements', at;
    if (form === 'T') { const l = rec.split(',').map(p => term(s, p)); if (l.some(x => !x)) return null; const c = l[+pos]; at = rec.split(',')[+pos].split('.')[0]; q = `Which one of the following terms best fits this meaning?\n“${c[1][0].toUpperCase() + c[1].slice(1)}”`; o = l.map(x => x[0]); a = LET[+pos]; L = l.map((x, i) => [i === +pos, x[0], x[1]]); type = 'Meaning of a term'; keys = ['t' + s + '.' + rec.split(',')[+pos]] }
    else if (form === 'P') { const l = rec.split(',').map(p => p.split('=').map(y => term(s, y))); if (l.flat().some(x => !x)) return null; at = rec.split('.')[0]; const ok = l.filter(([x, y]) => x === y).length; q = 'Consider the following pairs:\nTerm | Meaning\n' + l.map(([x, y], i) => `${i + 1}. ${x[0]} | ${y[1][0].toUpperCase() + y[1].slice(1)}`).join('\n') + '\nHow many of the pairs given above are correctly matched?'; o = ['Only one', 'Only two', 'All three', 'None']; a = LET[o.indexOf(HOW[ok])]; L = l.map(([x, y], i) => [x === y, `${i + 1}. ${x[0]}`, x[1]]); type = 'Pairs'; keys = rec.split(',').map(p => 't' + s + '.' + p.split('=')[0]) }
    else {
      const l = rec.split(',').map(p => item(s, p)); if (l.some(x => !x)) return null; keys = l.map(x => x.key); at = (rec.split(',').find(p => p[0] !== 'n') || pos || '0').split('.')[0];
      const say = l.map(x => fill(x.x, x.v)), ok = l.map((x, i) => x.v ? 0 : i + 1).filter(Boolean); ca = l.find(x => x.ca)?.ca;
      L = l.map((x, i) => [!x.v, form[0] === 'W' ? `Option ${LET[i]}` : `Statement ${i + 1}`, x.v ? fill(x.x, 0) : '', x.ca]);
      if (form[0] === 'W') { q = form === 'W1' ? 'Which one of the following statements is correct?' : 'Which one of the following statements is NOT correct?'; o = say; a = LET[l.findIndex(x => form === 'W1' ? !x.v : x.v)]; type = form === 'W1' ? 'Find the right one' : 'Find the wrong one' }
      else {
        q = 'Consider the following statements:\n' + say.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n';
        if (form === 'N3') { q += 'How many of the statements given above are correct?'; o = ['Only one', 'Only two', 'All three', 'None']; a = LET[o.indexOf(HOW[ok.length])]; type = 'How many are correct' }
        else if (form === 'S2') { q += 'Which of the statements given above is/are correct?'; o = ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2']; a = LET[ok.length === 2 ? 2 : ok.length ? ok[0] - 1 : 3] }
        else { const c = code(ok), h = hash(id), rest = CODE.map((_, i) => i).filter(i => i !== c).sort((x, y) => hash(h + '.' + x) - hash(h + '.' + y)).slice(0, 3); const four = [c, ...rest].sort((x, y) => x - y); q += 'Which of the statements given above is/are correct?'; o = four.map(i => CODE[i]); a = LET[four.indexOf(c)] }
      }
    }
    const T = byRef(s + '.' + at), subject = +s >= 19 && +s <= 22 && +s !== 21 ? 'Economy' : SEC[s].g || (+s === 21 ? 'Agriculture, IR & Misc' : S.s);
    return { id, subject, topic: T?.n || S.s, year: null, difficulty: 'Medium', type, page: null, book: '', q, o, a, ex: '', src: '', flag: '', gen: 1, L, keys, ca };
  }

  // ---------- past questions of a topic ----------
  const wordsOf = T => [...new Set((T.n + ' ' + T.subs.join(' ')).toLowerCase().split(/[^a-z0-9-]+/).filter(w => w.length > 4 && !/^(india|indian|types|other|their|which|under|between|features|major|system|state|states|policy|national|issues|important|history|reasons|effects|problems)$/.test(w)))];
  function pastOf(ref, subs) {
    const T = byRef(ref); if (!T) return [];
    const exact = Object.keys(PAST).filter(id => byId[id] && PAST[id].some(r => r === ref || (r.startsWith(ref + '.') && subs.includes(+r.split('.')[2])))); if (exact.length || Object.values(PAST).some(l => l.some(r => r.startsWith(T.si + '.')))) return exact;
    const g = new Set(PYQ_OF[ref] || []), w = wordsOf(T); return Q.filter(q => g.has(q.subject + '/' + q.topic) && !PAST[q.id]).map(q => { const t = (q.q + ' ' + q.o.join(' ')).toLowerCase(); return [w.filter(x => t.includes(x)).length, q.id] }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  // What you answered before: for each fact and each past question, 1 = right last time, -1 = wrong last time.
  function seen() { const m = {}; for (const a of attempts) for (const id in a.ans) { const q = byId[id]; if (!q || !a.ans[id]) continue; const v = a.ans[id] === q.a ? 1 : -1; for (const k of q.gen ? q.keys : [id]) m[k] = v } return m }

  // ---------- put a quiz together ----------
  // pick: { "20.3": [0, 2, 5] } = topic and the numbers of its chosen sub-topics
  async function build(pick, n) {
    await base(); const refs = Object.keys(pick), S = [...new Set(refs.map(r => r.split('.')[0]))]; await Promise.all([...S.map(sec), ...NIDX.slice(-12).map(nw)]);
    const was = seen(), bad = kv('q-reports', {}), rank = k => was[k] === -1 ? 1 : was[k] === 1 ? 2 : 0, used = {}, pool = {}, subsL = [];
    for (const r of refs) { const [s, t] = r.split('.'), D = SEC[s]?.t[t]; for (const u of pick[r]) { const l = (D?.f[u] || []).map((x, f) => ({ p: `${t}.${u}.${f}`, key: `${r}.${u}.${f}`, x })); subsL.push({ s, r, u, l }) } }
    for (const f of NIDX.slice(-12)) NEW[f].forEach((e, i) => { const p = String(e.r).split('.'), r = p[0] + '.' + p[1]; if (!pick[r] || (p[2] !== undefined && !pick[r].includes(+p[2]))) return; const at = subsL.find(x => x.r === r && (p[2] === undefined || x.u === +p[2])); at?.l.push({ p: `n${f}.${i}`, key: `n${f}.${i}`, x: e.x, ca: !!e.c }) });
    for (const x of subsL) x.l = x.l.filter(y => !bad[y.key]); const have = subsL.filter(x => x.l.length);
    const past = [...new Set(refs.flatMap(r => pastOf(r, pick[r])))].filter(id => !bad[id] && rank(id) < 2), P = mix(past).sort((a, b) => rank(a) - rank(b)), facts = have.reduce((a, x) => a + x.l.length, 0), room = Math.floor(facts * 3 / 2.6);
    let nP = have.length ? Math.min(P.length, Math.max(Math.round(n * .3), n - room)) : Math.min(P.length, n); const out = P.slice(0, nP), G = [], ids = new Set(), turn = {};
    const order = mix(have), cost = y => (used[y.key] || 0) * 10 + rank(y.key) * 3 - (y.ca ? 4 : 0) + Math.random() * 2;
    const take = (from_, k, not) => from_.filter(y => !not.includes(y) && (used[y.key] || 0) < 3).sort((a, b) => cost(a) - cost(b)).slice(0, k);
    for (let tries = 0; G.length < n - nP && tries < n * 12 && order.length; tries++) {
      order.sort((a, b) => (turn[a.r + '.' + a.u] || 0) - (turn[b.r + '.' + b.u] || 0)); const h = order[0]; turn[h.r + '.' + h.u] = (turn[h.r + '.' + h.u] || 0) + 1;
      const d = rnd(100), T = Object.entries(SEC[h.s].t[h.r.split('.')[1]].t).map(([i]) => h.r.split('.')[1] + '.' + i).filter(p => !bad['t' + h.s + '.' + p]), more = mix(refs.filter(r => r !== h.r && r.split('.')[0] === h.s).flatMap(r => SEC[h.s].t[r.split('.')[1]].t.map((_, i) => r.split('.')[1] + '.' + i)));
      let id, keys = [];
      if (d < 7 && T.length + more.length > 3) { const c = mix(T).sort((a, b) => rank('t' + h.s + '.' + a) - rank('t' + h.s + '.' + b))[0]; if (!c || used['t' + c]) continue; const l = mix([c, ...[...mix(T.filter(x => x !== c)), ...more].slice(0, 3)]); id = `g~${h.s}~T~${l.join(',')}~${l.indexOf(c)}`; keys = ['t' + c] }
      else if (d < 13 && T.length > 2) { const l = mix(T.filter(x => !used['t' + x])).slice(0, 3); if (l.length < 3) continue; const m = rnd(4), j = m === 0 ? l : m < 3 ? [l[1], l[0], l[2]] : [l[1], l[2], l[0]]; id = `g~${h.s}~P~${l.map((x, i) => x + '=' + j[i]).join(',')}`; keys = l.map(x => 't' + x) }
      else {
        const form = d < 42 ? 'S2' : d < 68 ? 'S3' : d < 82 ? 'N3' : d < 91 ? 'W1' : 'W0', k = form === 'S2' ? 2 : form[0] === 'W' ? 4 : 3, near = order.filter(x => x !== h && x.s === h.s).sort((a, b) => (b.r === h.r) - (a.r === h.r)).slice(0, 6).flatMap(x => x.l);
        let l = take(h.l, Math.min(k, form === 'S2' ? 2 : rnd(2) + 2), []); if (!l.length) continue; if (l.length < k) l = [...l, ...take(near, k - l.length, l)]; if (l.length < k) { if (l.length < 2) continue; l = l.slice(0, 2) } const F = l.length < k ? 'S2' : form; l = mix(l);
        const right = F === 'W1' ? new Set([rnd(4)]) : F === 'W0' ? (x => new Set([0, 1, 2, 3].filter(i => i !== x)))(rnd(4)) : new Set(l.map((_, i) => i).filter(() => Math.random() < .5)); if (F === 'S3' && !right.size) right.add(rnd(3));
        id = `g~${h.s}~${F}~${l.map((y, i) => y.p + '.' + (right.has(i) ? 0 : 1 + rnd(choices(y.x).length - 1))).join(',')}~${h.r.split('.')[1]}`; keys = l.map(y => y.key);
      }
      const sig = [...keys].sort().join(); if (ids.has(sig)) continue; const q = make(id); if (!q) continue; ids.add(sig); byId[id] = q; G.push(id); for (const x of keys) used[x] = (used[x] || 0) + 1;
    }
    for (const id of P.slice(nP)) { if (out.length + G.length >= n) break; out.push(id) }
    return { ids: mix([...out, ...G]), past: out.length, fresh: G.length, facts, all: P.length };
  }

  // ---------- old attempts ----------
  const need = l => { const s = new Set(), f = new Set(); for (const id of l) if (GEN(id) && !byId[id]) { s.add(id.split('~')[1]); for (const m of id.matchAll(/n(\d+)\./g)) f.add(m[1]) } return [s, f] };
  async function ready(l) { const [s, f] = need(l); if (!s.size) return false; await base(); await Promise.all([...[...s].map(sec), ...[...f].map(nw)]); for (const id of l) if (GEN(id) && !byId[id]) { const q = make(id); if (q) byId[id] = q } return true }
  function add() {
    const l = [...attempts.flatMap(a => Object.keys(a.ans)), ...(run?.ids || [])].filter(GEN); for (const id of l) { const q = make(id); if (q) byId[id] = q }
    if (need(l)[0].size) ready(l).then(ok => { if (!ok || document.activeElement?.matches?.('input,textarea,select') || document.querySelector('dialog[open]')) return; const y = scrollY; if (now === 'home') drawHome(); else if (now === 'analysis') drawAnalysis(); else if (VIEW[now]) drawPage(); scrollTo(0, y) }, () => {});
  }

  // ---------- the window where you start a quiz ----------
  const pickOf = t => { const p = {}; for (const k in t) { const r = T_REF.get(k), T = TOPIC.get(k); if (!r || !T) continue; const l = t[k].map(s => T.subs.indexOf(s)).filter(i => i >= 0); if (l.length) p[r] = l } return p };
  const C = { t: {}, n: 10, inst: true, title: '', lab: '', all: {} };
  async function openFor(t, title, lab) { C.all = t; C.t = structuredClone(t); C.title = title; C.lab = lab; C.n = Object.values(t).flat().length > 12 ? 20 : 10; C.say = ''; draw(); try { await base(); await Promise.all([...new Set(Object.keys(pickOf(t)).map(r => r.split('.')[0]))].map(sec)); draw() } catch (e) { C.say = e.message; draw() } }
  const count = () => { const p = pickOf(C.t); let f = 0, old = 0; if (!PAST) return null; for (const r in p) { const [s, t] = r.split('.'); for (const u of p[r]) f += SEC[s]?.t[t]?.f[u]?.length || 0; old += pastOf(r, p[r]).length } return { f, old } };
  function draw() {
    const c = count(), subs = Object.values(C.t).flat().length, none = c && !c.f && !c.old, d = $('sheet')?.open && $('sheet').querySelector('.tq'), y = d ? $('sheet').scrollTop : 0;
    sheet(`<div class="tq"><h2>${esc(C.title)}</h2><p class="soft">Tap a sub-topic to leave it out.</p>${Object.keys(C.all).map(k => `<h3>${esc(TOPIC.get(k)?.n || k)}</h3><div class="chips">${C.all[k].map(s => `<button type="button" class="chip" data-tqs="${esc(s)}" data-k="${esc(k)}" aria-pressed="${!!C.t[k]?.includes(s)}">${esc(s)}</button>`).join('')}</div>`).join('')}
      <h3>How many questions?</h3><div class="seg" role="group" aria-label="How many questions">${[10, 20, 30].map(n => `<button type="button" data-tqn="${n}" aria-pressed="${C.n === n}">${n}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="tq-i" ${C.inst ? 'checked' : ''}>Show the answer after each question</label>
      <p class="small soft" role="status">${C.say ? esc(C.say) : !c ? 'Checking the questions…' : none ? 'There are no questions for these topics yet. They are written subject by subject, starting with Economy.' : `${c.old ? pl(c.old, 'past question') + ' on these topics' : 'No past questions on these topics'}${c.f ? `, and new ones made from ${pl(c.f, 'checked fact')}` : ''}. What you have not seen comes first.`}</p>
      <div class="row"><button type="button" class="btn go" data-tqgo ${!subs || !c || none ? 'disabled' : ''}>Start</button><button type="button" class="btn" data-shut>Not now</button></div></div>`);
    $('sheet').scrollTop = y;
  }
  async function start_() {
    C.inst = $('tq-i').checked; const b = document.querySelector('[data-tqgo]'); b.disabled = true; b.textContent = 'Making it…'; let r;
    try { r = await build(pickOf(C.t), C.n) } catch (e) { C.say = e.message; return draw() } if (!r.ids.length) { C.say = 'You have answered everything here. New questions are added every night.'; return draw() }
    const f = () => { begin(r.ids, C.lab); run.instant = C.inst; run.tq = 1; store.set('run', run); drawQ() }; last = { lab: C.lab, t: C.all, title: C.title }; $('sheet').close(); run ? ask('Start a new quiz?', 'Your unfinished quiz will be discarded and not saved.', 'Start new', f) : f();
  }
  const clsLab = r => `Class ${r.class_no} · ${Object.keys(covOf(r.id)?.t || {}).map(k => TOPIC.get(k)?.n || k).join(', ')}`.slice(0, 280);
  const forClass = id => { const r = state.classes.find(x => x.id === id), t = covOf(id)?.t; if (r && t) openFor(t, `Quiz on class ${r.class_no}`, clsLab(r)) };
  const forTopic = k => { const T = TOPIC.get(k); if (T) openFor({ [k]: [...T.subs] }, `Quiz on ${T.n}`, 'Topic · ' + T.n) };
  // The button on a class, with the last score
  function classBtn(id) {
    const r = state.classes.find(x => x.id === id); if (!r) return ''; if (!covOf(id)?.t) return `<button class="mini" data-edit="${esc(id)}">Choose topics for a quiz</button>`;
    const a = attempts.filter(x => String(x.label).startsWith(`Class ${r.class_no} ·`)).at(-1), m = a && mark(a.ans); return `<button class="mini tqb" data-tqc="${esc(id)}">Quiz${m?.total ? ` <b>${m.right}/${m.total}</b>` : ''}</button>`;
  }
  // The question that comes up right after a class is saved
  const askBox = () => { const r = C.ask && state.classes.find(x => x.id === C.ask); return r && covOf(r.id)?.t ? `<section class="panel tq-ask"><h2>Try a quiz on these topics?</h2><p>Class ${r.class_no}: ${esc(covText(r.id, 8))}</p><div class="row"><button class="btn go" data-tqc="${esc(r.id)}">Start a quiz</button><button class="btn" data-tqlater>Later</button></div></section>` : '' };
  const saved = id => { C.ask = covOf(id)?.t ? id : '' };

  // ---------- my subject now: the nightly questions follow it ----------
  const mods = () => study().mods, subj = () => { const v = kv('subject-now', null), m = v && mods().find(x => x.code === v.code); return m ? { m, since: v.since } : { m: currentMod(study()) } };
  function strip() {
    const { m, since } = subj(); if (!m) return ''; const l = study().L.at(-1), other = since && l && l[2] !== m.code && l[0] > since && mods().find(x => x.code === l[2]);
    return `<div class="mstrip tq-now"><span><b>My subject now: ${esc(m.name)}</b><span class="small soft">${other ? `Your last class was ${esc(other.name)}.` : 'New questions on it are added every night.'}</span></span><span class="tq-two">${other ? `<button class="btn go" data-tqnow="${other.code}">Switch to it</button>` : ''}<button class="btn" data-tqsub>Change</button></span></div>`;
  }
  const secsIn = code => SYL.map((s, i) => s.m === code ? i : -1).filter(i => i >= 0);
  async function subjSheet() {
    const { m } = subj(); let fn = null; const d = () => sheet(`<div class="tq"><h2>What are you studying now?</h2><p class="soft">The night helper writes questions on this subject first. After a change it starts the same night, and the main topics take about two days.</p>
      <label class="pick"><span>Subject</span><select id="tq-sub">${optl(mods().filter(x => secsIn(x.code).length).map(x => [x.code, x.name]), m?.code)}</select></label><div class="row"><button type="button" class="btn go" data-tqnow="">Save</button><button type="button" class="btn" data-shut>Cancel</button></div>
      ${fn === false ? `<div class="tipb" style="margin-top:18px"><b>One small step, only once.</b> Until you do it, the night helper stays on Indian Economy. It lets the helper see the code of your subject and nothing else.<ol class="plain"><li><button type="button" class="btn" data-ofile="tq-setup.txt">Copy the text</button></li><li><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none;margin:0" href="https://supabase.com/dashboard/project/${esc(new URL(SUPABASE_URL).hostname.split('.')[0])}/sql/new" target="_blank" rel="noopener noreferrer">Open Supabase</a></li><li>Paste it, press <b>Run</b>, and wait for “Subject now is ready”.</li></ol></div>` : ''}</div>`);
    d(); let error = null; try { ({ error } = await sb.rpc('subject_now')) } catch { return } if (error && /PGRST202|find the function/i.test((error.code || '') + error.message)) { const v = $('tq-sub')?.value; if (!v) return; fn = false; d(); $('tq-sub').value = v }
  }

  // ---------- what a question shows ----------
  const fmtD = d => new Date(d + 'T12:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const tagOf = (q, mixed) => q.gen ? `<p class="tq-tag"><span class="tag n">New question</span>${q.ca ? `<span class="tag c">Current affairs, ${fmtD(q.ca.d)}</span>` : ''}</p>` : mixed ? `<p class="tq-tag"><span class="tag p">${q.subject === 'Current affairs' ? 'Your magazine' : `UPSC Prelims${q.year ? ' ' + q.year : ''}`}</span></p>` : '';
  const why = q => `<div class="expl tq-x"><b>Why</b>${q.L.map(([ok, name, t, e]) => `<p><i class="${ok ? 'y' : 'x'}" aria-hidden="true">${ok ? '✓' : '✕'}</i><span><b>${esc(name)}</b> ${['Meaning of a term', 'Pairs'].includes(q.type) ? `<span class="soft">means</span> ${esc(t)}.` : ok ? 'is right.' : `is wrong. ${esc(t)}`}${e ? ` <a href="${esc(/^https:\/\//.test(e.u) ? e.u : '#')}" target="_blank" rel="noopener noreferrer">${esc(e.s)}</a>` : ''}</span></p>`).join('')}<button type="button" class="linkb small" data-tqr="${esc(q.id)}">Report a mistake</button></div>`;
  function report(id) {
    const q = byId[id], l = q.gen ? q.L.map((x, i) => [q.keys[i], x[1]]).filter(x => x[0]) : [[id, 'This question']];
    sheet(`<div class="tq"><h2>What looks wrong?</h2><p class="soft">It will not be asked again. Your report stays in your own database.</p><div class="tq-r">${(q.gen && q.keys.length !== q.L.length ? [[q.keys[0], 'This question']] : l).map(([k, n]) => `<button type="button" class="btn" data-tqk="${esc(k)}" data-tx="${esc(q.gen && SEC[k.split('.')[0]] ? fill(SEC[k.split('.')[0]].t[k.split('.')[1]].f[k.split('.')[2]][k.split('.')[3]], 0) : clip(q.q, 200))}">${esc(n)}</button>`).join('')}<button type="button" class="btn" data-shut>Nothing, go back</button></div></div>`);
  }
  const reports = () => { const l = Object.entries(kv('q-reports', {})).filter(x => x[1]); return l.length ? `<details class="panel mis"><summary><b>${pl(l.length, 'question')} you reported</b></summary><ul>${l.map(([k, v]) => `<li>${esc(v)} <span class="soft small">(${esc(k)})</span></li>`).join('')}</ul><div class="row"><button class="btn" data-tqcopy>Copy, to send to Claude</button></div></details>` : '' };
  const again = a => last && last.lab === a.label ? '<button class="btn" data-tqagain>New questions, same topics</button>' : '';

  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tqc) { if (C.ask === d.tqc) C.ask = ''; return forClass(d.tqc) } if (d.tqt) return forTopic(d.tqt);
    if (d.tqs) { const l = C.t[d.k] || []; C.t[d.k] = l.includes(d.tqs) ? l.filter(x => x !== d.tqs) : C.all[d.k].filter(x => x === d.tqs || l.includes(x)); C.inst = $('tq-i').checked; C.say = ''; draw(); return [...document.querySelectorAll('[data-tqs]')].find(x => x.dataset.tqs === d.tqs && x.dataset.k === d.k)?.focus({ preventScroll: true }) }
    if (d.tqn) { C.n = +d.tqn; C.inst = $('tq-i').checked; draw(); return document.querySelector(`[data-tqn="${d.tqn}"]`).focus({ preventScroll: true }) }
    if ('tqgo' in d) return start_(); if ('tqlater' in d) { C.ask = ''; return drawPage() } if ('tqagain' in d) return openFor(last.t, last.title, last.lab);
    if (d.tqr) return report(d.tqr); if ('tqsub' in d) return subjSheet();
    if ('tqnow' in d) { const c = d.tqnow || $('tq-sub').value; if (c !== kv('subject-now', {})?.code) setKv('subject-now', { code: c, since: iso(new Date()) }); $('sheet')?.close(); return drawPage() }
    if (d.tqk) { setIn('q-reports', d.tqk, d.tx); $('sheet').close(); return document.querySelectorAll('[data-tqr]').forEach(x => { if (byId[x.dataset.tqr]?.keys?.includes(d.tqk) || x.dataset.tqr === d.tqk) x.replaceWith(Object.assign(document.createElement('span'), { className: 'small soft', textContent: 'Reported. It will not be asked again.' })) }) }
    if ('tqcopy' in d) { try { await navigator.clipboard.writeText(Object.entries(kv('q-reports', {})).map(x => x.reverse().join(' — ')).join('\n')); b.textContent = 'Copied' } catch { b.textContent = 'Could not copy' } }
  });
  window.TQ = { strip, add, ready, build, make, openFor, forClass, forTopic, classBtn, askBox, saved, tagOf, why, again, reports, pickOf, GEN, load: async n => { await base(); await sec(n); return SEC[n] } };
})();
