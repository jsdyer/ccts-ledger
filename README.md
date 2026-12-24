# CCTS Ledger

[Open CCTS Ledger](https://coolcode.ca/ccts-ledger/)

[Contains information licensed by CCTS under its data license.](https://www.ccts-cprst.ca/report/annual-report-2024-2025/#:~:text=CCTS%20Data%20Licence)

<!-- coolcode:guide -->
In 2024–25 CCTS recorded 1,179 wireless issues about monthly price increases and 574 for TV. Switch to Share of issues to see why TV comes out ahead. About 9 in 100 TV issues concerned a price increase, compared with 5 in 100 wireless issues. Choose a service to see the corresponding workbook category, or try a missing refund in your province. One complaint can raise several issues. For a closer look, compare TELUS and Rogers/Shaw internet termination fees in British Columbia or open the Public Mobile report to see how CCTS could conclude more complaints than it accepted that year. International compares national trends with Australia and the US.
<!-- /coolcode:guide -->

## Which bill drew more pushback?

[Compare monthly price increases](https://coolcode.ca/ccts-ledger/?iy=2025&bill=price&basis=share#bills). The opening chart compares wireless, internet and TV across all providers. Change the billing issue, report year or location, then toggle between counts and shares. Select a linked service to find the highlighted row in the full list of billing issues. The explorer will use all providers and the CCTS in-mandate scope. The year and location work both ways. Provider, service, scope and category filters in the detailed explorer affect only its own results. International and the annual leading-provider table keep their own controls.

In the [2024–25 CCTS issues workbook](https://www.ccts-cprst.ca/wp-content/uploads/2025/12/Detailed-Analysis-of-Leading-Complaint-Issues-2024-2025.xlsx), use the second sheet and filter Scope to In-mandate. For each Line of Business, divide the number of rows for Primary Category “Billing” and Issue (Rolled-Up) “Regular price increase of monthly price plans” by **all** in-mandate rows for that service. Apply the same Province filter to both counts. Nationally, this gives 1,179 / 22,020 for Wireless (5.35%), 886 / 11,883 for Internet (7.46%) and 574 / 6,092 for TV (9.42%). These are issues raised. They do not measure confirmed mistakes, numbers of customers or the likelihood of a complaint.

Bars start at zero and end at the largest displayed value. The text compares unrounded shares. A whole-number illustration per 100 appears when the leaders differ and rounding preserves the distinction. Where a service has no issue rows the chart and CSV leave its measures unavailable. Zero means that the service has some issues but none matching the selected topic. “Cancellation billing” includes deactivation charges and bills after cancellation as a single published label. Equipment rental and equipment charges stay separate.

Use **Check the numbers** to find the exact workbook label, source file and credited CSV. The chart link carries just the report end year, public topic, scale and any location. Changing the comparison reads the same local summaries as the detailed results. To add another issue, extend `bills` in `web/bills-model.mjs` with a stable key, a short label, the exact rolled-up Billing issue and a phrase for the per-100 example. Check all editions in the original workbooks and add a test. A missing label remains unavailable until reviewed. The monthly refresh and publication steps below are unchanged.

## Explore complaints by provider

[Try the BC wireless example](https://coolcode.ca/ccts-ledger/?iy=2025&ip=TELUS+Communications+Inc.&place=British+Columbia&line=Wireless#issues). The monthly collector groups each issues workbook by scope, provider, province and service, counting distinct complaint references again for each combination. Never sum these overlapping reference counts. Shares use all matching issue rows across categories. The benchmark includes the selected provider. Workbook names follow each annual edition.

[Open the two-provider example](https://coolcode.ca/ccts-ledger/?iy=2025&ip=TELUS+Communications+Inc.&with=Rogers%2FShaw&place=British+Columbia&line=Internet#issues). Use Compare with to see each provider and the all-provider benchmark for the same scope. In the second sheet of the issues workbook, select Province, Line of Business and Scope, then count rows by Service Provider, Primary Category and Issue (Rolled-Up). Divide by all matching issue rows per column. The largest absolute difference in shares is 100 × (74/708 − 74/1684) = 6.06 percentage points. The comparison CSV includes all topics and unrounded values. The separate category filter below works only on the first provider. A missing group has no share. The link to ISP Report Card carries two public network identifiers and the shared filters where both brands have distinct mappings. A single known network links independently. Maintain exact names in web/details.mjs alongside the mappings in ISP Report Card.

The separate operations panel counts rows by status and stage for a provider nationwide. Timing uses calendar dates for rows concluded between August 1 and July 31 with both dates readable and acceptance on or before conclusion. Samples of at least five show the median and nearest-rank 90th percentile. The build expands each compressed, credited summary to JSON. No individual references are published.

The leading-provider comparison uses the first ten provider entries in each CCTS annual report’s leading-provider HTML table for 2022–23, 2023–24 and 2024–25. It presents the numeric observations with original report links. Select a provider, then switch between accepted count, concluded count, share, escalation rate and resolution rate. Choose a name in the annual chart to see its history. The selected measure appears first in the summary. Both percentage charts use a fixed 0–100% scale. Each year links to the original provider table. The provider stays selected across years, even when it falls outside the comparison. “Link to this provider, year and measure” shares just those public choices. For example, [compare Bell’s accepted complaints](https://coolcode.ca/ccts-ledger/?year=2025&provider=Bell&metric=accepted#comparison). The history treats Videotron and Vidéotron as two spellings of the same brand. Annual chart labels and CSV files retain the published spelling. Rogers and Shaw were separate earlier. A parent-company merger does not justify silently summing brands or transferring their histories.

Resolution rate uses concluded complaints as its denominator. A complaint may be accepted in one year and concluded in the following year. The published share of complaints uses all accepted complaints. A subscriber-normalized rate would require provider-level customer counts for matching brands, services and time periods. The annual comparison does not calculate that rate.

Use the two official .xlsx download links to get the selected year’s workbooks directly from CCTS. Choose one file locally. Workbook parsing runs in a worker on your device. Issue files count issue rows and distinct complaint IDs for your choice of provider, province, city or area, and service. Rows with a complaint ID and a blank provider count under “Provider not listed”. For example, the 2023–24 issues workbook has 49,001 issue rows for 21,133 distinct complaint IDs, including 258 rows without a provider name. Choosing a province narrows the locality picker. Operational files aggregate their recorded statuses, including rows accepted before the report period. IDs in different workbooks cannot be joined. Each new upload replaces the previous workbook. A reset clears local rows. The repository carries no CCTS workbook or complaint-level records. CCTS provides the workbook terms on its Licence and Notes sheet.

[Annual and mid-year report directory](https://www.ccts-cprst.ca/codes-stats-and-reports/ccts-reports/annual-and-mid-year-reports/). The monthly import checks for new completed annual editions, validates the report layout and stores factual comparisons. Install lxml and openpyxl and run `python scripts/refresh.py` to refresh the public table.

The saved [comparison data](web/data/index.json) includes the CCTS statement and licence URL. Each leading-provider CSV row keeps the original six fields followed by the report dates, provider table URL, attribution and licence URL. Keep the credit with any permitted reuse and consult the licence under Open Data. The monthly import preserves these fields through `scripts/attribution.py`.

## 2024–25 provider reports

Four permanent pages answer different questions for a single Canadian report period.

- [Public Mobile](https://coolcode.ca/ccts-ledger/providers/public-mobile/) shows why 558 concluded and 312 accepted imply at least 246 cases accepted earlier. Contract changes and missing credits can appear in the same complaint.
- [Rogers/Shaw](https://coolcode.ca/ccts-ledger/providers/rogers-shaw/) compares internet and wireless termination-fee shares and keeps earlier annual brand rows separate.
- [TELUS](https://coolcode.ca/ccts-ledger/providers/telus/) distinguishes the change in accepted volume from the change in its share of all accepted complaints.
- [Bell Canada](https://coolcode.ca/ccts-ledger/providers/bell/) compares median and 90th percentile completion times. Its internet billing issues have no linked complaint outcomes.

The static build reads the 2023–25 annual tables and 2025 workbook summary in `web/data/`. A later report can appear in the explorer without silently changing these dated analyses. Run the existing monthly refresh or `python3 scripts/refresh.py` with the dependencies above, review any changes to source counts, run the checks below, then push to main. Check the four direct links after Pages publishes and confirm each link back to the explorer preselects the matching provider and service. The catalogue in jsdyer.github.io mirrors the `use_cases` entries for the central sitemap and directory.

To add a report, register the exact brand, workbook provider, service and a topic among its five most frequent in-mandate issues in `scripts/profiles.py`, write a specific interpretation in `story`, and add the same path in `tool.json` and the catalogue. Check the new result against the two workbooks, add coverage in `tests/test_build.py` and `tests/browser_smoke.py`, and preserve the credit. Report pages need no uploads. The official form and source links open the publisher’s site.

## Development

Run `node --test tests/*.test.mjs`, `python -m unittest discover -s tests` and `python scripts/build.py`. Submit reviewed data and code together. Every Pages deployment runs its desktop and mobile browser checks first.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/ccts-ledger/actions) with the [published freshness data](https://coolcode.ca/ccts-ledger/data/index.json).
<!-- /schedule-reliability -->

## International comparisons

[Explore national comparisons](https://coolcode.ca/ccts-ledger/?view=international). Canadian figures are national totals from each CCTS annual report’s Year at a glance section. These count accepted complaints (2023–25) or concluded complaints (2020–25). Each selection is independent of the local workbook, provider and issue filters. Closures can include older cases and closure without resolution.

- [CCTS annual reports](https://www.ccts-cprst.ca/codes-stats-and-reports/ccts-reports/annual-and-mid-year-reports/) cover August through July. Keep the data credit on this page and in `web/comparison.json`.
- Australia’s Telecommunications Industry Ombudsman covers July through June. We use two three-year comparisons from [2021–22 p. 70](https://assets.tio.com.au/files/2423929e78a565eaf4fc602f2172a28754be4ea0.pdf#page=70) and [2024–25 p. 83](https://assets.tio.com.au/files/ae62b34ef9cf2bdeadaeb830150148e8082b38f1.pdf#page=83). The second report gives 56,710 complaints for 2023–24. The [original release](https://www.tio.com.au/news/annual-complaints-data-reveals-telco-consumers-remain-frustrated-stubborn-challenges) gave 56,718. We use the later table consistently.
- [US FCC Consumer Help Center](https://opendata.fcc.gov/Consumer/CGB-Consumer-Complaints-Data/3xyp-aqkj) submissions use creation year, including informal complaints and other records. Phone, Internet and TV are reporter-selected categories. Other categories contribute to the all-submissions total. The annual comparison is a reviewed edition separate from the monthly Canadian workbook checks.

The years label report ends. These are separate systems with different stages, service coverage, windows and customer bases. For each series, change is 100 × (last − first) / first. Index bars show 100 × count / first. A zero base disables indexing. Count bars share one zero-based scale. Missing periods remain blank. Neither chart measures customer risk or service quality. The public link contains just the two series, years and scale. Opening this view reads local static files. Source links take visitors to the named publisher.

## Expand or customize

Edit `web/comparison.json` to add a series, its reporting end month, definitions and presets. A point contains a whole count and its source URL. Add checked report years while preserving historical entries. In a reviewed [Data Drawer checkout](https://github.com/jsdyer/datadrawer), verify complete years, reuse terms and the latest archive revisions for the fcc collection. Run `python3 scripts/import_context.py ../datadrawer/web/data` to regenerate `web/benchmarks.json` for matching Canadian years. The third value in each imported row records the Data Drawer capture date. Check the resulting diff and report links before publishing. No visitor requests to external APIs or new credentials are needed. Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py`. Push the reviewed change to main for the Pages workflow and check both tabs at the published link.
