import {billControls, openBills, showBills} from './bills.mjs';
import {issueGroup,issuePair,pairCsv} from './issue-pair.mjs';
import {$,el,select,bars,data,download,toCsv,number} from './ui.mjs?v=scale3';

const dims=['ip','place','line'], filters=[...dims,'with','scope','topic'];
const sum=values=>values.reduce((a,b)=>a+b,0);
const ranked=obj=>Object.entries(obj).sort((a,b)=>b[1]-a[1]);
const options=names=>[...new Set(names)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'en')).map(v=>[v,v]);
const pct=(n,total)=>n===0?'0%':100*n/total<0.05?'<0.1%':(100*n/total).toFixed(1)+'%';

function timing(d){
 const provider=$('ip').value;
 const op=Object.hasOwn(d.operations,provider)?d.operations[provider]:null;
 $('opsFor').textContent=(provider||'All providers')+' · '+$('iy').selectedOptions[0].text;
 $('opsDetail').hidden=!op;
 if(!op){$('elapsed').textContent='No operations rows under this provider name.';return;}
 const total=sum(Object.values(op.statuses));
 $('elapsed').replaceChildren(el('strong',op.median===null?'Too few dated conclusions to estimate time.':
   'Median of '+number(op.median)+' days. At least 90% concluded within '+number(op.p90)+' days.'),
   ' Based on '+number(op.sample)+' qualifying rows out of '+number(total)+' operations rows.');
 for(const key of ['statuses','stages'])bars(key,ranked(op[key]),number,total);
}

function share(){
 const params=new URLSearchParams();
 for(const key of ['iy',...filters])if($(key).value)params.set(key,$(key).value);
 $('permalink').href='?'+params+'#issues';
 const url=new URL(location.href);
 const bill=$('bill-topic').value,basis=$('bill-switch').dataset.basis;
 if(url.searchParams.has('bill') || bill!=='price' || basis!=='count' || location.hash==='#bills'){
  url.searchParams.set('bill',bill);
  url.searchParams.set('basis',basis);
 }
 if(url.searchParams.get("view")==="international")return;
 for(const key of ['iy',...filters])url.searchParams.delete(key);
 for(const [key,value] of params)url.searchParams.set(key,value);
 history.replaceState(null,'',url);
}

// Exact retail labels only. Keep in step with ISP Report Card's complaints.mjs.
const networks=new Map([
 ['Bell Canada',[577,'Bell Canada']],['TELUS Communications Inc.',[852,'TELUS']],
 ['Rogers/Shaw',[812,'Rogers']],['Rogers Communications',[812,'Rogers']],
 ['TekSavvy Solutions Inc.',[5645,'TekSavvy']],['Eastlink',[11260,'Eastlink']],
 ['Vidéotron',[5769,'Vidéotron']],['Vidéotron ltée/Videotron Ltd',[5769,'Vidéotron']],
 ['Beanfield',[21949,'Beanfield']],['Beanfield Metroconnect',[21949,'Beanfield']]
]);
const rounded=n=>n>0 && n<0.005?'<0.01':n.toFixed(2);
function showPair(d) {
 const filters=Object.fromEntries(['ip','with','place','line','scope'].map(key=>[key,$(key).value]));
 const pair=issuePair(d,filters);
 $('pair').hidden=!pair;
 if(!pair)return;
 const {groups,rows}=pair;
 const keys=['A','B','All'];
 $('pairFilters').textContent=[$('iy').selectedOptions[0].text,filters.place||'All locations',filters.line||'All services',filters.scope].join(' · ');
 $('pairTotals').replaceChildren(...groups.map((group,i)=>{
  const col=el('div');
  col.append(el('strong',group.provider ? keys[i]+' · '+group.provider : 'All providers'),
    el('span',number(group.total)+' issues'),el('span',number(group.references)+' distinct references'));
  return col;
 }));
 $('pairResult').hidden=!rows.length;
 $('pairStatus').textContent=!rows.length?'No comparison available. Each provider needs matching issue rows.':
  rows[0].gap===0?'The two issue mixes are identical.':
  'Largest difference · '+rows[0].topic[1]+' · '+rounded(rows[0].gap)+' percentage points higher for '+groups[rows[0].delta>0?0:1].provider;
 if(!rows.length)return;
 const more=$('pairMore');
 function draw(expanded) {
  $('pairRows').replaceChildren(...rows.slice(0,expanded?rows.length:5).map(row=>{
   const item=el('li'),head=el('div',undefined,'issueLine'),values=el('div',undefined,'pairGrid');
   const title=el('span');
   title.append(el('strong',row.topic[1]),' · '+row.topic[0]);
   head.append(title,el('strong',row.delta===0?'Equal shares':rounded(row.gap)+' pts higher for '+(row.delta>0?'A':'B')));
   row.shares.forEach((share,i)=>{
    const col=el('div');
    col.append(el('span',keys[i]),el('strong',rounded(share)+'%'),el('small',number(row.counts[i])+(row.counts[i]===1?' row':' rows')));
    values.append(col);
   });
   item.append(head,values);
   return item;
  }));
  more.hidden=rows.length<=5;
  more.setAttribute('aria-expanded',String(expanded));
  more.textContent=expanded?'Show five largest differences':'Show all '+rows.length+' topics';
  more.onclick=()=>draw(!expanded);
 }
 draw(false);
 $('pairExport').onclick=()=>download('ccts-comparison-'+d.year+'.csv',toCsv(pairCsv(d,filters,pair)));
}

