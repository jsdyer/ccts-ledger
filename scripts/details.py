"""Reduce CCTS workbooks to counts. Complaint references never leave the collector."""
from collections import Counter, defaultdict
from datetime import date, datetime
import gzip
from io import BytesIO
from itertools import product
import json
from statistics import median
from urllib.request import Request, urlopen

from attribution import credited

ISSUES = 'Complaint|Service Provider|Line of Business|Primary Category|Secondary Category|Issue|Issue (Rolled-Up)|Complaint From|City/Area|Province|Scope'
OPS = 'Complaint|Service Provider|Level|Status|Date Accepted|Date Concluded'


def read(url):
    with urlopen(Request(url, headers={'User-Agent': 'CoolCode annual report reader'}), timeout=120) as response:
        return response.read()


def rows(content, year, kind):
    import openpyxl
    book = openpyxl.load_workbook(BytesIO(content), read_only=True, data_only=True)
    try:
        records = book.worksheets[1].iter_rows(values_only=True)
        head = [next(records) for _ in range(11)]
        header = list(head[-1])
        if kind == 'operational' and header[3] == 'Closed':
            header[3] = 'Status'
        expected = ISSUES if kind == 'issues' else OPS
        if f'{year-1}-{year}' not in str(head[6][0]) or header != expected.split('|'):
            raise ValueError(f'Check {year} {kind} workbook period and columns')
        for row in records:
            if any(row):
                if row[0] is None:
                    raise ValueError('Missing complaint reference')
                yield row
    finally:
        book.close()


def clean(value, fallback='Unspecified'):
    return ' '.join(str(value or '').split()) or fallback


def issue_groups(records):
    names = [{'': 0} for _ in range(3)]
    topics = {}
    ids, counts = defaultdict(set), defaultdict(Counter)
    for ref, provider, service, category, _, _, issue, _, _, province, scope in records:
        if scope not in ('In-mandate', 'Out-of-mandate'):
            raise ValueError('Unexpected CCTS scope')
        values = [clean(provider, 'Provider not listed'), clean(province), clean(service)]
        choices = [(0, d.setdefault(v, len(d))) for d, v in zip(names, values)]
        topic = topics.setdefault((clean(category), clean(issue)), len(topics))
        for dims in product(*choices):
            key = ':'.join([scope, *map(str, dims)])
            ids[key].add(ref)
            counts[key][topic] += 1
    for scope in ('In-mandate','Out-of-mandate'):
        if not counts.get(scope+':0:0:0'):
            raise ValueError('Missing issue records')
    return {'dimensions': [list(d) for d in names], 'topics': list(topics),
            'groups': {k: [len(ids[k]), dict(v)] for k,v in counts.items()}}


def operations(records, year):
    groups = defaultdict(lambda: (Counter(), Counter(), []))
    for _, provider, stage, status, start, end in records:
        for key in ('', clean(provider, 'Provider not listed')):
            statuses, stages, days = groups[key]
            statuses[clean(status)] += 1
            stages[clean(stage)] += 1
            if isinstance(start, datetime) and isinstance(end, datetime):
                a, b = start.date(), end.date()
                if a <= b and date(year-1,8,1) <= b <= date(year,7,31):
                    days.append((b-a).days)
    if not groups[''][2]:
        raise ValueError('No usable operational dates')
    result = {}
    for key, (statuses, stages, days) in groups.items():
        days.sort()
        n = len(days)
        result[key] = {'statuses': statuses, 'stages': stages, 'sample': n,
                       'median': median(days) if n >= 5 else None,
                       'p90': days[(9*n-1)//10] if n >= 5 else None}
    return result


def summary(edition, download=read):
    year, sources = edition['year'], edition['workbooks']
    table = issue_groups(rows(download(sources['issues']), year, 'issues'))
    table['operations'] = operations(rows(download(sources['operational']), year, 'operational'), year)
    table.update(year=year, sources=sources)
    return gzip.compress(json.dumps(credited(table), separators=(',', ':')).encode(), mtime=0)
