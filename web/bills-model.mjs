import {issueGroup} from './issue-pair.mjs';

// Editorial labels never replace the source label in the matching or audit trail.
export const bills = [
  ['price', 'Plan price increase', 'Regular price increase of monthly price plans', 'a monthly price increase'],
  ['credit', 'Missing credit or refund', 'Credit/refund not received', 'a missing credit or refund'],
  ['wrong', 'Incorrect charge', 'Incorrect Charge', 'an incorrect charge'],
  ['cancel', 'Cancellation billing', 'Deactivation charges/Billed after cancellation', 'a deactivation fee or billing after cancellation'],
  ['rental', 'Equipment rental', 'Rental equipment', 'equipment rental'],
  ['equipment', 'Equipment charges', 'Equipment charges', 'equipment charges']
];
const services = ['Wireless', 'Internet', 'TV'];

export function billMix(d, key, place) {
  const choice = bills.find(([k]) => k === key);
  if (!choice) return null;
  const [, label, topic, subject] = choice;
  const id = d.topics.findIndex(([group, name]) => group === 'Billing' && name === topic);
  // A missing label for an entire edition is not evidence of zero issues.
  if (id === -1 || !d.dimensions[1].includes(place)) return null;
  const rows = services.map(line => {
    const group = issueGroup(d, '', place, line, 'In-mandate');
    const {total} = group;
    const n = total ? group.counts[id] ?? 0 : null;
    return {line, n, total, share: total ? 100*n/total : null};
  });
  const available = rows.filter(row => row.total);
  const volume = Math.max(0, ...available.map(row => row.n));
  const scale = Math.max(0, ...available.map(row => row.share));
  // Compare the original ratios so ties survive rounding.
  const leading = available.filter(a => available.every(b => a.n*b.total >= b.n*a.total));
  return {
    label, topic, subject, id, rows, volume, scale, available: available.length,
    counts: available.filter(row => row.n === volume).map(row => row.line),
    shares: leading.map(row => row.line)
  };
}

// Show two whole numbers only when that rounding preserves the comparison.
export function perHundred({rows, subject, counts, shares}) {
  if (counts.length !== 1 || shares.length !== 1 || counts[0] === shares[0]) return '';
  const [more, fewer] = [shares[0], counts[0]].map(line => rows.find(row => row.line === line));
  const a = Math.round(more.share), b = Math.round(fewer.share);
  if (a === b || !b) return '';
  const name = row => row.line === 'TV' ? 'TV' : row.line.toLowerCase();
  return 'About '+a+' in 100 '+name(more)+' issues involved '+subject+
    ', compared with about '+b+' in 100 '+name(fewer)+' issues.';
}

export function billPath(year, place, key, basis, line = '') {
  const params = new URLSearchParams({iy:year, bill:key, basis});
  if (place) params.set('place', place);
  if (line) {
    params.set('line', line);
    params.set('scope', 'In-mandate');
    params.set('topic', 'Billing');
  }
  return '?'+params+(line ? '#billing-rows' : '#bills');
}

export function billCsv(d, place, result) {
  return [
    ['yearEndingJuly','location','provider','scope','service','category','issue','issueRows',
      'allCategoriesTotal','sharePercent','source','attribution','licenseUrl'],
    ...result.rows.map(r => [d.year,place || 'All','All','In-mandate',r.line,'Billing',
      result.topic,r.n,r.total || null,r.share,d.sources.issues,d.attribution,d.licenseUrl])
  ];
}
