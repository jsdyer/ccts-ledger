"""Exercise the built CCTS Ledger at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import csv, json, os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_selector("#bars .row")
                snapshot = json.loads((ROOT / "dist/data/index.json").read_text())
                page.wait_for_selector("#detail")
                page.select_option("#iy", "2025")
                page.wait_for_function("document.querySelector('#issueCount').textContent.includes('43,397') && !document.querySelector('#detail').hidden")
                # Switching from counts to shares changes the leading service.
                assert "Wireless had the most" in page.inner_text("#bill-title")
                assert "About 9 in 100" in page.inner_text("#bill-explain")
                assert page.locator(".bill-rule span").first.evaluate("n=>n.style.width") == "100%"
                page.locator('#bill-switch [data-basis="share"]').press("Enter")
                assert page.locator(".bill-rule span").last.evaluate("n=>n.style.width") == "100%"
                assert "9.42% (574 of 6,092)" in page.inner_text("#bill-bars")
                assert page.get_attribute("#bill-link", "href") == "?iy=2025&bill=price&basis=share#bills"
                page.goto(page.locator('#bill-link').evaluate("n=>n.href"))
                page.wait_for_selector('#bills')
                assert page.get_attribute('#bill-switch button:last-child','aria-pressed') == 'true'
                page.locator("#bills").screenshot(path=str(screenshots / 'bill-comparison.png'))
                page.click('.bill-foot summary')
                assert page.get_attribute('#bill-source','href') == page.get_attribute('#rawIssues','href')
                with page.expect_download() as receipt:
                    page.click("#bill-download")
                with receipt.value.path().open(encoding='utf-8',newline='') as stream:
                    saved=list(csv.DictReader(stream))
                assert len(saved)==3 and saved[2]['issueRows']=='574'
                assert saved[2]['attribution']==snapshot['attribution']
                page.click('.bill-foot summary')
                page.locator("#bill-bars a").last.press("Enter")
                page.wait_for_selector(".bill-focus")
                assert '574' in page.inner_text('.bill-focus')
                assert page.input_value('#line')=='TV' and page.input_value('#topic')=='Billing'
                assert page.evaluate('document.activeElement.id')=='billing-rows'
                page.reload()
                page.wait_for_selector(".bill-focus")
                assert '574' in page.inner_text('.bill-focus')
                page.click('#billing-return a')
                page.wait_for_selector('#detail')
                page.set_viewport_size({"width":320,"height":820})
                page.select_option('#bill-topic','credit')
                page.select_option('#bill-place','British Columbia')
                assert page.input_value('#place')=='British Columbia'
                page.select_option('#bill-year','2024')
                page.wait_for_function("document.querySelector('#bill-bars').textContent.includes('398 of 3,624')")
                assert page.input_value('#iy')=='2024' and page.input_value('#bill-topic')=='credit'
                assert page.get_attribute('#bill-switch button:last-child','aria-pressed')=='true'
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.select_option('#bill-place','Nunavut')
                assert 'No issue rows' in page.inner_text('#bill-bars')
                assert page.is_visible('#bill-small')
                assert page.locator('#bill-bars a').count()==1
                page.select_option('#bill-place','')
                page.select_option('#bill-topic','rental')
                page.select_option('#bill-year','2025')
                page.wait_for_selector('#detail')
                page.locator('#bill-bars a').first.click()
                assert page.input_value('#line')=='Wireless'
                assert 'Rental equipment' in page.inner_text('.bill-focus')
                assert page.get_attribute('#moreIssues','aria-expanded')=='true'
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.set_viewport_size({"width":1280,"height":1000})
                page.goto(page.url.split("?")[0]+"?iy=2025&bill=not-a-topic#bills")
                page.wait_for_selector('#bill-alert')
                assert 'unavailable' in page.inner_text('#bill-alert')
                assert page.input_value('#bill-topic')=='price'
                page.click('#resetIssues')
                assert "36 days" in page.inner_text("#elapsed")
                page.click("#example")
                page.select_option("#ip", "TELUS Communications Inc.")
                assert page.get_attribute('#networkLink','href') == 'https://coolcode.ca/ispreportcard/?asn=852#explorer'
                assert page.is_visible('#networkNote')
                assert "1,277 issues across 691" in page.inner_text("#issueCount")
                assert "Incorrect Charge" in page.inner_text("#rank")
                assert page.locator(".benchmark").count() == 6
                page.select_option("#topic", "Billing")
                page.goto(page.locator("#permalink").evaluate("a=>a.href"))
                page.wait_for_selector("#detail")
                assert page.input_value("#topic") == "Billing"
                with page.expect_download() as download:
                    page.click("#exportIssues")
                with download.value.path().open(encoding="utf-8", newline="") as stream:
                    issues = list(csv.DictReader(stream))
                assert all(r["category"] == "Billing" and r["attribution"] == snapshot["attribution"] for r in issues)
                assert issues[0]["rows"] == "229" and issues[0]["allCategoriesTotal"] == "1277"
                page.select_option("#with","Rogers/Shaw")
                assert '4.34 percentage points' in page.inner_text('#pairStatus')
                assert '1,277 issues' in page.inner_text('#pairTotals') and '513 distinct' in page.inner_text('#pairTotals')
                assert "Billing" == page.input_value("#topic")
                page.click("#pairExample")
                page.wait_for_selector('#pairStatus:has-text("6.06 percentage points")')
                assert 'asn=852&peer=812' in page.get_attribute('#networkLink','href')
                assert "4.39%" in page.inner_text('#pairRows') and "10.45%" in page.inner_text('#pairRows')
                page.goto(page.locator("#permalink").evaluate("a=>a.href"))
                page.wait_for_selector('#pair')
                assert page.input_value('#with')=='Rogers/Shaw'
                page.set_viewport_size({'width':320,'height':860})
                page.click("#pairMore")
                # Long slash-separated labels must wrap even with wider fallback fonts.
                font = page.add_style_tag(content='#pairRows .issueLine {font: bold 20px monospace}')
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                font.evaluate('node=>node.remove()')
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                with page.expect_download() as download:
                    page.click("#pairExport")
                with download.value.path().open(encoding="utf-8", newline="") as stream:
                    pairs = list(csv.DictReader(stream))
                assert len(pairs)==page.locator("#pairRows li").count()>5
                assert pairs[0]["issueRowsA"]==pairs[0]["issueRowsB"]=="74"
                assert pairs[0]["attribution"]==snapshot["attribution"]
                page.set_viewport_size({'width':1280,'height':1000})
                page.select_option('#iy','2024')
                page.wait_for_selector('#detail')
                assert page.locator('#pair').is_hidden() and page.input_value('#with')==''
                assert 'unavailable' in page.inner_text('#loadIssues')
                page.select_option('#iy','2025')
                page.wait_for_selector('#detail')
                page.click("#resetIssues")
                assert not page.is_visible('#networkNote')
                page.select_option("#scope", "Out-of-mandate")
                assert "7,925 issues" in page.inner_text("#issueCount")
                page.click("#resetIssues")
                credit = page.locator("#data-credit")
                assert credit.is_visible() and credit.inner_text() == snapshot["attribution"]
                assert credit.get_attribute("href") == snapshot["licenseUrl"]
                for edition in snapshot["editions"]:
                    page.select_option("#period", str(edition["year"]))
                    with page.expect_download() as download:
                        page.click("#export")
                    with download.value.path().open(encoding="utf-8", newline="") as stream:
                        rows = list(csv.DictReader(stream))
                    assert len(rows) == len(edition["brands"])
                    for row, brand in zip(rows, edition["brands"]):
                        assert row["brand"] == brand["brand"] and int(row["accepted"]) == brand["accepted"]
                        assert row["sourceUrl"] == edition["url"]
                        assert (row["reportStart"], row["reportEnd"]) == (edition["start"], edition["end"])
                        assert all(row[k] == snapshot[k] for k in ("attribution", "licenseUrl"))
                page.select_option("#period","2025")
                page.select_option("#brand","Rogers/Shaw")
                assert "6,485" in page.locator("#metrics").inner_text()
                page.select_option("#metric","resolution")
                assert "87.9%" in page.locator("#history").inner_text()
                assert page.locator("#metrics span").first.inner_text() == "Resolution rate"
                assert "metric=resolution" in page.url
                assert page.locator("#bars .fill").first.evaluate("el=>parseFloat(el.style.width)") == float(page.locator("#bars .number").first.inner_text().rstrip("%"))
                assert page.locator("#issuefile").get_attribute("href").endswith(".xlsx")
                page.select_option("#period","2024")
                assert page.input_value("#brand") == "Rogers/Shaw"
                assert page.is_visible("#missing") and not page.inner_text("#metrics")
                page.get_by_role("button",name="Videotron",exact=True).click()
                assert page.input_value("#brand") == "Vidéotron"
                assert "Published as Videotron" in page.inner_text("#history")
                assert page.locator("#history .fill").count() == 3
                assert page.locator("#history a").evaluate_all("(links)=>links.map(a=>a.href)") == [e["url"] for e in snapshot["editions"]]
                page.click("#share")
                page.reload()
                page.wait_for_selector("#history .fill")
                assert page.input_value("#brand") == "Vidéotron"
                assert page.input_value("#period") == "2024"
                assert page.input_value("#metric") == "resolution"
                page.goto(page.url.split("?")[0]+"?year=2001&provider=Unknown")
                page.wait_for_selector("#linkNotice:visible")
                import io, zipfile
                package = io.BytesIO()
                with zipfile.ZipFile(package, "w", zipfile.ZIP_DEFLATED) as archive:
                    rows = [["Complaint","Service Provider","Primary Category","Province","Line of Business"],["a","Provider","Billing","Nova Scotia","Wireless"],["a","Provider","Service","Nova Scotia","Wireless"],["b","","Service","Nova Scotia","Wireless"]]
                    markup = "<worksheet><sheetData>"
                    for i, cells in enumerate(rows, 1):
                        markup += '<row r="%d">' % i
                        for j, value in enumerate(cells):
                            markup += f'<c r="{chr(65+j)}{i}" t="inlineStr"><is><t>{value}</t></is></c>'
                        markup += "</row>"
                    archive.writestr("xl/worksheets/sheet2.xml", markup + "</sheetData></worksheet>")
                page.locator("#file").set_input_files({"name":"test.xlsx","mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":package.getvalue()})
                page.wait_for_selector("#local:visible")
                assert "3 issue rows across 2 distinct complaint" in page.inner_text("#localCount")
                page.select_option("#localBrand","Provider not listed")
                assert "1 issue row" in page.inner_text("#localCount")
                page.select_option("#localBrand","Provider")
                assert "2 issue rows across 1 distinct complaint" in page.locator("#localCount").inner_text()
                page.click("#clear")
                assert page.locator("#local").is_hidden()
                assert page.locator("#localBrand option, #localRows .row").count() == 0
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                for width in [320,1280]:
                    page.set_viewport_size({"width":width,"height":880})
                    page.click('#world-tab')
                    page.wait_for_selector('#world-ready')
                    assert page.locator('#domestic').is_hidden()
                    if width==1280:
                        # Switching tabs preserved the phone comparison from the narrow viewport.
                        assert page.input_value('#world-other')=='phone'
                        assert page.input_value('#world-scale')=='counts'
                        page.locator('#world-examples button').first.click()
                    assert '23,647' in page.inner_text('#world-results')
                    assert '57,592' in page.inner_text('#world-results')
                    page.select_option('#world-other','phone')
                    page.select_option('#world-first','2024')
                    page.select_option('#world-scale','counts')
                    assert 'abroad=phone' in page.url and 'chart=counts' in page.url
                    assert page.locator('.world-year').count()==2
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    before=page.inner_text('#world-chart')
                    page.reload(wait_until='domcontentloaded',timeout=90000)
                    page.wait_for_selector('#world-ready')
                    assert page.inner_text('#world-chart')==before
                    page.click('#canada-tab')
                    assert page.locator('#domestic').is_visible()
                    page.go_back()
                    page.wait_for_selector('#world-ready')
                    assert page.inner_text('#world-chart')==before
                    page.click("#canada-tab")
                # Open static pages through ordinary links, then check the exact workbook selection.
                profiles = {
                    "bell": ("Bell Canada", "Bell", "Internet"),
                    "telus": ("TELUS Communications Inc.", "TELUS", "Wireless"),
                    "rogers-shaw": ("Rogers/Shaw", "Rogers/Shaw", "Internet"),
                    "public-mobile": ("Public Mobile", "Public Mobile", "Wireless")
                }
                for slug, (name, brand, service) in profiles.items():
                    page.click(f'.providers a[href="./providers/{slug}/"]')
                    page.wait_for_selector("#mix")
                    assert page.locator("#mix li").count() == 5
                    assert name.split()[0] in page.inner_text("h1")
                    for width in [320, 390, 960, 1280]:
                        page.set_viewport_size({"width": width, "height": 880})
                        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (slug, width)
                        if slug == "rogers-shaw" and width in (390, 1280):
                            page.screenshot(path=str(screenshots / f"{slug}-{width}.png"), full_page=True)
                    page.click(".open-issues")
                    page.wait_for_selector("#detail")
                    assert page.input_value("#iy") == "2025"
                    assert page.input_value("#ip") == name
                    assert page.input_value("#line") == service
                    assert page.input_value("#brand") == brand
                    assert page.input_value("#period") == "2025"
                assert not errors, errors
                browser.close()
            print("Browser checks passed: published records, interactive filters and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