function networkLink(){
 const a=networks.get($('ip').value),b=networks.get($('with').value);
 const both=a && b && a[0]!==b[0];
 const match=a||b;
 $('networkNote').hidden=!match;
 if(!match)return;
 const params=new URLSearchParams({asn:match[0]});
 if(both){
  params.set('peer',b[0]);
  for(const key of ['iy','place','line','scope'])params.set(key,$(key).value);
 }
 const label=([asn,name])=>name+' (AS'+asn+')';
 $('networkLink').textContent='See '+(both?label(a)+' and '+label(b):label(match))+' in ISP Report Card';
 $('networkLink').href='https://coolcode.ca/ispreportcard/?'+params+'#explorer';
}

function render(d,expanded,categoryToShow){
 const receipt=showBills(d,line=>{
  $('ip').value='';$('with').value='';$('line').value=line;$('scope').value='In-mandate';
  render(d,undefined,'Billing');
  $('billing-rows').focus({preventScroll:true});
  $('billing-rows').scrollIntoView();
 });
 const provider=$('ip').value,second=$('with');
 second.disabled=!provider;
 for(const option of second.options)option.disabled=Boolean(provider && option.value===provider);
 if(!provider || second.value===provider)second.value='';
 $('soloTitle').hidden=!second.value;
 $('soloTitle').textContent='Explore '+provider;
 networkLink();
 showPair(d);
 const group=name=>issueGroup(d,name,$('place').value,$('line').value,$('scope').value);
 const {references:distinct,counts,total}=group(provider),{counts:peers,total:base}=group('');
 const categories=new Map();
 for(const [id,n] of Object.entries(counts)){
  const [category]=d.topics[id];
  categories.set(category,(categories.get(category)||0)+n);
 }
 select('topic',[['','All categories'],...[...categories].sort((a,b)=>b[1]-a[1]).map(([c,n])=>[c,c+' · '+number(n)])]);
 if(categoryToShow && categories.has(categoryToShow))$('topic').value=categoryToShow;
 share();timing(d);
 $('hasIssues').hidden=!total;
 $('issueCount').textContent=total?number(total)+' issues across '+number(distinct)+' distinct complaint references.':
   'No matching issues in this workbook. Try another service, place or scope.';
 $('billing-rows').textContent='Most common issues';
 $('billing-return').hidden=true;
 if(!total)return;
 const compare=Boolean($('ip').value),category=$('topic').value;
 const rows=ranked(counts).filter(([id])=>!category||d.topics[id][0]===category);
 $('denominator').textContent='Each bar shows the share of all '+number(total)+' matching issues, across every category. '+
  (compare?'The gold marker shows all providers combined with the same filters ('+number(base)+' issues). ':'')+
  'These shares describe the mix of issues. Provider size and the chance of a customer complaining cannot be inferred.';
 const drilling=location.hash==='#billing-rows' && category==='Billing' && !provider && $('scope').value==='In-mandate'
  && receipt?.rows.some(r=>r.line===$('line').value && r.n);
 if(drilling){
  $('billing-return').hidden=false;
  $('billing-rows').textContent=['Billing · '+$('line').value,$('place').value||'All locations',$('iy').selectedOptions[0].text].join(' · ');
 }
 if(expanded===undefined)expanded=drilling && rows.findIndex(([id])=>Number(id)===receipt.id)>=6;
 const cards=rows.slice(0,expanded?rows.length:6).map(([id,n])=>{
  const [cat,name]=d.topics[id],other=peers[id]||0;
  const card=el('div',undefined,'issueRow'),track=el('div',undefined,'track'),fill=el('i',undefined,'fill');
  const highlighted=drilling && Number(id)===receipt.id;
  if(highlighted)card.classList.add('bill-focus');
  fill.style.width=(100*n/total)+'%';track.append(fill);
  const line=el('div',undefined,'issueLine');
  const title=el('span');title.append(el('strong',name),' · '+cat);
  line.append(title,el('span',number(n)+' · '+(highlighted?rounded(n*100/total)+'%':pct(n,total))));
  card.append(line,track);
  if(compare){
   const mark=el('i',undefined,'benchmark');mark.style.left=(100*other/base)+'%';track.append(mark);
   card.append(el('small','All providers · '+pct(other,base)));
  }
  return card;
 });
 $('rank').replaceChildren(...cards);
 const more=$('moreIssues');more.hidden=rows.length<=6;more.setAttribute('aria-expanded',String(expanded));
 more.textContent=expanded?'Show top six':'Show all '+rows.length+' issues';
 more.onclick=()=>render(d,!expanded);
 $('exportIssues').onclick=()=>download('ccts-issues-'+d.year+'.csv',toCsv([
  ['yearEndingJuly','provider','province','service','scope','category','issue','rows','allCategoriesTotal','allProviderRowsForIssue','allProviderTotal','source','attribution','licenseUrl'],
  ...rows.map(([id,n])=>[d.year,...dims.map(key=>$(key).value||'All'),$('scope').value,...d.topics[id],n,total,peers[id]||0,base,d.sources.issues,d.attribution,d.licenseUrl])
 ]));
}

