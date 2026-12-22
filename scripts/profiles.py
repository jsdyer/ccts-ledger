"""Render four fixed-edition analyses from the CCTS provider table and workbook summaries."""
from dataclasses import dataclass
from html import escape as esc
from urllib.parse import urlencode

from attribution import LICENCE, NOTICE


@dataclass(frozen=True)
class Profile:
    brand: str
    workbook: str
    service: str
    angle: str
    question: str
    focus: str
    documents: str

    @property
    def name(self):
        return self.workbook if self.brand == 'Bell' else self.brand


REPORTS = {
    'providers/public-mobile/': Profile(
        'Public Mobile', 'Public Mobile', 'Wireless', 'Contract changes',
        'Why were there more conclusions than new complaints?', 'Changes to the contract',
        'For a change to a plan, line up the terms you joined under, the change notice and the first bill or renewal after it. '
        'If a credit is missing, note the promised amount and when you expected it.'),
    'providers/rogers-shaw/': Profile(
        'Rogers/Shaw', 'Rogers/Shaw', 'Internet', 'Internet termination fees',
        'How often did internet termination fees come up?', 'Termination fee',
        'Check the minimum term in the original agreement against the cancellation confirmation and the final bill. '
        'Separate the termination fee from charges for equipment or another month of service.'),
    'providers/telus/': Profile(
        'TELUS', 'TELUS Communications Inc.', 'Wireless', 'Wireless billing',
        'How much did the TELUS share of complaints change?', 'Incorrect Charge',
        'To track a disputed charge, compare the first affected wireless bill with the last bill you accepted. '
        'Mark the plan price, one-time fees and the expiry dates of any discounts separately.'),
    'providers/bell/': Profile(
        'Bell', 'Bell Canada', 'Internet', 'Timelines and refunds',
        'How long did Bell Canada complaints take to conclude?', 'Credit/refund not received',
        'If you were offered a refund, keep the confirmation and the first statement after the promised date. '
        'Distinguish a credit to your Bell account from a refund to your payment card.'),
}


def validate_cases(cases):
    if (not isinstance(cases, list) or len(cases) != len(REPORTS)
            or not all(isinstance(c, dict) and set(c) == {'title', 'path'}
                       and isinstance(c['title'], str) and c['title'].strip()
                       and isinstance(c['path'], str) for c in cases)
            or {c['path'] for c in cases} != set(REPORTS)):
        raise ValueError('Check CCTS provider report links')


def issue_rows(table, name, service):
    """All locations, one exact service, all in-mandate categories."""
    providers, places, services = table['dimensions']
    key = f"In-mandate:{providers.index(name)}:{places.index('')}:{services.index(service)}"
    refs, counts = table['groups'][key]
    rows = {tuple(table['topics'][int(k)]): v for k, v in counts.items()}
    if len(rows) != len(counts) or not refs or not sum(rows.values()):
        raise ValueError('Review CCTS issue labels or counts')
    return refs, rows


def provider(edition, name):
    return next(r for r in edition['brands'] if r['brand'] == name)


def issue_section(p, table):
    refs, rows = issue_rows(table, p.workbook, p.service)
    _, market = issue_rows(table, '', p.service)
    total, benchmark = sum(rows.values()), sum(market.values())
    top = sorted(rows, key=lambda k: (-rows[k], k))[:5]
    if p.focus not in [k[1] for k in top]:
        raise ValueError('Review CCTS focus topic')
    output = []
    for cat, topic in top:
        n, other = rows[cat, topic], market[cat, topic]
        a, b = n / total, other / benchmark
        attr = ' class="focus"' if topic == p.focus else ''
        output.append(f"""<li{attr}><h3>{esc(topic)}</h3>
          <span class="category">{esc(cat)}</span>
          <div class="bar" aria-hidden="true"><i style="width:{a:.5%}"></i><b style="left:{b:.5%}"></b></div>
          <div class="shares"><span><strong>{a:.1%}</strong> · {n:,} of {total:,}</span>
          <span>All <strong>{b:.1%}</strong> · {other:,} of {benchmark:,}</span></div></li>""")
    return refs, total, ''.join(output), {k[1]: rows[k] for k in top}


