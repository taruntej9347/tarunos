#!/usr/bin/env python3
"""Adds checked facts to the topic quiz of Tarun OS. Used by the nightly task.

  python3 tools/qz.py status        what is being studied now, and which sub-topics have the fewest facts
  python3 tools/qz.py plan 20.3     the sub-topics and the facts already there for one topic
  python3 tools/qz.py add facts.txt checks every line and adds the good ones

Lines of the file to add:
  20.3.4 | The MPC has {six|five|nine} members.                                  a fact: topic 20.3, sub-topic 4. The FIRST choice is right.
  20.3 = Hawkish stance : giving more weight to controlling inflation            the meaning of a term
  20.3.4 | The RBI ... {a|b} ... | 2027-01-02 | PIB | https://www.pib.gov.in/... current affairs: date, source and link
Facts only ever go at the end of a list, because old quiz results point to them by number. Never delete or reorder lines.
"""
import json, os, re, subprocess, sys
from collections import Counter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); QZ = os.path.join(R, 'qz')
js = "const vm=require('vm'),fs=require('fs'),c={};vm.createContext(c);vm.runInContext(fs.readFileSync('syllabus.js','utf8')+fs.readFileSync('mapdata.js','utf8')+';this.S=SYL;this.P=MAP_PYQ;this.C=typeof MAP_CLASS===\"undefined\"?{}:MAP_CLASS',c);console.log(JSON.stringify([c.S.map(s=>[s.s,s.m,s.t.map(t=>[t[0],t[2]])]),c.P]))"
SYL, PYQ = json.loads(subprocess.run(['node', '-e', js], cwd=R, capture_output=True, text=True, check=True).stdout)
read = lambda p, d: json.load(open(p, encoding='utf8')) if os.path.exists(p) else d
def write(p, v): os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf8').write(json.dumps(v, ensure_ascii=False, separators=(',', ':')))
def group(s):
    c = Counter(k.split('/')[0] for k, l in PYQ.items() for r in l if r.split('.')[0] == str(s)); return c.most_common(1)[0][0] if c else SYL[s][0]
def section(s): return read(f'{QZ}/{s}.json', None) or {'s': SYL[s][0], 'g': group(s), 't': {str(i): {'f': [[] for _ in t[1]], 't': []} for i, t in enumerate(SYL[s][2])}}
def files(): return read(f'{QZ}/new/index.json', [])
true = lambda x: re.sub(r'\{([^{}|]*)[^{}]*\}', r'\1', x)
norm = lambda x: re.sub(r'[^a-z0-9 ]', '', true(x).lower()).strip()
def now():
    n = read(f'{QZ}/now.json', {}); code = n.get('code', ''); S = [i for i, s in enumerate(SYL) if s[1] == code]; return code, n, S

def status():
    code, n, S = now(); print('Subject now:', code, '| since', n.get('since', '?'), '| areas:', ', '.join(f'{i} {SYL[i][0]}' for i in S) or 'none: only add current affairs')
    for s in S:
        d = section(s); l = []
        for t, T in enumerate(SYL[s][2]):
            for u, name in enumerate(T[1]): l.append((len(d['t'][str(t)]['f'][u]), f'{s}.{t}.{u}', T[0], name))
        tot = sum(x[0] for x in l); print(f"\n{s} {SYL[s][0]}: {tot} facts for {len(l)} sub-topics. Under 10: {sum(x[0] < 10 for x in l)}. Empty: {sum(not x[0] for x in l)}")
        for c, r, t, name in sorted(l, key=lambda x: x[0])[:25]: print(f'  {r}  {c} facts  {t} > {name}')
    k = files(); e = read(f'{QZ}/new/{k[-1]}.json', []) if k else []; print('\nLatest current affairs already added:'); [print('  ', x['d'], x['r'], true(x['x'])) for x in e[-25:]]