export function start(index){
 const years=[...index.editions].reverse();
 select('iy',years.map(e=>[String(e.year),(e.year-1)+'–'+e.year]));
 $('newRelease').hidden=years[0].year>=2026;
 let request=0,current;
 const note=text=>{
  $('loadIssues').textContent=text;
  $('bill-alert').textContent=text;
  $('bill-alert').hidden=!text;
 };
 async function load(params){
  const serial=++request;
  let invalid=!openBills(params);
  function choose(id,value){
   const s=$(id),match=[...s.options].some(o=>o.value===value);
   if(!match&&value)invalid=true;
   if(match)s.value=value;else s.selectedIndex=0;
  }
  choose('iy',params.get('iy'));
  const year=$('iy').value;
  $('bill-result').hidden=true;
  $('bill-title').textContent='Loading this report year…';
  $('bill-place').disabled=true;
  $('bill-topic').disabled=true;
  $('detail').hidden=true;note('Opening issue totals…');
  try{
   const d=await data('./data/summary-'+year+'.json?v='+index.retrieved);
   if(serial!==request)return;
   if(String(d.year)!==year||d.attribution!==index.attribution||d.licenseUrl!==index.licenseUrl)throw Error('Mismatched edition');
   current=d;
   const defaults=['All providers','All locations','All services'];
   dims.forEach((id,i)=>select(id,[['',defaults[i]],...options(i?d.dimensions[i]:[...d.dimensions[i],...Object.keys(d.operations)])]));
   select('with',[['','No second provider'],...options(d.dimensions[0])]);
   for(const key of [...dims,'scope','with'])choose(key,params.get(key));
   if($('with').value && (!$('ip').value || $('ip').value===$('with').value))invalid=true;
   $('rawIssues').href=d.sources.issues;$('rawOps').href=d.sources.operational;
   $('topic').value='';render(d);
   if(params.get('topic')){choose('topic',params.get('topic'));render(d);}
   note(invalid?'A selection is unavailable in this edition. Check the filters shown.':'');
   $('detail').hidden=false;
   $('bill-place').disabled=false;
   $('bill-topic').disabled=false;
   if(['#issues','#comparison','#private','#timing','#bills','#billing-rows'].includes(location.hash)&&serial===1)$(location.hash.slice(1)).scrollIntoView();
  }catch{
   if(serial===request){
    $('bills').hidden=true;
    note('Could not load these totals. Reload, try another year or use a workbook below.');
   }
  }
 }
 $('iy').onchange=()=>load(new URLSearchParams([
   ...['iy',...filters].map(k=>[k,$(k).value]),
   ['bill',$('bill-topic').value],['basis',$('bill-switch').dataset.basis]
 ]));
 billControls($('iy').onchange,()=>{note('');render(current);});
 for(const key of filters)$(key).onchange=()=>{note('');render(current);};
 function reset(example){
  for(const key of filters)$(key).selectedIndex=0;
  if(example){$('place').value='British Columbia';$('line').value='Wireless';}
  note('');render(current);
 }
 $('pairExample').onclick=()=>load(new URLSearchParams({iy:2025,ip:'TELUS Communications Inc.',with:'Rogers/Shaw',place:'British Columbia',line:'Internet',scope:'In-mandate'}));
 $('resetIssues').onclick=()=>reset(false);$('example').onclick=()=>reset(true);
 const open=()=>load(new URLSearchParams(location.search));
 window.addEventListener('popstate',open);open();
}
