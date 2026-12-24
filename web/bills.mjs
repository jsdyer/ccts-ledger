import {bills, billMix, billPath, billCsv, perHundred} from './bills-model.mjs';
import {$, el, link, number, select, download, toCsv} from './ui.mjs?v=scale3';

const list = names => new Intl.ListFormat('en-CA').format(names);
const pct = share => share > 0 && share < .005 ? '<0.01%' : share.toFixed(2)+'%';

function takeaway(result) {
  const {available, volume, counts, shares} = result;
  if (!available) return 'No issues for these services here. Try another location or year.';
  if (!volume) return 'No rows match this topic for the services with data.';
  if (available < 2) return 'Only '+counts[0]+' has issues in this selection. Try another location to compare.';
  const scope = available < 3 ? 'Only two services have data. ' : '';
  if (counts.length === 1 && shares.length === 1 && counts[0] === shares[0])
    return scope+counts[0]+' had both the most issues on this topic and the highest share.';
  const count = counts.length === 1 ? ' had the most issues on this topic.' : ' tied for the most issues on this topic.';
  const share = shares.length === 1 ? ' had the highest share.' : ' tied for the highest share.';
  return scope+list(counts)+count+' '+list(shares)+share;
}

function receiptRow(row, result, basis, url, explore) {
  const item = el('div', undefined, 'bill-row');
  const title = el('div', undefined, 'bill-row-head');
  if (!row.total) {
    title.append(el('strong', row.line), el('span', 'No issue rows'));
    item.append(title);
    return item;
  }
  const {line, n, total, share} = row;
  const highlight = basis === 'share' ? pct(share) : number(n);
  const other = basis === 'share' ? '('+number(n)+' of '+number(total)+')' : 'of '+number(total)+' ('+pct(share)+')';
  const amount = el('span');
  amount.append(el('strong', highlight), ' '+other);
  if (n) {
    const jump = link(line, url);
    jump.setAttribute('aria-label', 'Explore '+line+' billing issues');
    jump.onclick = event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const target = new URL(url, location.href);
      const previous = new URLSearchParams(location.search);
      for (const field of ['year','provider','metric']) {
        if (previous.has(field)) target.searchParams.set(field, previous.get(field));
      }
      history.pushState(null, '', target);
      explore(line);
    };
    title.append(jump);
  } else title.append(el('strong', line));
  title.append(amount);
  const track = el('div', undefined, 'bill-rule');
  const bar = el('span');
  const ratio = basis === 'share' ? share/result.scale : n/result.volume;
  bar.style.width = (ratio || 0)*100+'%';
  track.setAttribute('aria-hidden','true');
  track.append(bar);
  item.append(title, track);
  return item;
}

export function billControls(reload, rerender) {
  select('bill-topic', bills.map(([key, label]) => [key,label]));
  $('bill-year').replaceChildren(...[...$('iy').options].map(o => new Option(o.text, o.value)));
  $('bill-year').onchange = () => {
    $('iy').value = $('bill-year').value;
    reload();
  };
  $('bill-place').onchange = () => {
    $('place').value = $('bill-place').value;
    rerender();
  };
  $('bill-topic').onchange = rerender;
  for (const button of document.querySelectorAll('#bill-switch button')) {
    button.onclick = () => {
      $('bill-switch').dataset.basis = button.dataset.basis;
      rerender();
    };
  }
}

export function openBills(params) {
  const basis = params.get('basis') || 'count';
  const topic = params.get('bill') || bills[0][0];
  $('bill-switch').dataset.basis = basis === 'share' ? 'share' : 'count';
  $('bill-topic').value = topic;
  if (!$('bill-topic').value) $('bill-topic').selectedIndex = 0;
  return ['count','share'].includes(basis) && topic === $('bill-topic').value;
}

export function showBills(d, explore) {
  const key = $('bill-topic').value;
  const place = $('place').value;
  const basis = $('bill-switch').dataset.basis;
  const result = billMix(d, key, place);
  $('bill-year').value = String(d.year);
  $('bill-place').replaceChildren(...[...$('place').options].map(o => new Option(o.text, o.value)));
  $('bill-place').value = place;
  $('bill-title').textContent = result ? takeaway(result) : 'This billing label is unavailable in this workbook.';
  $('bill-result').hidden = !result;
  $('bills').hidden = false;
  if (!result) return;
  for (const button of document.querySelectorAll('#bill-switch button'))
    button.setAttribute('aria-pressed', String(button.dataset.basis === basis));
  $('bill-bars').replaceChildren(...result.rows.map(row =>
    receiptRow(row, result, basis, billPath(d.year,place,key,basis,row.line), explore)));
  const upper = basis === 'share' ? pct(result.scale) : number(result.volume)+(result.volume === 1 ? ' issue' : ' issues');
  $('bill-scale').textContent = result.volume ? 'Bars run from 0 to '+upper+'. Select a service to check its billing issues.' : '';
  $('bill-explain').textContent = perHundred(result);
  $('bill-explain').hidden = !$('bill-explain').textContent;
  $('bill-small').hidden = !result.rows.some(row => row.total && row.total < 100);
  $('bill-source').href = d.sources.issues;
  $('bill-name').textContent = result.topic;
  $('bill-link').href = billPath(d.year,place,key,basis);
  $('bill-download').onclick = () => download('ccts-bills-'+d.year+'-'+key+'.csv',toCsv(billCsv(d,place,result)));
  return result;
}
