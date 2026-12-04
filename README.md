# CCTS Ledger

[Open CCTS Ledger](https://coolcode.ca/ccts-ledger/)

[Contains information licensed by CCTS under its data license.](https://www.ccts-cprst.ca/report/annual-report-2024-2025/#:~:text=CCTS%20Data%20Licence)

<!-- coolcode:guide -->
Try wireless complaints in British Columbia. Pick TELUS and see which issues account for a larger share than across all providers. Then check how long complaints took to conclude nationwide or compare leading providers across years. For selected providers, follow the link to one related network in ISP Report Card. Its measurements cover a separate period.
<!-- /coolcode:guide -->

[Try the BC wireless example](https://coolcode.ca/ccts-ledger/?iy=2025&ip=TELUS+Communications+Inc.&place=British+Columbia&line=Wireless#issues). The monthly collector groups each issues workbook by scope, provider, province and service, counting distinct complaint references again for each combination. Never sum these overlapping reference counts. Shares use all matching issue rows across categories. The benchmark includes the selected provider. Workbook names follow each annual edition.

The separate operations panel counts rows by status and stage for a provider nationwide. Timing uses calendar dates for rows concluded between August 1 and July 31 with both dates readable and acceptance on or before conclusion. Samples of at least five show the median and nearest-rank 90th percentile. The build expands each compressed, credited summary to JSON. No individual references are published.

The leading-provider comparison uses the first ten provider entries in each CCTS annual report’s leading-provider HTML table for 2022–23, 2023–24 and 2024–25. It presents the numeric observations with original report links. Select a provider, then switch between accepted count, concluded count, share, escalation rate and resolution rate. Choose a name in the annual chart to see its history. The selected measure appears first in the summary. Both percentage charts use a fixed 0–100% scale. Each year links to the original provider table. The provider stays selected across years, even when it falls outside the comparison. “Link to this provider, year and measure” shares just those public choices. For example, [compare Bell’s accepted complaints](https://coolcode.ca/ccts-ledger/?year=2025&provider=Bell&metric=accepted#comparison). The history treats Videotron and Vidéotron as two spellings of the same brand. Annual chart labels and CSV files retain the published spelling. Rogers and Shaw were separate earlier. A parent-company merger does not justify silently summing brands or transferring their histories.

Resolution rate uses concluded complaints as its denominator. A complaint may be accepted in one year and concluded in the following year. The published share of complaints uses all accepted complaints. A subscriber-normalized rate would require provider-level customer counts for matching brands, services and time periods. The annual comparison does not calculate that rate.

Use the two official .xlsx download links to get the selected year’s workbooks directly from CCTS. Choose one file locally. Workbook parsing runs in a worker on your device. Issue files count issue rows and distinct complaint IDs for your choice of provider, province, city or area, and service. Rows with a complaint ID and a blank provider count under “Provider not listed”. For example, the 2023–24 issues workbook has 49,001 issue rows for 21,133 distinct complaint IDs, including 258 rows without a provider name. Choosing a province narrows the locality picker. Operational files aggregate their recorded statuses, including rows accepted before the report period. IDs in different workbooks cannot be joined. Each new upload replaces the previous workbook. A reset clears local rows. The repository carries no CCTS workbook or complaint-level records. CCTS provides the workbook terms on its Licence and Notes sheet.

[Annual and mid-year report directory](https://www.ccts-cprst.ca/codes-stats-and-reports/ccts-reports/annual-and-mid-year-reports/). The monthly import checks for new completed annual editions, validates the report layout and stores factual comparisons. Install lxml and openpyxl and run `python scripts/refresh.py` to refresh the public table.

The saved [comparison data](web/data/index.json) includes the CCTS statement and licence URL. Each leading-provider CSV row keeps the original six fields followed by the report dates, provider table URL, attribution and licence URL. Keep the credit with any permitted reuse and consult the licence under Open Data. The monthly import preserves these fields through `scripts/attribution.py`.

## Development

Run `node --test tests/*.test.mjs`, `python -m unittest discover -s tests` and `python scripts/build.py`. Submit reviewed data and code together. Every Pages deployment runs its desktop and mobile browser checks first.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