def story(p, editions, current, timing, counts, total, table):
    n = counts[p.focus]
    if p.brand == 'Public Mobile':
        credit = counts['Credit/refund not received']
        return (f"CCTS accepted {current['accepted']:,} Public Mobile complaints and concluded {current['closed']:,}. "
                f"Contract changes and missing credits or refunds accounted for {(n+credit)/total:.1%} of wireless issues.",
                f"Some complaints carry over. Even if every new complaint closed in the same year, at least "
                f"{current['closed']-current['accepted']:,} conclusions would have to come from earlier acceptances. "
                "These totals cannot tell us which individual complaints carried over.",
                f"Contract changes appeared {n:,} times and missing credits or refunds {credit:,} times. "
                f"Together they account for {n+credit:,} of {total:,} issues. A single complaint could raise both.")
    if p.brand == 'Rogers/Shaw':
        _, wireless = issue_rows(table, p.workbook, 'Wireless')
        w = wireless['Contract Dispute', p.focus]
        return (f"Termination fees accounted for {n:,} of {total:,} Rogers/Shaw internet issues ({n/total:.1%}) "
                f"within the CCTS mandate, compared with {w/sum(wireless.values()):.1%} of wireless issues.",
                f"The same label appeared {w:,} times in {sum(wireless.values()):,} wireless issues. "
                f"The internet share was {100*(n/total-w/sum(wireless.values())):.1f} percentage points higher, calculated before rounding. "
                "The workbook gives no dollar amounts or count of customers who paid a fee.",
                "CCTS combined Rogers and Shaw for this report. Comparing it with Rogers alone in the previous year "
                "would change the population. The annual figures below keep the original labels. Shaw Direct is separate.")
    if p.brand == 'TELUS':
        last = provider(editions[2024], p.brand)
        return (f"CCTS accepted {current['accepted']:,} complaints about TELUS, "
                f"up {current['accepted']/last['accepted']-1:.1%} from {last['accepted']:,}. "
                f"Incorrect charges made up {n/total:.1%} of in-mandate wireless issues.",
                f"TELUS accounted for {current['share']:.1f}% of all accepted complaints, up from {last['share']:.1f}%. "
                f"That is a rise of {current['share']-last['share']:.1f} percentage points. "
                "The brand total excludes separately listed providers such as Koodo and Public Mobile.",
                f"The increase of {current['accepted']-last['accepted']:,} complaints covers all services. "
                f"The {n:,} wireless incorrect-charge entries below are issues from one year, "
                "so they cannot tell us how much of the increase came from billing.")
    if p.brand == 'Bell':
        return (f"Bell Canada complaints took a median of {timing['median']:g} days from CCTS acceptance to conclusion. "
                f"The 90th percentile was {timing['p90']} days across {timing['sample']:,} dated records.",
                f"At least half had concluded by day {timing['median']:g}. It took another "
                f"{timing['p90']-timing['median']:g} days to reach 90%. The clock starts at CCTS acceptance, "
                "so time spent trying to resolve a problem directly with Bell comes before this measure.",
                f"Missing credits and refunds account for {n:,} of {total:,} Bell Canada internet issues. "
                "There is no separate clock for refunds in these data. Bell Aliant and Bell MTS are separate from this series.")
    raise ValueError('Unreviewed brand')


