import {$,el,select,bars,data,download,toCsv,number} from './ui.mjs?v=scale3';

const dims=['ip','place','line'], filters=[...dims,'scope','topic'];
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
function networkLink(){
 const match=networks.get($('ip').value);
 $('networkNote').hidden=!match;
 if(!match)return;
 const [asn,name]=match;
 $('networkLink').textContent='See '+name+' (AS'+asn+') in ISP Report Card';
 $('networkLink').href='https://coolcode.ca/ispreportcard/?asn='+asn+'#explorer';
}

function render(d,expanded=false){
 networkLink();
 const group=all=>{
  const indexes=dims.map((id,i)=>d.dimensions[i].indexOf(all&&id==='ip'?'':$(id).value));
  return d.groups[[$('scope').value,...indexes].join(':')]||[0,{}];
 };
 const [distinct,counts]=group(false),[,peers]=group(true);
 const total=sum(Object.values(counts)),base=sum(Object.values(peers));
 const categories=new Map();
 for(const [id,n] of Object.entries(counts)){
  const [category]=d.topics[id];
  categories.set(category,(categories.get(category)||0)+n);
 }
 select('topic',[['','All categories'],...[...categories].sort((a,b)=>b[1]-a[1]).map(([c,n])=>[c,c+' · '+number(n)])]);
 share();timing(d);
 $('hasIssues').hidden=!total;
 $('issueCount').textContent=total?number(total)+' issues across '+number(distinct)+' distinct complaint references.':
   'No matching issues in this workbook. Try another service, place or scope.';
 if(!total)return;
 const compare=Boolean($('ip').value),category=$('topic').value;
 const rows=ranked(counts).filter(([id])=>!category||d.topics[id][0]===category);
 $('denominator').textContent='Each bar shows the share of all '+number(total)+' matching issues, across every category. '+
  (compare?'The gold marker shows all providers combined with the same filters ('+number(base)+' issues). ':'')+
  'These shares describe the mix of issues. Provider size and the chance of a customer complaining cannot be inferred.';
 const cards=rows.slice(0,expanded?rows.length:6).map(([id,n])=>{
  const [cat,name]=d.topics[id],other=peers[id]||0;
  const card=el('div',undefined,'issueRow'),track=el('div',undefined,'track'),fill=el('i',undefined,'fill');
  fill.style.width=(100*n/total)+'%';track.append(fill);
  const line=el('div',undefined,'issueLine');
  const title=el('span');title.append(el('strong',name),' · '+cat);
  line.append(title,el('span',number(n)+' · '+pct(n,total)));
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
 const note=text=>{$('loadIssues').textContent=text;};
 async function load(params){
  const serial=++request;
  let invalid=false;
  function choose(id,value){
   const s=$(id),match=[...s.options].some(o=>o.value===value);
   if(!match&&value)invalid=true;
   if(match)s.value=value;else s.selectedIndex=0;
  }
  choose('iy',params.get('iy'));
  const year=$('iy').value;
  $('detail').hidden=true;note('Opening issue totals…');
  try{
   const d=await data('./data/summary-'+year+'.json?v='+index.retrieved);
   if(serial!==request)return;
   if(String(d.year)!==year||d.attribution!==index.attribution||d.licenseUrl!==index.licenseUrl)throw Error('Mismatched edition');
   current=d;
   const defaults=['All providers','All locations','All services'];
   dims.forEach((id,i)=>select(id,[['',defaults[i]],...options(i?d.dimensions[i]:[...d.dimensions[i],...Object.keys(d.operations)])]));
   for(const key of [...dims,'scope'])choose(key,params.get(key));
   $('rawIssues').href=d.sources.issues;$('rawOps').href=d.sources.operational;
   $('topic').value='';render(d);
   if(params.get('topic')){choose('topic',params.get('topic'));render(d);}
   note(invalid?'A selection is unavailable in this edition. Check the filters shown.':'');
   $('detail').hidden=false;
   if(['#issues','#comparison','#private','#timing'].includes(location.hash)&&serial===1)$(location.hash.slice(1)).scrollIntoView();
  }catch{
   if(serial===request)note('Could not load these totals. Reload, try another year or use a workbook below.');
  }
 }
 $('iy').onchange=()=>load(new URLSearchParams(['iy',...filters].map(k=>[k,$(k).value])));
 for(const key of filters)$(key).onchange=()=>{note('');render(current);};
 function reset(example){
  for(const key of filters)$(key).selectedIndex=0;
  if(example){$('place').value='British Columbia';$('line').value='Wireless';}
  note('');render(current);
 }
 $('resetIssues').onclick=()=>reset(false);$('example').onclick=()=>reset(true);
 const open=()=>load(new URLSearchParams(location.search));
 window.addEventListener('popstate',open);open();
}
