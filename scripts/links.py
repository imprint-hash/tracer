"""Turns NHTSA's public files into cases for scripts/links.js. Rules: docs/link-test.md
Usage: python3 scripts/links.py <folder with the NHTSA zip files> <output.json>"""
import datetime as dt
import io
import json
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

folder, out = Path(sys.argv[1]), sys.argv[2]


def rows(name):
    with zipfile.ZipFile(folder / f'{name}.zip') as z, z.open(z.namelist()[0]) as f:
        for line in io.TextIOWrapper(f, encoding='latin-1', newline='\n'):
            yield line.rstrip('\r\n').split('\t')


def top(c):
    s = c.strip().upper().split(':')[0].strip()
    for start, name in (('SERVICE BRAKES', 'SERVICE BRAKES'), ('ENGINE', 'ENGINE'), ('FUEL', 'FUEL SYSTEM')):
        if s.startswith(start):
            return name
    return s


iso = lambda s: f'{s[:4]}-{s[4:6]}-{s[6:8]}'
minus_two_years = lambda s: (dt.date.fromisoformat(iso(s)) - dt.timedelta(days=730)).strftime('%Y%m%d')

campaigns = {}
for r in rows('FLAT_RCL_POST_2010'):
    if len(r) < 16 or r[10] != 'V' or not r[4].isdigit() or r[4] == '9999':
        continue
    c = campaigns.setdefault(r[1], {'id': r[1], 'models': set(), 'years': set(), 'part': top(r[6]), 'begin': set(), 'filed': r[15]})
    c['models'].add((r[2].strip().upper(), r[3].strip().upper()))
    c['years'].add(int(r[4]))
    if r[8].strip():
        c['begin'].add(r[8].strip())

by_model = defaultdict(list)
for c in campaigns.values():
    for m in c['models']:
        by_model[m].append(c)

wanted = [c for c in campaigns.values() if len(c['models']) == 1 and c['begin'] and '20150101' <= c['filed'] <= '20241231']
models = {next(iter(c['models'])) for c in wanted}

complaints = defaultdict(dict)
for name in ('COMPLAINTS_RECEIVED_2010-2014', 'COMPLAINTS_RECEIVED_2015-2019', 'COMPLAINTS_RECEIVED_2020-2024'):
    for r in rows(name):
        if len(r) < 17 or not r[5].isdigit() or r[5] == '9999' or len(r[16]) != 8:
            continue
        m = (r[3].strip().upper(), r[4].strip().upper())
        if m not in models:
            continue
        item = complaints[m].setdefault(r[1], {'id': r[1], 'year': int(r[5]), 'received': r[16], 'parts': []})
        part = top(r[11])
        if part and part not in item['parts']:
            item['parts'].append(part)

cases, seen, skipped = [], set(), defaultdict(int)
for c in sorted(wanted, key=lambda c: (c['filed'], c['id'])):
    m = next(iter(c['models']))
    first = min(c['years'])
    if (m, c['part']) in seen:
        skipped['same part, later recall'] += 1
        continue
    pool = [x for x in complaints[m].values() if minus_two_years(c['filed']) <= x['received'] < c['filed'] and x['year'] >= first - 5]
    same = [x for x in pool if c['part'] in x['parts']]
    if not any(x['year'] < first for x in pool):
        skipped['no older cars'] += 1
        continue
    if len(same) < 10 or len(pool) - len(same) < 15:
        skipped['too few complaints'] += 1
        continue
    seen.add((m, c['part']))
    cases.append({
        'recall': c['id'], 'model': ' '.join(m), 'part': c['part'], 'first': first, 'filed': iso(c['filed']),
        'complaints': [{**x, 'received': iso(x['received'])} for x in pool],
        'changes': [{'id': o['id'], 'part': o['part'], 'first': min(o['years']), 'filed': iso(o['filed'])} for o in by_model[m] if o['begin']],
        'recalled': [{'part': o['part'], 'filed': iso(o['filed'])} for o in by_model[m]],
    })
Path(out).write_text(json.dumps(cases))
print(f'{len(cases)} cases from {len(wanted)} single-model recalls. Left out: {dict(skipped)}')
