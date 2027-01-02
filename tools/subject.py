"""Asks the database for the code of the subject being studied now and writes it to qz/now.json. Nothing else can be read this way."""
import json, re, urllib.request
c = open('config.js', encoding='utf8').read(); g = lambda k: re.search(k + r'\s*=\s*"([^"]+)"', c)[1]
try:
    r = urllib.request.Request(g('SUPABASE_URL') + '/rest/v1/rpc/subject_now', b'{}', {'apikey': g('SUPABASE_KEY'), 'content-type': 'application/json'})
    v = json.load(urllib.request.urlopen(r, timeout=20))
    if v and re.fullmatch(r'MOD-\d\d', str(v.get('code'))) and re.fullmatch(r'\d{4}-\d\d-\d\d', str(v.get('since'))):
        json.dump({'code': v['code'], 'since': v['since']}, open('qz/now.json', 'w')); print('Subject now:', v['code'])
    else: print('No subject chosen yet, keeping the last one')
except Exception as e: print('Could not ask, keeping the last one:', str(e)[:200])
