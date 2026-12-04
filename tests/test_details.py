from datetime import datetime as DT
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from details import issue_groups, operations


class Summaries(unittest.TestCase):
    def test_scopes_and_overlapping_references(self):
        def row(provider, scope='In-mandate'):
            return ('private-id',provider,'TV','Billing','','','Charge','','private-town','Ontario',scope)
        d = issue_groups([row('A'),row('B'),row(None,'Out-of-mandate')])
        self.assertEqual(d['groups']['In-mandate:0:0:0'], [1,{0:2}])
        self.assertEqual(d['groups']['Out-of-mandate:0:0:0'], [1,{0:1}])
        self.assertIn('Provider not listed', d['dimensions'][0])
        self.assertNotIn('private-',str(d))
        with self.assertRaises(ValueError):
            issue_groups([row('A','Unknown')])

    def test_duration_uses_valid_conclusion_dates_only(self):
        def row(a,b):
            return ('id','A','Review','Closed',a,b)
        records = [row(DT(2024,7,31),DT(2024,8,i)) for i in range(1,6)]
        records.extend([row(None,None),row(DT(2024,8,2),DT(2024,8,1)),
                        row(DT(2025,7,31),DT(2025,8,1))])
        op = operations(records,2025)['']
        self.assertEqual((op['sample'],op['median'],op['p90']), (5,3,5))
        self.assertEqual(op['statuses']['Closed'],8)
        self.assertIsNone(operations(records[:4],2025)['A']['median'])