def annual_rows(p, editions):
    out = []
    for year in (2023, 2024, 2025):
        edition = editions[year]
        brands = ['Rogers', 'Shaw'] if p.brand == 'Rogers/Shaw' and year < 2025 else [p.brand]
        for brand in brands:
            if not any(r['brand'] == brand for r in edition['brands']):
                continue
            r = provider(edition, brand)
            label = f'{year-1}–{year%100:02} · {esc(brand)}'
            out.append(f"""<li><a href="{esc(edition['url'])}">{label}</a>
                <dl><div><dt>Accepted</dt><dd>{r['accepted']:,}</dd></div>
                <div><dt>Share</dt><dd>{r['share']:.1f}%</dd></div>
                <div><dt>Concluded</dt><dd>{r['closed']:,}</dd></div>
                <div><dt>Resolved</dt><dd>{r['resolution']:.1f}%</dd></div>
                <div><dt>Escalated</dt><dd>{r['escalation']:.1f}%</dd></div></dl></li>""")
    return ''.join(out)


def profile_links(cases, current=None):
    prefix = '../../' if current else './'
    return ' '.join(f'<a href="{prefix}{case["path"]}">{esc(REPORTS[case["path"]].name)}</a>'
                    for case in cases if case['path'] != current)


def render_page(path, tool, snapshot, table):
    p = REPORTS[path]
    editions = {e['year']: e for e in snapshot['editions']}
    latest = editions[2025]
    current = provider(latest, p.brand)
    timing = table['operations'][p.workbook]
    national = table['operations']['']
    refs, total, bars, counts = issue_section(p, table)
    lead, answer, detail = story(p, editions, current, timing, counts, total, table)
    name = p.name
    title = f'{name} CCTS complaints, 2024–25 · {p.angle}'
    url = 'https://coolcode.ca' + tool['url'] + path

    def link(anchor, service=p.service):
        query = urlencode(dict(iy=2025, ip=p.workbook, line=service, scope='In-mandate',
                               year=2025, provider=p.brand, metric='accepted'))
        return '../../?' + esc(query) + '#' + anchor

    extra = ''
    if p.brand == 'Rogers/Shaw':
        extra = f' · <a href="{link("issues","Wireless")}">Check wireless instead</a>'
    if p.brand == 'Public Mobile':
        extra_year = f'<p>Public Mobile did not appear in the <a href="{esc(editions[2023]["url"])}">2022–23 top ten</a>. That leaves its value unknown in this comparison.</p>'
    else:
        extra_year = ''

    return f"""<!doctype html>
<html lang="en-CA"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(lead)}">
<link rel="canonical" href="{esc(url)}"><link rel="icon" href="../../complaints.svg" type="image/svg+xml">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(lead)}">
<meta property="og:url" content="{esc(url)}"><meta property="og:type" content="article">
<link rel="stylesheet" href="../../style.css"><link rel="stylesheet" href="../../providers.css">
<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script>
</head><body data-tool="ccts-ledger"><a class="skip" href="#main">Skip to analysis</a>
<header><nav aria-label="Site"><a href="../../">CCTS Ledger</a><a href="https://coolcode.ca/">CoolCode</a></nav>
<div class="hero"><p class="overline">Canada · August 1, 2024 – July 31, 2025</p>
<h1>{esc(name)} CCTS complaints</h1><p class="dek">{esc(lead)}</p>
<div class="jumps"><a href="#mix">{p.service} issues</a> · <a href="#years">Annual figures</a> ·
<a href="#time">Time to conclusion</a> · <a href="#prepare">Preparing a complaint</a></div></div></header>
<main id="main" data-no-coolcode-discovery>
<section class="finding"><h2>{esc(p.question)}</h2><p>{esc(answer)}</p><p>{esc(detail)}</p></section>
<div class="columns">
<section id="mix" class="paper"><h2>Top five {p.service.lower()} issues</h2>
<p>{esc(p.workbook)} · {total:,} in-mandate issues across {refs:,} distinct complaint references in Canada. A complaint may raise several concerns. Recording an issue does not establish fault.</p>
<p class="key">Each bar shows one topic’s share of all {p.service.lower()} issues for this provider. The gold mark shows the share across all providers, including {esc(name)}. Both use a 0–100% scale.</p>
<ol>{bars}</ol>
<a class="open-issues" href="{link('issues')}">Compare issues by province or provider</a>{extra}</section>
<div><section id="years" class="paper"><h2>Complaints by year</h2>
<p>All services for the {esc(p.brand)} brand. Select a year for the original CCTS table.</p>
<ul>{annual_rows(p, editions)}</ul>{extra_year}
<p>Share uses all complaints accepted across Canada. Resolution and escalation rates each use complaints concluded for that brand. An escalated case can also be resolved.</p>
<p>Cases can cross report years. Without subscriber counts, these figures cannot tell you how likely a customer is to complain.</p>
<a class="open-annual" href="{link('comparison')}">Compare the ten leading entries</a></section>
<section id="time" class="paper"><h2>Time to conclusion</h2>
<p>Across all services, from CCTS acceptance to closure in 2024–25.</p>
<dl class="times"><div><dt>Median</dt><dd>{timing['median']:g} days</dd></div>
<div><dt>90% by</dt><dd>Day {timing['p90']}</dd></div><div><dt>Dated rows</dt><dd>{timing['sample']:,}</dd></div></dl>
<p>For all providers combined, the median was {national['median']:g} days and 90% had concluded by day {national['p90']} ({national['sample']:,} rows).</p>
<p>Closure can include an unresolved case. These historical intervals do not predict a deadline for a new complaint.</p>
<a href="{link('timing')}">See recorded statuses and stages</a></section></div></div>
<section id="prepare" class="paper"><h2>Preparing a complaint about {esc(name)}</h2>
<p>{esc(p.documents)} Keep your correspondence with the provider and write down what would settle the issue.</p>
<a href="https://www.ccts-cprst.ca/for-consumers/telecom-complaints/online-complaint-form/">Go to the official CCTS complaint form</a>
<p>CoolCode is independent and does not collect complaint details.</p></section>
<section class="method"><h2>Sources and calculation</h2>
<p>Commission for Complaints for Telecom-television Services (CCTS) ·
<a href="{esc(latest['url'])}">Provider tables</a> · <a href="{esc(table['sources']['issues'])}">Issue workbook (XLSX)</a> ·
<a href="{esc(table['sources']['operational'])}">Operations workbook (XLSX)</a></p>
<p>These profiles cover the 2024–25 report. Source files checked {esc(snapshot['retrieved'])}.
<a href="../../">Check other editions in CCTS Ledger</a>.</p>
<details><summary>Reproduce the numbers</summary>
<p>In the issue workbook filter to In-mandate, {esc(p.workbook)}, {p.service}, all locations. Count rows by Primary Category and Issue (Rolled-Up), preserving the published labels.
Divide each by all matching issue rows. Repeat without the provider filter for the benchmark.</p>
<p>In the operations workbook select {esc(p.workbook)} and conclusions within the report year. Count calendar days from acceptance, excluding unreadable or reversed dates.
The middle value (or mean of the middle pair) gives the median. Sort times and take rank 0.9 × sample size rounded up for the 90th percentile.
The two workbooks do not link specific issues to outcomes.</p></details>
<p class="credit"><a href="{esc(LICENCE)}">{esc(NOTICE)}</a></p></section>
<div class="providers"><strong>Other provider reports</strong>{profile_links(tool['use_cases'], path)}</div>
</main><footer><p>By Jeffrey Dyer · <a href="../../">CCTS Ledger</a> ·
<a href="https://coolcode.ca/report/?tool=ccts-ledger" referrerpolicy="no-referrer">Report an issue</a></p></footer></body></html>
"""


def publish_profiles(stage, tool, snapshot, summaries):
    cases = tool['use_cases']
    validate_cases(cases)
    for case in cases:
        dest = stage / case['path']
        dest.mkdir(parents=True, exist_ok=True)
        (dest / 'index.html').write_text(render_page(case['path'], tool, snapshot, summaries[2025]), encoding='utf-8')
    return profile_links(cases)
