import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build, metadata
from attribution import credited


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        shutil.copyfile(ROOT / "tool.json", self.root / "tool.json")
        shutil.copyfile(ROOT / "README.md", self.root / "README.md")

    def edit(self, **changes):
        tool = json.loads((self.root / "tool.json").read_text())
        tool.update(changes)
        (self.root / "tool.json").write_text(json.dumps(tool))

    def test_build_is_scoped_to_web_and_escapes_metadata(self):
        (self.root / "private.txt").write_text("must not publish")
        self.edit(title='<img src=x onerror="bad()">')
        build(self.root)
        page = (self.root / "dist/index.html").read_text()
        self.assertIn('&lt;img', page)
        self.assertNotIn('<img', page)
        self.assertNotIn('{{', page)
        self.assertIn('href="./style.css"', page)
        self.assertFalse((self.root / "dist/private.txt").exists())
        self.assertTrue((self.root / "dist/.nojekyll").exists())

    def test_saved_and_refreshed_data_keep_the_published_credit(self):
        build(self.root)
        path = self.root / "web/data/index.json"
        saved = json.loads(path.read_text())
        notice = "Contains information licensed by CCTS under its data license."
        url = "https://www.ccts-cprst.ca/report/annual-report-2024-2025/#:~:text=CCTS%20Data%20Licence"
        self.assertEqual(credited({}), {"attribution": notice, "licenseUrl": url})
        self.assertEqual(saved, credited(saved))
        page = (self.root / "dist/index.html").read_text()
        self.assertIn(f'href="{url}">{notice}</a>', page)
        self.assertIn(f'[{notice}]({url})', (self.root / "README.md").read_text())
        del saved["attribution"]
        path.write_text(json.dumps(saved))
        with self.assertRaisesRegex(ValueError, "CCTS data credit"):
            build(self.root)

    def test_provider_reports_are_self_contained_and_linked(self):
        build(self.root)
        site = self.root / "dist"
        landing = (site / "index.html").read_text()
        # Independently counted from the 2024–25 CCTS workbooks.
        expected = {
            'public-mobile': ['475 of 915', 'at least 246', 'Day 128', '58.2%'],
            'rogers-shaw': ['409 of 3,826', '75 times in 4,866', 'Day 69', '4,855', '705'],
            'bell': ['287 of 2,234', '44 days', 'Day 103', '3,819'],
            'telus': ['837 of 4,814', '7.0 percentage points', 'Day 61', '4,471'],
        }
        for slug, checks in expected.items():
            path = f'providers/{slug}/'
            self.assertIn(f'href="./{path}"', landing)
            page = (site / path / 'index.html').read_text()
            for value in checks:
                self.assertIn(value, page, slug)
            self.assertEqual(page.count('<h1>'), 1)
            self.assertIn(f'rel="canonical" href="https://coolcode.ca/ccts-ledger/{path}"', page)
            self.assertEqual(page.count('/assets/tool-metrics.js'), 1)
            self.assertIn(credited({})['attribution'], page)
            self.assertNotIn('noindex', page)
            self.assertNotIn('summary-2025.json', page)
            for other in expected.keys() - {slug}:
                self.assertIn(f'href="../../providers/{other}/"', page)

    def test_unreviewed_case_path_cannot_escape_site(self):
        cases = metadata(self.root)['use_cases']
        cases[0]['path'] = '../outside/'
        self.edit(use_cases=cases)
        with self.assertRaisesRegex(ValueError, "provider report links"):
            build(self.root)

    def test_url_matches_tool_id(self):
        self.edit(url="/different/")
        with self.assertRaises(ValueError): metadata(self.root)

    def test_requires_a_source_sentence_and_a_guide_note(self):
        (self.root / "README.md").write_text("# A tool")
        with self.assertRaisesRegex(ValueError, "README note"):
            metadata(self.root)
        self.edit(data_info={"mode": "local", "detail": ""})
        with self.assertRaisesRegex(ValueError, "homepage card"):
            metadata(self.root)

    def test_browser_access_is_explicit(self):
        self.edit(access="install")
        with self.assertRaisesRegex(ValueError, "immediately usable"):
            metadata(self.root)

    def test_failed_build_keeps_existing_output(self):
        build(self.root)
        existing = (self.root / "dist/index.html").read_bytes()
        self.edit(source="javascript:bad()")
        with self.assertRaises(ValueError): build(self.root)
        self.assertEqual((self.root / "dist/index.html").read_bytes(), existing)


if __name__ == "__main__": unittest.main()
