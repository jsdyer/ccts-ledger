import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {bills,billMix,perHundred,billPath,billCsv} from '../web/bills-model.mjs';

function summary(year) {
  const file = new URL('../web/data/summary-'+year+'.json.gz',import.meta.url);
  return JSON.parse(gunzipSync(readFileSync(file)));
}
const current = summary(2025);

test('price increases switch leaders when using each service’s full issue count', () => {
  // Independently counted from the second sheet of the CCTS 2024–25 issues workbook.
  const r = billMix(current,'price','');
  assert.deepEqual(r.rows.map(t=>[t.line,t.n,t.total,t.share.toFixed(2)]),[
    ['Wireless',1179,22020,'5.35'],['Internet',886,11883,'7.46'],['TV',574,6092,'9.42']
  ]);
  assert.deepEqual(r.counts,['Wireless']);
  assert.deepEqual(r.shares,['TV']);
  assert.match(perHundred(r),/9 in 100 TV issues.*5 in 100 wireless issues/);
  const [h,...csv] = billCsv(current,'',r);
  assert.equal(csv.length,3);
  assert.ok(csv.every(row=>row.length===h.length && row.at(-3)===current.sources.issues &&
    row.at(-2)===current.attribution && row.at(-1)===current.licenseUrl));
  assert.deepEqual(csv[2].slice(4,10),['TV','Billing',r.topic,574,6092,100*574/6092]);
});

test('labels move between editions and rental equipment is a separate source topic', () => {
  for (const d of [summary(2023),summary(2024),current]) {
    for (const [key,,name] of bills)
      assert.equal(billMix(d,key,'').topic,name);
  }
  const place = 'British Columbia';
  assert.deepEqual(billMix(summary(2023),'credit',place).rows.map(r=>r.n),[164,38,13]);
  assert.deepEqual(billMix(summary(2024),'credit',place).rows.map(r=>r.n),[398,115,42]);
  assert.deepEqual(billMix(current,'rental',place).rows.map(r=>r.n),[2,18,227]);
  assert.deepEqual(billMix(current,'equipment','').rows.map(r=>r.n),[461,336,182]);
  assert.equal(billMix(current,'unknown',''),null);
  assert.equal(billMix(current,'credit','Unknown'),null);
  assert.equal(billMix({...current,topics:[]},'price',''),null);
});

test('missing service groups stay blank while observed groups can have zero matches', () => {
  const r = billMix(current,'price','Nunavut');
  assert.deepEqual(r.rows.map(t=>[t.n,t.total]),[[1,7],[0,1],[null,0]]);
  assert.equal(r.rows[1].share,0);
  assert.equal(r.rows[2].share,null);
  assert.equal(perHundred(r),'');
  const csv = billCsv(current,'Nunavut',r);
  assert.deepEqual(csv[3].slice(7,10),[null,null,null]);
  assert.deepEqual(csv[2].slice(7,10),[0,1,0]);
});

test('equal shares are preserved, even with different issue totals', () => {
  const d = {dimensions:[[''],[''],['','Internet','TV','Wireless']],topics:[['Billing','Incorrect Charge']],groups:{
    'In-mandate:0:0:1':[1,{0:1,1:2}],
    'In-mandate:0:0:2':[4,{0:3,1:6}],
    'Out-of-mandate:0:0:3':[230,{0:300}]
  }};
  const result=billMix(d,'wrong','');
  assert.deepEqual(result.counts,['TV']);
  assert.deepEqual(result.shares,['Internet','TV']);
  assert.equal(perHundred(result),'');
  assert.equal(result.available,2);
  assert.equal(perHundred(billMix({...d,groups:{}},'wrong','')),'');
});

test('the chart shares only public filters and the drill-down sets the right scope', () => {
  assert.equal(billPath(2025,'','price','share'),'?iy=2025&bill=price&basis=share#bills');
  assert.equal(billPath(2024,'Nova Scotia','credit','count','TV'),
    '?iy=2024&bill=credit&basis=count&place=Nova+Scotia&line=TV&scope=In-mandate&topic=Billing#billing-rows');
});
