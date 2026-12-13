import {$,el,select,stats,bars,data,link,download,toCsv,number} from './ui.mjs?v=scale3';
import {definitions,valueText,series,brandKey,entry,issueTotals} from './model.mjs?v=history2';
let index,edition,currentFile,worker;
const optionPairs=values=>[...new Set(values.filter(Boolean))].sort().map(v=>[v,v]);
const period=e=>(e.year-1)+'–'+e.year;
function historyChart(provider,metric){
 const values=series(index.editions,provider,metric);
 const scale=['resolution','share','escalation'].includes(metric)?100:Math.max(1,...values.map(([,n])=>n??0));
 $('historyTitle').textContent=$('metric').selectedOptions[0].text+' by report year';
 $('history').replaceChildren(...values.map(([,n],i)=>{
  const e=index.editions[i],published=entry(e,provider);
  const row=el('div',undefined,'year');
  const source=link(period(e),e.url);
  source.setAttribute('aria-label',period(e)+' official provider table');
  row.append(source);
  if(n===null)row.append(el('span','Outside this comparison','absent'));
  else{
   const track=el('div',undefined,'track'),fill=el('i',undefined,'fill');
   fill.style.width=(100*n/scale)+'%';track.append(fill);
   row.append(track,el('strong',valueText(n,metric),'number'));
   if(published.brand!==provider)row.append(el('small','Published as '+published.brand,'alias'));
  }
  if(e===edition)row.classList.add('selected');
  return row;
 }));
}
function show(){
 edition=index.editions.find(e=>e.year===Number($('period').value));
 const provider=$('brand').value,metric=$('metric').value,r=entry(edition,provider);
 $('brandTitle').textContent=provider+' · '+period(edition);
 $('missing').hidden=Boolean(r);
 $('missing').textContent=r?'':'No separate entry for '+provider+' in this year’s comparison. See the other years below or select another provider.';
 const measures=[metric,...['accepted','closed','share','resolution','escalation'].filter(key=>key!==metric)];
 const labels=new Map([...$('metric').options].map(o=>[o.value,o.text]));
 stats(r?measures.map(key=>[labels.get(key),valueText(r[key],key)]):[]);
 const grouped=['Rogers','Shaw','Rogers/Shaw'].includes(provider);
 $('basis').textContent=definitions[metric]+(grouped?' CCTS listed Rogers and Shaw separately before 2024–2025. Their combined entry has its own history.':'');
 $('report').href=edition.url;
 $('issuefile').href=edition.workbooks.issues;$('opsfile').href=edition.workbooks.operational;
 $('workbookYear').textContent='Official downloads for '+period(edition);
 historyChart(provider,metric);
 $('count').textContent=period(edition)+' · '+$('metric').selectedOptions[0].text+' for the ten leading entries by accepted complaints. Select a provider to see its history.';
 const ranked=[...edition.brands].sort((a,b)=>b[metric]-a[metric]);
 bars('bars',ranked.map(b=>[b.brand,b[metric]]),n=>valueText(n,metric),['share','resolution','escalation'].includes(metric)?100:undefined);
 [...$('bars').children].forEach((row,i)=>{
  const brand=ranked[i].brand;
  const button=el('button',brand);
  button.type='button';button.setAttribute('aria-pressed',String(brandKey(brand)===provider));
  button.onclick=()=>{
   $('linkNotice').hidden=true;$('brand').value=brandKey(brand);show();$('brandTitle').focus();
   $('comparison').scrollIntoView();
  };
  row.firstChild.replaceWith(button);
 });
 const params=new URLSearchParams({year:edition.year,provider,metric});
 $('share').href='?'+params+'#comparison';
 $('copyStatus').textContent='';
 if ($('linkNotice').hidden && new URLSearchParams(location.search).get('view') !== 'international') {
  const url=new URL(location.href);
  for(const [key,value] of params)url.searchParams.set(key,value);
  history.replaceState(null,'',url);
 }
}
function openComparison(){
 const params=new URLSearchParams(location.search);
 const controls=[['year','period'],['provider','brand'],['metric','metric']];
 const valid=controls.every(([key,id])=>!params.has(key)||[...$(id).options].some(o=>o.value===(key==='provider'?brandKey(params.get(key)):params.get(key))));
 if(valid){
  for(const [key,id] of controls)if(params.has(key))$(id).value=key==='provider'?brandKey(params.get(key)):params.get(key);
 }else $('linkNotice').hidden=false;
 show();
 if(location.hash==='#comparison')$('comparison').scrollIntoView();
}
function localView(){
 const province=$('province').value;
 select('city',[['','All cities and areas'],...optionPairs(currentFile.rows.filter(r=>!province||r[2]===province).map(r=>r[5]))]);
 const d=issueTotals(currentFile.rows,{city:$('city').value,provider:$('localBrand').value,province:$('province').value,service:$('service').value});
 const kind=currentFile.type==='issues'?'issue':'operational';
 $('localCount').textContent=number(d.count)+' '+kind+' row'+(d.count===1?'':'s')+' across '+number(d.distinct)+' distinct complaint ID'+(d.distinct===1?'':'s')+' in this workbook.';
 const unnamed=currentFile.unnamed;
 $('unnamed').textContent=unnamed?number(unnamed)+(unnamed===1?' row in the full workbook has':' rows in the full workbook have')+' no published provider name. Choose “Provider not listed” to filter for them.':'';
 bars('localRows',d.groups,n=>number(n));
}
function clearFile(){
 worker?.terminate();worker=null;currentFile=null;$('file').value='';$('local').hidden=true;$('localStatus').textContent='';
 for(const id of ['localBrand','province','city','service','localCount','unnamed','localRows'])$(id).replaceChildren();
}
async function openFile(){
 const f=$('file').files[0];if(!f)return;clearFile();$('localStatus').textContent='Reading '+f.name+' locally…';
 worker=new Worker('./worker.mjs?v=history2',{type:'module'});const currentWorker=worker;
 const finish=()=>{currentWorker.terminate();if(worker===currentWorker)worker=null;};
 currentWorker.onmessage=({data:result})=>{
  if(worker!==currentWorker)return;finish();if(result.error){$('localStatus').textContent=result.error;return;}
  currentFile=result;
  currentFile.unnamed=result.rows.filter(r=>r[1]==='Provider not listed').length;
  for(const [id,column,label] of [['localBrand',1,'All providers'],['province',2,'All provinces'],['service',3,'All services']]){
   select(id,[['',label],...optionPairs(result.rows.map(r=>r[column]))]);$(id).value='';$(id).closest('label').hidden=result.type==='operational'&&column>1;
  }
  $('city').closest('label').hidden=result.type==='operational';
  $('city').replaceChildren();
  $('localStatus').textContent=f.name+' · '+(result.type==='issues'?'Issue categories':'Recorded complaint statuses');$('local').hidden=false;localView();
 };
 currentWorker.onerror=()=>{if(worker===currentWorker){finish();$('localStatus').textContent='The workbook could not be read. Try the official download above.';}};
 try{const bytes=await f.arrayBuffer();if(worker===currentWorker)currentWorker.postMessage(bytes,[bytes]);}
 catch{if(worker!==currentWorker)return;finish();$('localStatus').textContent='File could not be opened.';}
}
async function start(){
 index=await data('./data/index.json?v=credit1');
 const credit=$('data-credit');
 if(index.attribution!==credit.textContent || index.licenseUrl!==credit.href)throw Error('Check the CCTS credit');
 $('edition').textContent='Annual reports from '+index.first+' to '+index.latest+' · Last checked '+index.retrieved;
 select('period',[...index.editions].reverse().map(e=>[String(e.year),(e.year-1)+'–'+e.year]));
 const names=new Set([...index.editions].reverse().flatMap(e=>e.brands.map(r=>brandKey(r.brand))));
 select('brand',[...names].map(name=>[name,name]));
 for(const id of ['period','brand','metric'])$(id).onchange=()=>{$('linkNotice').hidden=true;show();};
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('share').href);$('copyStatus').textContent='Comparison link copied.';}
  catch{$('copyStatus').textContent='Copy the comparison link beside this button.';}
 };
 $('export').onclick=()=>{
  const fields=Object.keys(edition.brands[0]);
  const header=[...fields,'reportStart','reportEnd','sourceUrl','attribution','licenseUrl'];
  const credit=[edition.start,edition.end,edition.url,index.attribution,index.licenseUrl];
  const rows=edition.brands.map(row=>[...fields.map(key=>row[key]),...credit]);
  download('ccts-'+edition.year+'.csv',toCsv([header,...rows]));
 };
 for(const id of ['localBrand','province','city','service'])$(id).onchange=localView;
 window.addEventListener('popstate',openComparison);
 $('file').onchange=openFile;$('clear').onclick=clearFile;openComparison();
 import('./details.mjs?v=international1').then(m=>m.start(index)).catch(()=>{$('loadIssues').textContent='Could not open issue totals. Reload or use the official workbooks below.';});
}
start().catch(()=>{$('edition').textContent='Unable to load the comparison. Open the report source below or reload.';});
