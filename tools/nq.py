#!/usr/bin/env python3
"""Adds checked facts to the question maker of NEET OS (the neet/ folder). Used by the nightly task.

  python3 tools/nq.py status         which sub-topics to write for tonight: likely topics with the fewest facts come first
  python3 tools/nq.py plan 58.3      the sub-topics, facts, pairs and sequences that one topic already has
  python3 tools/nq.py add facts.txt  checks every line and adds the good ones

Lines of the file to add. 58.3.1 means chapter 58, topic 3, sub-topic 1:
  58.3.1 | The ribosomes of a chloroplast are {70S|80S|60S|40S}.       a fact with FOUR choices. The FIRST one is right.
  58.3 = Amyloplast : starch                                            a pair for "match the list". A topic needs at least 4
  58.3 ~ Stages of mitosis : prophase > metaphase > anaphase > telophase   things in their right order, 3 to 6 of them
  58.3 & Assertion sentence | Reason sentence | 1                       1 both true and R explains A, 2 both true but it does not, 3 A true R false, 4 A false R true
Facts only ever go at the end of a list, because old quiz results point to them by number. Never delete or reorder lines.
"""
import json, os, re, subprocess, sys
from collections import Counter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = os.path.join(R, 'neet', 'qz', 'facts.json')
js = "const vm=require('vm'),fs=require('fs'),c={};vm.createContext(c);vm.runInContext(fs.readFileSync('neet/syllabus.js','utf8')+';this.S=SYL;this.N=NF',c);console.log(JSON.stringify([c.S.map(s=>[s.s,s.p,s.t.map(t=>[t[0],t[2]])]),c.N]))"
SYL, NF = json.loads(subprocess.run(['node', '-e', js], cwd=R, capture_output=True, text=True, check=True).stdout)
D = json.load(open(F, encoding='utf8'))
true = lambda x: re.sub(r'\{([^{}|]*)[^{}]*\}', r'\1', x)
norm = lambda x: re.sub(r'[^a-z0-9 ]', '', true(x).lower()).strip()

def status():
    l = []
    for s, S in enumerate(SYL):
        for t, T in enumerate(S[2]):
            for u, name in enumerate(T[1]): n = len(D[str(s)][t]['f'][u]); l.append((n, -(NF.get(f'{s}.{t}') or [.3])[0], f'{s}.{t}.{u}', S[1], S[0], T[0], name))
    print(f"{sum(x[0] for x in l)} facts for {len(l)} sub-topics. Empty: {sum(not x[0] for x in l)}. Under 3: {sum(x[0] < 3 for x in l)}. Under 10: {sum(x[0] < 10 for x in l)}")
    for p in ['Biology', 'Chemistry', 'Physics']:
        m = sorted((x for x in l if x[3].startswith(p) and x[0] < 10), key=lambda x: (x[0] >= 3, x[0] + x[1] * 6))[:30]; print('\n' + p); [print(f'  {r}  {n} facts  {a} {b} > {c} > {d}') for n, _, r, a, b, c, d in m]
    few = [(f'{s}.{t}', S[0], T[0]) for s, S in enumerate(SYL) for t, T in enumerate(S[2]) if S[1].startswith('Bio') and len(D[str(s)][t].get('m', [])) < 4]; print('\nBiology topics without enough pairs to match:', '; '.join(f'{r} {b}' for r, a, b in few[:25]))

def plan(ref):
    s, t = map(int, ref.split('.')[:2]); d = D[str(s)][t]; print(SYL[s][1], '>', SYL[s][0], '>', SYL[s][2][t][0])
    for u, name in enumerate(SYL[s][2][t][1]): print(f'{s}.{t}.{u} {name}'); [print('    -', x) for x in d['f'][u]]
    print('Pairs:', d.get('m', [])); print('Sequences:', d.get('s', [])); print('Assertions:', d.get('a', []))

def add(path):
    seen = {norm(x) for c in D.values() for t in c for u in t['f'] for x in u}; bad = []; done = Counter()
    for l in open(path, encoding='utf8'):
        l = l.strip()
        if not l or l[0] == '#': continue
        m = re.match(r'(\d+)\.(\d+)(?:\.(\d+))?\s*([|=~&])\s*(.+)$', l)
        if not m: bad.append(('not a line this tool knows', l)); continue
        s, t, u, k, x = int(m[1]), int(m[2]), None if m[3] is None else int(m[3]), m[4], m[5].strip()
        if s >= len(SYL) or t >= len(SYL[s][2]) or (u is not None and u >= len(SYL[s][2][t][1])): bad.append(('no such topic', l)); continue
        d = D[str(s)][t]; why = None
        if k == '|':
            c = re.findall(r'\{([^{}]*)\}', x); o = [y.strip() for y in c[0].split('|')] if len(c) == 1 else []
            if u is None: why = 'a fact needs its sub-topic number'
            elif len(o) != 4 or not all(o) or len({y.lower() for y in o}) != 4 or re.search(r'[{}|]', re.sub(r'\{[^{}]*\}', '', x)): why = 'needs exactly one {right|wrong|wrong|wrong} part with four different choices'
            elif not 20 < len(true(x)) < 230: why = 'too short or too long'
            elif not x.endswith('.'): why = 'end it with a full stop'
            elif re.match(r'(It|Its|This|These|Those|They|He|She|Here)\b', x): why = 'must make sense alone: name the thing it is about'
            elif norm(x) in seen: why = 'already there'
            else: d['f'][u].append(x); seen.add(norm(x)); done['facts'] += 1
        elif k == '=':
            a, _, b = x.partition(' : '); old = d.get('m', [])
            if not b or len(b) > 90 or len(a) > 60: why = 'write it as Term : match, both short'
            elif any(a.lower().strip() == y[0].lower() or b.lower().strip() == y[1].lower() for y in old): why = 'the term or its match is already there'
            else: d.setdefault('m', []).append([a.strip(), b.strip().rstrip('.')]); done['pairs'] += 1
        elif k == '~':
            a, _, b = x.partition(' : '); q = [y.strip() for y in b.split(' > ')]
            if not 3 <= len(q) <= 6 or len(set(q)) != len(q): why = 'write it as Title : first > second > third, 3 to 6 different steps'
            elif any(q == y[1] for y in d.get('s', [])): why = 'already there'
            else: d.setdefault('s', []).append([a.strip(), q]); done['sequences'] += 1
        else:
            q = [y.strip().rstrip('.') for y in x.split(' | ')]
            if len(q) != 3 or q[2] not in '1234' or not q[2]: why = 'write it as Assertion | Reason | 1 to 4'
            elif any(q[0] == y[0] for y in d.get('a', [])): why = 'already there'
            else: d.setdefault('a', []).append([q[0], q[1], int(q[2])]); done['assertions'] += 1
        if why: bad.append((why, l))
    open(F, 'w', encoding='utf8').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))
    print('Added:', dict(done) or 'nothing'); [print('Left out:', w, '->', l[:150]) for w, l in bad]

if __name__ == '__main__':
    a = sys.argv[1:] or ['status']
    status() if a[0] == 'status' else plan(a[1]) if a[0] == 'plan' else add(a[1]) if a[0] == 'add' else print(__doc__)
