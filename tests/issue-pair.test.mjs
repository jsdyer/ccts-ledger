import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {issuePair,pairCsv} from '../web/issue-pair.mjs';

const d=JSON.parse(gunzipSync(readFileSync(new URL('../web/data/summary-2025.json.gz',import.meta.url))));
const filters={ip:'TELUS Communications Inc.',with:'Rogers/Shaw',place:'British Columbia',line:'Internet',scope:'In-mandate'};

test('equal counts can have the largest gap when issue totals differ',()=>{
 const pair=issuePair(d,filters);
 const [first]=pair.rows;
 assert.deepEqual(first.topic,['Contract Dispute','Termination fee']);
 assert.deepEqual(first.counts,[74,74,150]);
 assert.deepEqual(first.shares.map(v=>v.toFixed(2)),['4.39','10.45','5.83']);
 assert.equal(first.gap.toFixed(2),'6.06');
 assert.ok(first.delta<0);
 assert.deepEqual(pair.groups.map(g=>[g.total,g.references]),[[1684,922],[708,433],[2575,1462]]);
 assert.equal(pair.rows.length,Object.keys(pair.groups[2].counts).length);
 const [header,row]=pairCsv(d,filters,pair);
 assert.equal(header.length,row.length);
 assert.equal(row[header.indexOf('allCategoriesTotalB')],708);
 assert.equal(row[header.indexOf('higherShare')],'B');
 assert.equal(row.at(-2),d.attribution);
});

test('wireless ranks on shares across all categories and flips direction on swap',()=>{
 const f={...filters,line:'Wireless'};
 const {rows}=issuePair(d,f);
 assert.deepEqual(rows[0].counts,[106,36,290]);
 assert.equal(rows[0].gap.toFixed(2),'4.34');
 assert.ok(rows[0].delta>0);
 assert.ok(rows.some(r=>!r.counts[0] && r.counts[1]));
 const reverse=issuePair(d,{...f,ip:f.with,with:f.ip});
 assert.deepEqual(reverse.rows.map(r=>r.gap),rows.map(r=>r.gap));
 assert.equal(reverse.rows[0].delta,-rows[0].delta);
});

test('no duplicate, missing or unavailable group inherits a broader share',()=>{
 assert.equal(issuePair(d,{...filters,with:filters.ip}),null);
 assert.equal(issuePair(d,{...filters,ip:''}),null);
 assert.deepEqual(issuePair(d,{...filters,with:'Rogers Communications'}).rows,[]);
 assert.deepEqual(issuePair(d,{...filters,place:'Unknown'}).rows,[]);
});
