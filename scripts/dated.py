"""Cases for scripts/links.js where each car is dated by the day its first owner bought it. Rules: docs/link-test-dated.md
Usage: python3 scripts/dated.py <folder with the NHTSA zip files> <output.json>"""
import datetime as dt
import io
import json
import sys
import zipfile
from collections import defaultdict
from multiprocessing import Pool
from pathlib import Path

folder, out = Path(sys.argv[1]), sys.argv[2]
LOT_DAYS = 60  # rough time between leaving the factory and being sold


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


def day(s):
    try:
        return dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))
    except ValueError:
        return None


def recalls():
    found = {}
    for name in ('FLAT_RCL_PRE_2010', 'FLAT_RCL_POST_2010'):
        for r in rows(name):
            if len(r) < 16 or r[10] != 'V' or not r[4].isdigit() or r[4] == '9999' or not day(r[15]):
                continue
            c = found.setdefault(r[1], {'id': r[1], 'models': defaultdict(lambda: {'years': set(), 'begin': set()}), 'part': top(r[6]), 'filed': day(r[15])})
            m = c['models'][(r[2].strip().upper(), r[3].strip().upper())]
            m['years'].add(int(r[4]))
            if day(r[8].strip()):
                m['begin'].add(day(r[8].strip()))
    return found


def read(args):
    name, models = args
    kept = []
    for r in rows(name):
        if len(r) < 46 or r[45].strip() != 'V' or r[23] != 'Y' or not r[5].isdigit():
            continue
        m = (r[3].strip().upper(), r[4].strip().upper())
        bought, received = day(r[22].strip()), day(r[16])
        if m not in models or not bought or not received or bought > received or not int(r[5]) - 1 <= bought.year <= int(r[5]) + 1:
            continue
        kept.append((m, r[1], int(r[5]), received, bought - dt.timedelta(days=LOT_DAYS), top(r[11])))
    return kept


if __name__ == '__main__':
    campaigns = recalls()
    by_model = defaultdict(list)
    wanted = []
    for c in campaigns.values():
        for m, v in c['models'].items():
            item = {'id': c['id'], 'part': c['part'], 'filed': c['filed'], 'begin': min(v['begin']) if v['begin'] else None, 'model': m, 'first': min(v['years'])}
            by_model[m].append(item)
            if item['begin'] and dt.date(2001, 1, 1) <= c['filed'] <= dt.date(2012, 12, 31) and item['begin'] < c['filed']:
                wanted.append(item)
    models = {c['model'] for c in wanted}
    complaints = defaultdict(dict)
    with Pool(3) as pool:
        for part in pool.map(read, [(f'COMPLAINTS_RECEIVED_{y}', models) for y in ('2000-2004', '2005-2009', '2010-2014')]):
            for m, odi, year, received, built, component in part:
                x = complaints[m].setdefault(odi, {'id': odi, 'year': year, 'received': received, 'built': built, 'parts': []})
                if component and component not in x['parts']:
                    x['parts'].append(component)
    cases, seen, skipped = [], set(), defaultdict(int)
    for c in sorted(wanted, key=lambda c: (c['filed'], c['id'], c['model'])):
        if (c['model'], c['part']) in seen or (c['id'], 'any model') in seen:
            skipped['same part or same recall already in'] += 1
            continue
        pool = [x for x in complaints[c['model']].values() if c['filed'] - dt.timedelta(days=730) <= x['received'] < c['filed'] and abs(x['built'].year - c['begin'].year) <= 2]
        same = [x for x in pool if c['part'] in x['parts']]
        before = sum(x['built'] < c['begin'] for x in pool)
        if len(same) < 10 or len(pool) - len(same) < 15:
            skipped['too few complaints'] += 1
            continue
        if before < 10 or len(pool) - before < 10:
            skipped['fewer than 10 cars before or after the change'] += 1
            continue
        seen.update({(c['model'], c['part']), (c['id'], 'any model')})
        cases.append({'recall': c['id'], 'model': ' '.join(c['model']), 'part': c['part'], 'first': c['first'], 'begin': str(c['begin']), 'filed': str(c['filed']),
            'complaints': [{**x, 'received': str(x['received']), 'built': str(x['built'])} for x in pool],
            'changes': [{'id': o['id'], 'part': o['part'], 'first': o['first'], 'begin': str(o['begin']), 'filed': str(o['filed'])} for o in by_model[c['model']] if o['begin']],
            'recalled': [{'part': o['part'], 'filed': str(o['filed'])} for o in by_model[c['model']]]})
    Path(out).write_text(json.dumps(cases))
    print(f'{len(cases)} cases from {len(wanted)} recall and model pairs. Left out: {dict(skipped)}')
