// The NEET question maker. New questions are put together from short checked facts in qz/facts.json, from the number
// questions in ntemp.js and the drawings in nfig.js, and are mixed with past questions on the same topic.
// A fact is one line such as "The SI unit of force is {newton|joule|watt|pascal}." The first choice is the right one.
// A question's id holds its whole recipe ("g~12~S~3.0.0.0,3.1.0.2"), so old attempts can always be shown again.
// Lists in facts.json only ever grow at the end, and the same is true of ntemp.js and nfig.js.
(() => {
  let FX = null, wait = null, last = null;
  const load = () => wait ??= fetch('qz/facts.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(0)).then(j => FX = j).catch(() => { wait = null; throw new Error('The questions could not be loaded. Check your internet connection.') });
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 };
  const rnd = n => Math.floor(Math.random() * n), mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = rnd(i + 1); [l[i], l[j]] = [l[j], l[i]] } return l };
  const byHash = (l, h) => l.map((x, i) => [hash(h + '.' + i), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const choices = x => x.match(/\{([^{}]*)\}/)[1].split('|').map(s => s.trim()), up = s => s && s[0].toUpperCase() + s.slice(1);
  const fill = (x, v) => { const c = choices(x)[v] ?? choices(x)[0]; return up(x.replace(/\{[^{}]*\}/, () => c)) };
  const GEN = id => id[1] === '~' && id[0] === 'g';
  const fact = (s, t, u, f) => FX?.[s]?.[t]?.f[u]?.[f], X = (s, t, k) => FX?.[s]?.[t]?.[k] || [];
  // Number and drawing questions by topic: "si.ti" -> [[kind, index, sub-topic], …]
  const MADE = {}; for (const [k, M] of [['N', window.NT], ['G', window.NG]]) M.L.forEach((T, i) => { for (const [r, x] of NREF(T.t)) { const u = x.subs.indexOf(T.s); if (u >= 0) (MADE[r] ??= []).push([k, i, u]) } });
  function NREF(n) { return [...TOPIC.values()].filter(T => T.n === n && !T.own).map(T => [T_REF.get(T.k), T]) }

  // ---------- one question from its recipe ----------
  const AR = ['Both A and R are true, and R is the correct explanation of A', 'Both A and R are true, but R is not the correct explanation of A', 'A is true but R is false', 'A is false but R is true'];
  const S2 = ['Both Statement I and Statement II are true', 'Both Statement I and Statement II are false', 'Statement I is true but Statement II is false', 'Statement I is false but Statement II is true'], ROM = ['I', 'II', 'III', 'IV'];
  const KIND_N = { D: 'Direct single-answer', S: 'Two statements', A: 'Multi-statement combo', W: 'Direct single-answer', V: 'Direct single-answer', M: 'Match the list', Q: 'Order / sequence', R: 'Assertion-Reason', N: 'Numerical', G: 'Drawing' };
  function make(id) {
    if (!FX) return null; const [, s, form, rec, ex] = id.split('~'), S = SYL[s]; if (!S) return null; let q, o, a, L = null, keys = [], say = '', fig = '', at = rec.split(',')[0].split('.')[0];
    if (form === 'N' || form === 'G') {
      const [i, seed] = rec.split('.').map(Number), M = form === 'N' ? NT : NG, x = M.make(i, seed), T = M.L[i]; if (!x) return null; const r = NREF(T.t).find(y => y[0].startsWith(s + '.')); if (!r) return null;
      at = r[0].split('.')[1]; q = x.q; o = x.o; a = LET[x.at]; say = x.how; fig = x.fig || ''; keys = [form + i];
    } else if (form === 'D') {
      const [t, u, f] = rec.split('.').map(Number), x = fact(s, t, u, f); if (!x) return null; const c = choices(x), p = [...ex].map(Number); if (c.length < 4) return null;
      const m = x.match(/^(.*?)\{[^{}]*\}(.*)$/s), end = /^[.\s]*$/.test(m[2]); q = end ? up(m[1].trim()) + '\u00a0:' : up(m[1]) + '______' + m[2]; if (!m[1].trim()) q = 'Fill in the blank:\n' + q; o = p.map(i => c[i]); a = LET[p.indexOf(0)]; say = fill(x, 0); keys = [[s, t, u, f].join('.')];
    } else if ('SAW'.includes(form)) {
      const l = rec.split(',').map(p => { const [t, u, f, v] = p.split('.').map(Number), x = fact(s, t, u, f); return x && { key: [s, t, u, f].join('.'), x, v } }); if (l.some(x => !x)) return null; keys = l.map(x => x.key); const st = l.map(x => fill(x.x, x.v)), ok = l.map((x, i) => x.v ? -1 : i).filter(i => i >= 0);
      L = l.map((x, i) => [!x.v, form === 'S' ? 'Statement ' + ROM[i] : form === 'A' ? 'Statement ' + 'ABCDE'[i] : 'Option ' + LET[i], x.v ? fill(x.x, 0) : '']);
      if (form === 'S') { q = `Given below are two statements:\nStatement I: ${st[0]}\nStatement II: ${st[1]}\nIn the light of the above statements, choose the correct answer from the options given below:`; o = S2; a = LET[l[0].v ? l[1].v ? 1 : 3 : l[1].v ? 2 : 0] }
      else if (form === 'W') { q = ex === '1' ? 'Which one of the following statements is correct?' : 'Which one of the following statements is NOT correct?'; o = st; a = LET[l.findIndex(x => ex === '1' ? !x.v : x.v)] }
      else {
        const n = i => i.map(k => 'ABCDE'[k]), txt = i => { const z = n(i); return z.length === 5 ? 'A, B, C, D and E' : z.slice(0, -1).join(', ') + ' and ' + z.at(-1) + ' only' }, all = []; for (let b = 3; b < 32; b++) { const k = [0, 1, 2, 3, 4].filter(i => b >> i & 1); if (k.length > 1) all.push(k) }
        const near = k => Math.abs(k.length - ok.length) + k.filter(i => !ok.includes(i)).length, rest = byHash(all.filter(k => k.join() !== ok.join()), id).sort((x, y) => near(x) - near(y)).slice(0, 3); o = byHash([ok, ...rest], id + 'o').map(txt); a = LET[o.indexOf(txt(ok))];
        q = 'Consider the following statements:\n' + st.map((x, i) => `${'ABCDE'[i]}. ${x}`).join('\n') + '\nChoose the option that has all the correct statements, and only those:';
      }
    } else if (form === 'M') {
      const l = rec.split(',').map(p => { const [t, i] = p.split('.'); return X(s, t, 'm')[i] }); if (l.some(x => !x)) return null; const p = [...ex].map(Number), right = l.map((_, i) => p.indexOf(i)), txt = k => k.map((j, i) => `${'ABCD'[i]}-${ROM[j]}`).join(', '), W = []; for (let n = 0; W.length < 3 && n < 60; n++) { const k = [...right], i = hash(id + n) % 4, j = (i + 1 + hash(n + id) % 3) % 4; [k[i], k[j]] = [k[j], k[i]]; if (n % 3 === 2) { const z = (i + 2) % 4;[k[i], k[z]] = [k[z], k[i]] } const t = txt(k); if (t !== txt(right) && !W.includes(t)) W.push(t) }
      q = 'Match List I with List II:\nList I | List II\n' + l.map((x, i) => `${'ABCD'[i]}. ${up(x[0])} | ${ROM[i]}. ${up(l[p[i]][1])}`).join('\n') + '\nChoose the correct answer from the options given below:'; o = byHash([txt(right), ...W], id); a = LET[o.indexOf(txt(right))]; say = l.map(x => `${up(x[0])}: ${x[1]}`).join('. ') + '.'; keys = rec.split(',').map(p => `m${s}.${p}`);
    } else if (form === 'V') {
      const l = rec.split(',').map(p => { const [t, i] = p.split('.'); return X(s, t, 'm')[i] }); if (l.some(x => !x)) return null; const c = l[+ex]; q = `Which one of these goes with “${c[1]}”?`; o = l.map(x => up(x[0])); a = LET[+ex]; say = l.map(x => `${up(x[0])}: ${x[1]}`).join('. ') + '.'; keys = ['m' + s + '.' + rec.split(',')[+ex]];
    } else if (form === 'Q') {
      const [t, i] = rec.split('.'), e = X(s, t, 's')[i]; if (!e) return null; const [name, st] = e, p = [...ex].map(Number), n = p.length, right = Array.from({ length: n }, (_, k) => p.indexOf(k)), txt = k => k.map(j => 'ABCDEF'[j]).join(' → '), W = []; for (let z = 0; W.length < 3 && z < 90; z++) { const k = [...right], i = hash(id + z) % n, j = (i + 1 + hash(z + id) % (n - 1)) % n; [k[i], k[j]] = [k[j], k[i]]; const x = txt(k); if (x !== txt(right) && !W.includes(x)) W.push(x) }
      q = `Arrange in the right order: ${name[0].toLowerCase() === name[0] || /^[A-Z][a-z]* /.test(name) ? name[0].toLowerCase() + name.slice(1) : name}.\n` + p.map((k, j) => `${'ABCDEF'[j]}. ${up(st[k])}`).join('\n') + '\nChoose the correct answer from the options given below:'; o = byHash([txt(right), ...W], id); a = LET[o.indexOf(txt(right))]; say = `${name}: ${st.join(' → ')}.`; keys = ['q' + s + '.' + rec];
    } else if (form === 'R') { const [t, i] = rec.split('.'), e = X(s, t, 'a')[i]; if (!e) return null; q = `Given below are two statements, one marked Assertion A and the other Reason R.\nAssertion A: ${e[0]}.\nReason R: ${e[1]}.\nChoose the correct answer from the options given below:`; o = AR; a = LET[e[2] - 1]; say = AR[e[2] - 1] + '.'; keys = ['a' + s + '.' + rec] }
    else return null;
    const T = byRef(s + '.' + at); return { id, subject: S.p.split(' ')[0], topic: S.s, year: null, difficulty: 'Medium', type: KIND_N[form], page: null, book: T?.n || '', q, o, a, ex: say, src: '', flag: '', gen: 1, L, keys, fig, ref: s + '.' + at };
  }

  // ---------- past questions of a topic ----------
  let PB = null, pbN = -1; const pastBy = () => { if (pbN !== Q.length) { pbN = Q.length; PB = {}; for (const q of Q) (PB[q.topic + '|' + q.book] ??= []).push(q.id) } return PB };
  const pastOf = ref => { const T = byRef(ref); return T ? pastBy()[T.sec + '|' + T.n] || [] : [] };
  // What you answered before: 1 = right last time, -1 = wrong last time.
  function seen() { const m = {}; for (const a of attempts) for (const id in a.ans) { const q = byId[id]; if (!q || !a.ans[id]) continue; const v = a.ans[id] === q.a ? 1 : -1; for (const k of q.gen ? q.keys : [id]) m[k] = v } return m }

  // ---------- one new question on a topic ----------
  // C: what was used so far in this quiz. near: other topics of the same chapter that may lend a fact.
  const ctx = () => { const was = seen(), bad = kv('q-reports', {}); return { was, bad, used: {}, ids: new Set(), rank: k => was[k] === -1 ? 1 : was[k] === 1 ? 2 : 0 } };
  function facts(ref, us, C) { const [s, t] = ref.split('.'); return us.flatMap(u => (FX[s]?.[t]?.f[u] || []).map((x, f) => ({ p: [t, u, f].join('.'), key: [s, t, u, f].join('.'), x }))).filter(y => !C.bad[y.key]) }
  const best = (l, C, n, max = 1) => l.filter(y => (C.used[y.key] || 0) < max).map(y => [(C.used[y.key] || 0) * 10 + C.rank(y.key) * 3 + Math.random() * 2, y]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  function fresh(ref, us, form, C, near = [], max = 1) {
    const [s, t] = ref.split('.'), T = byRef(ref); if (!T || !FX[s]?.[t]) return null; us ??= T.subs.map((_, i) => i); let id, keys; const whole = us.length * 2 >= T.subs.length, v = y => 1 + rnd(choices(y.x).length - 1);
    if (form === 'N' || form === 'G') { const l = (MADE[ref] || []).filter(x => x[0] === form && us.includes(x[2]) && !C.bad[form + x[1]]).map(x => ({ key: form + x[1], i: x[1] })), y = best(l, C, 1, max)[0]; if (!y) return null; id = `g~${s}~${form}~${y.i}.${1 + rnd(99999)}`; keys = [y.key] }
    else if (form === 'D') { const y = best(facts(ref, us, C).filter(y => choices(y.x).length > 3), C, 1, max)[0]; if (!y) return null; id = `g~${s}~D~${y.p}~${mix([0, 1, 2, 3]).join('')}`; keys = [y.key] }
    else if ('SAW'.includes(form)) {
      const n = form === 'S' ? 2 : form === 'A' ? 5 : 4, own = best(facts(ref, us, C), C, n, max); if (!own.length || (form !== 'S' && own.length < 2)) return null; const more = own.length < n ? best(near.flatMap(([r, u]) => r === ref ? [] : facts(r, u, C)), C, n - own.length, max + 1) : []; let l = [...own, ...more]; if (l.length < n) return null; l = mix(l);
      const one = rnd(4), yes = rnd(2), right = i => form === 'S' ? Math.random() < .5 : form === 'W' ? (i === one) === !!yes : 0; let R = l.map((_, i) => right(i)); if (form === 'A') { const k = new Set(mix([0, 1, 2, 3, 4]).slice(0, 2 + rnd(3))); R = R.map((_, i) => k.has(i)) }
      id = `g~${s}~${form}~${l.map((y, i) => y.p + '.' + (R[i] ? 0 : v(y))).join(',')}${form === 'W' ? '~' + yes : ''}`; keys = l.map(y => y.key);
    } else if (form === 'M' || form === 'V') { if (!whole) return null; const l = X(s, t, 'm').map((m, i) => ({ key: `m${s}.${t}.${i}`, p: t + '.' + i, d: m[1] })).filter(y => !C.bad[y.key]), y = best(l, C, 4, max); if (y.length < 4 || new Set(y.map(x => x.d)).size < 4) return null; if (form === 'M') { id = `g~${s}~M~${y.map(x => x.p).join(',')}~${mix([0, 1, 2, 3]).join('')}`; keys = y.map(x => x.key) } else { const k = rnd(4); id = `g~${s}~V~${y.map(x => x.p).join(',')}~${k}`; keys = [y[k].key] } }
    else if (form === 'Q') { if (!whole) return null; const y = best(X(s, t, 's').map((e, i) => ({ key: `q${s}.${t}.${i}`, i, n: e[1].length })).filter(y => !C.bad[y.key]), C, 1, max)[0]; if (!y) return null; let p; do p = mix(Array.from({ length: y.n }, (_, i) => i)); while (p.every((x, i) => x === i)); id = `g~${s}~Q~${t}.${y.i}~${p.join('')}`; keys = [y.key] }
    else if (form === 'R') { if (!whole) return null; const y = best(X(s, t, 'a').map((e, i) => ({ key: `a${s}.${t}.${i}`, i })).filter(y => !C.bad[y.key]), C, 1, max)[0]; if (!y) return null; id = `g~${s}~R~${t}.${y.i}`; keys = [y.key] }
    const sig = form === 'N' || form === 'G' ? id : form + [...keys].sort().join(); if (C.ids.has(sig)) return null; const q = make(id); if (!q) return null; C.ids.add(sig); byId[id] = q; for (const k of keys) C.used[k] = (C.used[k] || 0) + 1; return id;
  }

  // ---------- a quiz on chosen topics ----------
  const MIXES = { Physics: { N: 48, G: 14, D: 22, S: 10, W: 4, Q: 2 }, Chemistry: { N: 22, D: 34, S: 14, G: 6, A: 6, W: 6, M: 5, V: 3, Q: 3, R: 1 }, Biology: { D: 36, S: 15, A: 10, W: 7, M: 11, V: 5, Q: 6, R: 4, G: 5, N: 3 } };
  const draw1 = w => { let n = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((n -= w[k]) < 0) return k; return Object.keys(w)[0] };
  // pick: { "20.3": [0, 2, 5] } = topic and the numbers of its chosen sub-topics
  async function build(pick, n) {
    await load(); const C = ctx(), refs = Object.keys(pick).filter(r => byRef(r)), P = mix([...new Set(refs.flatMap(pastOf))].filter(id => !C.bad[id] && C.rank(id) < 2)).sort((a, b) => C.rank(a) - C.rank(b)), out = [], G = [], turn = {}, want = Math.max(n - P.length, n - Math.round(n * .45));
    const near = r => refs.filter(x => x.split('.')[0] === r.split('.')[0]).map(x => [x, pick[x]]);
    for (let t = 0; G.length < want && t < n * 25 && refs.length; t++) { const r = mix(refs).sort((a, b) => (turn[a] || 0) - (turn[b] || 0))[0]; turn[r] = (turn[r] || 0) + 1; const f = draw1(MIXES[SYL[r.split('.')[0]].p.split(' ')[0]]), id = fresh(r, pick[r], f, C, near(r), t < n * 8 ? 1 : t < n * 16 ? 2 : 3); if (id) G.push(id) }
    out.push(...P.slice(0, n - G.length)); return { ids: mix([...out, ...G]), past: out.length, fresh: G.length, all: P.length };
  }

  // ---------- a whole predicted paper ----------
  // o: { n: 180 | 90 | 45, sub: '' | subject, vary: share of the questions from topics that the last 3 papers did not ask, style }
  async function paper(o) {
    await load(); const C = ctx(), SUBS = o.sub ? [o.sub] : ['Physics', 'Chemistry', 'Biology'], size = s => o.sub ? o.n : s === 'Biology' ? o.n / 2 : s === 'Physics' ? Math.floor(o.n / 4) : Math.ceil(o.n / 4), slots = [];
    for (const s of SUBS) {
      const full = s === 'Biology' ? 90 : 45, k = size(s) / full, ch = SYL.map((x, i) => i).filter(i => SYL[i].p.startsWith(s)), cnt = {}; let sum = 0;
      for (const i of ch) { const [e, lo, hi] = NC[i], x = e * k; cnt[i] = Math.min(k === 1 ? hi : Math.ceil(hi * k), Math.max(k === 1 ? lo : 0, Math.floor(x) + (Math.random() < x % 1 ? 1 : 0))); sum += cnt[i] }
      for (let t = 0; sum !== size(s) && t < 4000; t++) { const w = {}, more = sum < size(s); for (const i of ch) { const [e, lo, hi] = NC[i], roof = t > 2000 ? 99 : Math.max(1, Math.ceil(hi * Math.max(1, k))); if (more ? cnt[i] < roof : cnt[i] > (k === 1 && t < 2000 ? lo : 0)) w[i] = more ? e : 1 / e } const i = draw1(w); cnt[i] += more ? 1 : -1; sum += more ? 1 : -1 }
      for (const i of ch) for (let j = 0; j < cnt[i]; j++) slots.push({ s, i });
    }
    // Which of the questions come from topics the last three papers did not ask
    const pool = {}, tops = (i, old) => SYL[i].t.map((_, j) => i + '.' + j).filter(r => (NF[r]?.[4] === 1) !== old), goal = Math.round(slots.length * o.vary / 100); let diff = 0;
    for (const x of mix(slots)) { const a = tops(x.i, true).length, b = tops(x.i, false).length; x.old = !b || (a && diff < goal && Math.random() < .75); if (x.old) diff++ }
    for (const x of mix(slots)) { if (diff === goal) break; if (diff < goal && !x.old && tops(x.i, true).length) { x.old = true; diff++ } else if (diff > goal && x.old && tops(x.i, false).length) { x.old = false; diff-- } }
    const recent = new Set(['NEET 2025', 'NEET 2026 (3 May, cancelled)', 'NEET 2026 Re-exam']), took = new Set(), nr = { past: 0, fresh: 0, old: 0 };
    for (const x of slots) {
      const key = x.i + '|' + x.old, W = pool[key] ??= {}; if (!Object.keys(W).length) for (const r of tops(x.i, x.old)) W[r] = Math.max(.03, NF[r]?.[0] ?? .2); const tries = []; let r = draw1(W); delete W[r]; tries.push(r, ...mix(Object.keys(W)), ...mix(SYL[x.i].t.map((_, j) => x.i + '.' + j))); const near = SYL[x.i].t.map((t, j) => [x.i + '.' + j, t[2].map((_, u) => u)]);
      const KT = { D: /Direct|Fill/, N: /Numerical|Symbolic/, M: /Match/, Q: /Order/, A: /Multi/, S: /Two/, R: /Assertion/, G: /^$/ }, past = (r, t) => { const l = pastOf(r).filter(id => !took.has(id) && !C.bad[id] && !recent.has(byId[id].src) && (!t || KT[t].test(byId[id].type))), id = mix(l).sort((a, b) => C.rank(a) - C.rank(b))[0]; if (id) { took.add(id); nr.past++ } return id };
      const make1 = (r, f, max) => { const id = fresh(r, null, f, C, near, max); if (id) nr.fresh++; return id }; let id = null, kind = draw1(NSTYLE[o.style][x.s]); if (Math.random() < (kind === 'N' ? .1 : .06)) kind = 'G';
      // First the kind this style asks for, new or from an older paper. Then any kind on the same topics. Then the rest of the chapter.
      const first = tries.slice(0, 3), order = [...new Set(x.s === 'Physics' ? ['N', 'G', 'D', 'S', 'W'] : ['D', 'N', 'S', 'M', 'W', 'G', 'V', 'Q', 'A'])], uniq = [...new Set(tries)];
      for (const r of first) { if (!r) continue; id = Math.random() < .4 ? past(r, kind) || make1(r, kind, 1) : make1(r, kind, 1) || past(r, kind); if (id) break }
      for (const max of [1, 2, 4]) { if (id) break; for (const r of uniq) { for (const f of order) if (id = make1(r, f, max)) break; id ||= past(r); if (id) break } }
      x.id = id;
    }
    const done = slots.filter(x => x.id), ids = SUBS.flatMap(s => mix(done.filter(x => x.s === s)).map(x => x.id)); for (const id of ids) { const q = byId[id], r = q.ref || T_REF.get(q.topic + '|' + q.book); if (r && NF[r]?.[4] !== 1) nr.old++ } return { ids, ...nr };
  }

  // ---------- old attempts ----------
  async function ready(l) { if (!l.some(id => GEN(id) && !byId[id])) return false; await load(); for (const id of l) if (GEN(id) && !byId[id]) { const q = make(id); if (q) byId[id] = q } return true }
  function add() {
    const l = [...attempts.flatMap(a => Object.keys(a.ans)), ...(run?.ids || [])].filter(GEN); if (FX) for (const id of l) { const q = make(id); if (q) byId[id] = q }
    if (l.some(id => !byId[id])) ready(l).then(ok => { if (!ok || document.activeElement?.matches?.('input,textarea,select') || document.querySelector('dialog[open]')) return; const y = scrollY; if (now === 'home') drawHome(); else if (now === 'analysis') drawAnalysis(); else if (VIEW[now]) drawPage(); scrollTo(0, y) }, () => {});
  }

  // ---------- the window where you start a quiz ----------
  const pickOf = t => { const p = {}; for (const k in t) { const r = T_REF.get(k), T = TOPIC.get(k); if (!r || !T) continue; const l = t[k].map(s => T.subs.indexOf(s)).filter(i => i >= 0); if (l.length) p[r] = l } return p };
  const C = { t: {}, n: 10, inst: true, title: '', lab: '', all: {} };
  async function openFor(t, title, lab) { C.all = t; C.t = structuredClone(t); C.title = title; C.lab = lab; C.n = Object.keys(t).length > 5 ? 20 : 10; C.say = ''; draw(); try { await load(); draw() } catch (e) { C.say = e.message; draw() } }
  const count = () => { if (!FX) return null; const p = pickOf(C.t); let f = 0, n = 0, old = 0; for (const r in p) { const [s, t] = r.split('.'); for (const u of p[r]) f += FX[s]?.[t]?.f[u]?.length || 0; n += (MADE[r] || []).filter(x => p[r].includes(x[2])).length; if (p[r].length * 2 >= byRef(r).subs.length) f += X(s, t, 'm').length + X(s, t, 's').length + X(s, t, 'a').length; old += pastOf(r).length } return { f, n, old } };
  function draw() {
    const c = count(), subs = Object.values(C.t).flat().length, none = c && !c.f && !c.old && !c.n, d = $('sheet')?.open && $('sheet').querySelector('.tq'), y = d ? $('sheet').scrollTop : 0, many = Object.keys(C.all).length > 5;
    sheet(`<div class="tq"><h2>${esc(C.title)}</h2><p class="soft">Tap a ${many ? '' : 'sub-'}topic to leave it out.</p>${many ? `<div class="chips">${Object.keys(C.all).map(k => `<button type="button" class="chip" data-tqt1="${esc(k)}" aria-pressed="${!!C.t[k]?.length}">${esc(TOPIC.get(k)?.n || k)}</button>`).join('')}</div>` : Object.keys(C.all).map(k => `<h3>${esc(TOPIC.get(k)?.n || k)}</h3><div class="chips">${C.all[k].map(s => `<button type="button" class="chip" data-tqs="${esc(s)}" data-k="${esc(k)}" aria-pressed="${!!C.t[k]?.includes(s)}">${esc(s)}</button>`).join('')}</div>`).join('')}
      <h3>How many questions?</h3><div class="seg" role="group" aria-label="How many questions">${[10, 20, 30, 45].map(n => `<button type="button" data-tqn="${n}" aria-pressed="${C.n === n}">${n}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="tq-i" ${C.inst ? 'checked' : ''}>Show the answer after each question</label>
      <p class="small soft" role="status">${C.say ? esc(C.say) : !c ? 'Checking the questions…' : none ? 'There are no questions for these yet. New ones are added every night.' : [c.old ? pl(c.old, 'past question') : '', c.f ? `new ones from ${pl(c.f, 'checked fact')}` : '', c.n ? pl(c.n, 'kind') + ' of number and drawing questions' : ''].filter(Boolean).join(', ') + '. What you have not seen comes first.' + (c.f * 2 + c.n * 2 + c.old < C.n * 1.3 ? ' This choice may give fewer than you asked for.' : '')}</p>
      <div class="row"><button type="button" class="btn go" data-tqgo ${!subs || !c || none ? 'disabled' : ''}>Start</button><button type="button" class="btn" data-shut>Not now</button></div></div>`);
    $('sheet').scrollTop = y;
  }
  const launch = (r, lab, opt = {}) => { const f = () => { begin(r.ids, lab, opt.limit); run.instant = !!opt.inst; run.tq = 1; store.set('run', run); drawQ() }; run ? ask('Start a new quiz?', 'Your unfinished quiz will be discarded and not saved.', 'Start new', f) : f() };
  async function start_() {
    C.inst = $('tq-i').checked; const b = document.querySelector('[data-tqgo]'); b.disabled = true; b.textContent = 'Making it…'; let r;
    try { r = await build(pickOf(C.t), C.n) } catch (e) { C.say = e.message; return draw() } if (!r.ids.length) { C.say = 'You have answered everything here. New questions are added every night.'; return draw() }
    last = { lab: C.lab, t: C.all, title: C.title }; $('sheet').close(); launch(r, C.lab, { inst: C.inst });
  }
  const clsLab = r => `Session ${r.class_no} · ${Object.keys(covOf(r.id)?.t || {}).map(k => TOPIC.get(k)?.n || k).join(', ')}`.slice(0, 280);
  const forClass = id => { const r = state.classes.find(x => x.id === id), t = covOf(id)?.t; if (r && t) openFor(t, 'Quiz on what you studied', clsLab(r)) };
  const forTopic = k => { const T = TOPIC.get(k); if (T) openFor({ [k]: [...T.subs] }, `Quiz on ${T.n}`, 'Topic · ' + T.n) };
  const forSec = si => openFor(Object.fromEntries(T_AT[si].map(T => [T.k, [...T.subs]])), SYL[si].s, 'Chapter · ' + SYL[si].s);
  // The button on a session, with the last score
  function classBtn(id) {
    const r = state.classes.find(x => x.id === id); if (!r) return ''; if (!covOf(id)?.t) return `<button class="mini" data-edit="${esc(id)}">Choose topics for a quiz</button>`;
    const a = attempts.filter(x => String(x.label).startsWith(`Session ${r.class_no} ·`)).at(-1), m = a && mark(a.ans); return `<button class="mini tqb" data-tqc="${esc(id)}">Quiz${m?.total ? ` <b>${m.right}/${m.total}</b>` : ''}</button>`;
  }
  const askBox = () => { const r = C.ask && state.classes.find(x => x.id === C.ask); return r && covOf(r.id)?.t ? `<section class="panel tq-ask"><h2>Try a quiz on what you just studied?</h2><p>${esc(covText(r.id, 8))}</p><div class="row"><button class="btn go" data-tqc="${esc(r.id)}">Start a quiz</button><button class="btn" data-tqlater>Later</button></div></section>` : '' };
  const saved = id => { C.ask = covOf(id)?.t ? id : '' };

  // ---------- what a question shows ----------
  const tagOf = (q, mixed) => q.gen ? `<p class="tq-tag"><span class="tag n">New question</span></p>${q.fig ? '' : ''}` : mixed ? `<p class="tq-tag"><span class="tag p">${esc(q.src || 'Past question')}</span></p>` : '';
  const why = q => `<div class="expl tq-x"><b>Why</b>${q.L ? q.L.map(([ok, name, t]) => `<p><i class="${ok ? 'y' : 'x'}" aria-hidden="true">${ok ? '✓' : '✕'}</i><span><b>${esc(name)}</b> ${ok ? 'is right.' : `is wrong. ${esc(t)}`}</span></p>`).join('') : `<p><span>${esc(q.ex)}</span></p>`}<button type="button" class="linkb small" data-tqr="${esc(q.id)}">Report a mistake</button></div>`;
  // Under a past question: the facts to remember on its topic
  function remember(q) {
    const r = T_REF.get(q.topic + '|' + q.book); if (!r) return ''; const [s, t] = r.split('.'), l = (FX?.[s]?.[t]?.f || []).flat(), w = (q.q + ' ' + q.o.join(' ')).toLowerCase(), hit = x => fill(x, 0).toLowerCase().split(/[^a-z0-9α-ω]+/).filter(z => z.length > 4 && w.includes(z)).length, top = l.map(x => [hit(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => fill(x[1], 0));
    return `<div class="expl"><b>Topic:</b> ${esc(q.book)}${top.length ? `<br><b>Remember:</b><ul class="plain">${top.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<span class="small soft">${esc(q.src)}</span> <button type="button" class="linkb small" data-tqt="${esc(q.topic + '|' + q.book)}">More on this topic</button> <button type="button" class="linkb small" data-tqr="${esc(q.id)}">Report a mistake</button></div>`;
  }
  function report(id) { const q = byId[id], l = q.gen ? q.keys.map((k, i) => [k, q.L ? q.L[i][1] : 'This question']) : [[id, 'This question']]; sheet(`<div class="tq"><h2>What looks wrong?</h2><p class="soft">It will not be asked again. Your report stays in your own database.</p><div class="tq-r">${(q.L ? l : l.slice(0, 1)).map(([k, n], i) => `<button type="button" class="btn" data-tqk="${esc(q.L || !q.gen ? k : q.keys.join(' '))}" data-tx="${esc(clip(q.L ? q.L[i][2] || q.q.split('\n')[i + 1] : q.q, 200))}">${esc(n)}</button>`).join('')}<button type="button" class="btn" data-shut>Nothing, go back</button></div></div>`) }
  const reports = () => { const l = Object.entries(kv('q-reports', {})).filter(x => x[1]); return l.length ? `<details class="panel mis"><summary><b>${pl(l.length, 'question')} you reported</b></summary><ul>${l.map(([k, v]) => `<li>${esc(v)} <span class="soft small">(${esc(k)})</span></li>`).join('')}</ul><div class="row"><button class="btn" data-tqcopy>Copy, to send to Claude</button></div></details>` : '' };
  const again = a => last && last.lab === a.label ? '<button class="btn" data-tqagain>New questions, same topics</button>' : '';

  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tqc) { if (C.ask === d.tqc) C.ask = ''; return forClass(d.tqc) } if (d.tqt) return now === 'quiz' && run && !run.instant ? 0 : forTopic(d.tqt); if (d.tqsec) return forSec(+d.tqsec);
    if (d.tqt1) { if (C.t[d.tqt1]) delete C.t[d.tqt1]; else C.t[d.tqt1] = [...C.all[d.tqt1]]; C.inst = $('tq-i').checked; C.say = ''; draw(); return [...document.querySelectorAll('[data-tqt1]')].find(x => x.dataset.tqt1 === d.tqt1)?.focus({ preventScroll: true }) }
    if (d.tqs) { const l = C.t[d.k] || []; C.t[d.k] = l.includes(d.tqs) ? l.filter(x => x !== d.tqs) : C.all[d.k].filter(x => x === d.tqs || l.includes(x)); C.inst = $('tq-i').checked; C.say = ''; draw(); return [...document.querySelectorAll('[data-tqs]')].find(x => x.dataset.tqs === d.tqs && x.dataset.k === d.k)?.focus({ preventScroll: true }) }
    if (d.tqn) { C.n = +d.tqn; C.inst = $('tq-i').checked; draw(); return document.querySelector(`[data-tqn="${d.tqn}"]`).focus({ preventScroll: true }) }
    if ('tqgo' in d) return start_(); if ('tqlater' in d) { C.ask = ''; return drawPage() } if ('tqagain' in d) return openFor(last.t, last.title, last.lab); if (d.tqr) return report(d.tqr);
    if (d.tqk) { const ks = d.tqk.split(' '); setKv('q-reports', { ...kv('q-reports', {}), ...Object.fromEntries(ks.map(k => [k, d.tx])) }); $('sheet').close(); return document.querySelectorAll('[data-tqr]').forEach(x => { if (ks.some(k => byId[x.dataset.tqr]?.keys?.includes(k) || x.dataset.tqr === k)) x.replaceWith(Object.assign(document.createElement('span'), { className: 'small soft', textContent: 'Reported. It will not be asked again.' })) }) }
    if ('tqcopy' in d) { try { await navigator.clipboard.writeText(Object.entries(kv('q-reports', {})).map(x => x.reverse().join(' — ')).join('\n')); b.textContent = 'Copied' } catch { b.textContent = 'Could not copy' } }
  });
  window.TQ = { strip: () => '', add, ready, build, paper, make, launch, openFor, forClass, forTopic, forSec, classBtn, askBox, saved, tagOf, why, remember, again, reports, pickOf, GEN, load, pastOf, facts: () => FX, made: MADE };
  load().catch(() => {});
})();