def plan(ref):
    s, t = map(int, ref.split('.')[:2]); d = section(s)['t'][str(t)]; print(SYL[s][0], '>', SYL[s][2][t][0])
    for u, name in enumerate(SYL[s][2][t][1]): print(f'{s}.{t}.{u} {name}'); [print('    -', x) for x in d['f'][u]]
    print('Terms:', '; '.join(x[0] for x in d['t']) or 'none')

def add(path):
    D = {}; seen = set(); bad = []; done = Counter(); new = {}
    def sec(s): D[s] = D.get(s) or section(s); return D[s]
    for f in files():
        for e in read(f'{QZ}/new/{f}.json', []): seen.add(norm(e['x']))
    for l in open(path, encoding='utf8'):
        l = l.strip()
        if not l or l[0] == '#': continue
        m = re.match(r'(\d+)\.(\d+)(?:\.(\d+))?\s*([|=])\s*(.+)$', l)
        if not m: bad.append(('not a line this tool knows', l)); continue
        s, t, u = int(m[1]), int(m[2]), None if m[3] is None else int(m[3])
        if s >= len(SYL) or t >= len(SYL[s][2]) or (u is not None and u >= len(SYL[s][2][t][1])): bad.append(('no such topic', l)); continue
        d = sec(s)['t'][str(t)]
        if m[4] == '=':
            a, _, b = m[5].partition(' : ')
            if not b or len(b) > 170: bad.append(('write it as Term : meaning, under 170 letters', l))
            elif a.lower().strip() in [x[0].lower() for x in d['t']]: bad.append(('term is already there', l))
            else: d['t'].append([a.strip(), b.strip().rstrip('.')]); done['terms'] += 1
            continue
        p = re.split(r'\s+\|\s+(?=\d{4}-\d\d-\d\d\s+\|)', m[5]); x = p[0].strip(); c = re.findall(r'\{([^{}]*)\}', x); o = [y.strip() for y in c[0].split('|')] if len(c) == 1 else []
        why = None
        if len(o) < 2 or not all(o) or len({y.lower() for y in o}) != len(o) or re.search(r'[{}|]', re.sub(r'\{[^{}]*\}', '', x)): why = 'needs exactly one {right|wrong} part with different choices'
        elif not 25 < len(true(x)) < 230: why = 'too short or too long'
        elif not x.endswith('.'): why = 'end it with a full stop'
        elif re.match(r'(It|Its|This|These|Those|They|He|She|Here)\b', x): why = 'must make sense alone: name the thing it is about'
        for e in d['f']:
            for y in e: seen.add(norm(y))
        if not why and norm(x) in seen: why = 'already there'
        if len(p) > 1:
            q = [y.strip() for y in p[1].split(' | ')]
            if not why and (len(q) != 3 or not re.match(r'https://[^\s"<>]+$', q[2])): why = 'current affairs need | date | source | https link'
            if not why: seen.add(norm(x)); new.setdefault(q[0][2:4] + q[0][5:7], []).append({'r': '.'.join(y for y in m.group(1, 2, 3) if y), 'd': q[0], 's': q[1][:60], 'u': q[2], 'c': 1, 'x': x}); done['current affairs'] += 1
        elif not why:
            if u is None: why = 'a fact needs its sub-topic number'
            else: d['f'][u].append(x); seen.add(norm(x)); done['facts'] += 1
        if why: bad.append((why, l))
    for s, d in D.items():
        if any(x for t in d['t'].values() for x in t['f']): write(f'{QZ}/{s}.json', d)
    write(f'{QZ}/index.json', sorted(int(f[:-5]) for f in os.listdir(QZ) if re.match(r'\d+\.json$', f)))
    for f, l in new.items(): write(f'{QZ}/new/{f}.json', read(f'{QZ}/new/{f}.json', []) + l)
    write(f'{QZ}/new/index.json', sorted(set(files()) | set(new)))
    print('Added:', dict(done) or 'nothing'); [print('Left out:', w, '->', l[:150]) for w, l in bad]

if __name__ == '__main__':
    a = sys.argv[1:] or ['status']
    status() if a[0] == 'status' else plan(a[1]) if a[0] == 'plan' else add(a[1]) if a[0] == 'add' else print(__doc__)
