// Groups count references independently. Only issue rows form the share denominator.
export function issueGroup(d,provider,place,line,scope) {
  const indexes=[provider,place,line].map((v,i)=>d.dimensions[i].indexOf(v));
  const [references,counts]=d.groups[[scope,...indexes].join(':')] || [0,{}];
  return {provider,references,counts,total:Object.values(counts).reduce((a,b)=>a+b,0)};
}

export function issuePair(d,{ip,with:second,place,line,scope}) {
  if(!ip || !second || ip===second) return null;
  const groups=[ip,second,''].map(provider=>issueGroup(d,provider,place,line,scope));
  const [a,b,all]=groups;
  const rows=[];
  if(groups.every(group=>group.total)){
    for(const id of Object.keys(all.counts)){
      const counts=groups.map(g=>g.counts[id] || 0);
      const shares=groups.map((g,i)=>100*counts[i]/g.total);
      // Rank on unrounded shares. Integer cross-products preserve exact ties.
      const delta=counts[0]*b.total-counts[1]*a.total;
      rows.push({id,topic:d.topics[id],counts,shares,delta,gap:100*Math.abs(delta)/(a.total*b.total)});
    }
    rows.sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta) || x.topic.join(' ').localeCompare(y.topic.join(' '),'en'));
  }
  return {groups,rows};
}

export function pairCsv(d,filters,{groups,rows}) {
  return [
    ['yearEndingJuly','province','service','scope','category','issue',
      ...['A','B','All'].flatMap(k=>['provider','references','issueRows','allCategoriesTotal','sharePercent'].map(name=>name+k)),
      'gapPoints','higherShare','source','attribution','licenseUrl'],
    ...rows.map(row=>[d.year,filters.place||'All',filters.line||'All',filters.scope,...row.topic,
      ...groups.flatMap((g,i)=>[g.provider||'All',g.references,row.counts[i],g.total,row.shares[i]]),
      row.gap,row.delta>0?'A':row.delta<0?'B':'Equal',d.sources.issues,d.attribution,d.licenseUrl])
  ];
}
