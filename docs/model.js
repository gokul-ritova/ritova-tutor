const $ = id => document.getElementById(id);
const cases = {
  downside: {groups:25, size:100, start:24, convert:10, price:699, refunds:10, delivery:360},
  base: {groups:40, size:125, start:40, convert:15, price:999, refunds:5, delivery:240},
  upside: {groups:50, size:150, start:40, convert:20, price:1299, refunds:5, delivery:240}
};
const tax = 18, feeRate = 2.36, outreach = 30000, labour = 40000, sample = 10;
const months = 18, buffer = 20;
const money = new Intl.NumberFormat('en-GB', {style:'currency', currency:'INR'});
const count = n => n.toLocaleString('en-GB');
const lakh = n => `₹${n.toLocaleString('en-GB',{maximumFractionDigits:3})} lakh`;

function campaign(c, annualFloor) {
  const reach = c.groups * c.size;
  const trials = reach * c.start / 100;
  const paid = trials * c.convert / 100;
  const cost = outreach + labour + trials * sample;
  const net = c.price * (100 - c.refunds) / (100 + tax);
  const fee = c.price * feeRate / 100;
  const margin = net - fee - c.delivery;
  const unit = margin - cost / paid;
  return {...c, reach, trials, paid, cost, net, fee, margin, unit, annualFloor,
    billed:paid * c.price, cac:cost / paid, total:paid * unit,
    breakEven:unit > 0 ? Math.ceil(annualFloor / unit) : null};
}

function showCampaign(c) {
  const selected = $('scenario').selectedOptions[0].textContent;
  $('funnel').textContent = `${selected}: ${c.groups} groups × ${c.size} adults = ${count(c.reach)} invitations. ` +
    `${c.start}% try it (${count(c.trials)}); ${c.convert}% of those buy.`;
  $('paid').textContent = count(c.paid);
  $('billed').textContent = `₹${count(c.billed)} billed`;
  $('cac').textContent = money.format(c.cac);
  $('campaign').textContent = `₹${count(c.cost)} campaign cost`;
  $('unit').textContent = money.format(c.unit);
  $('contribution').textContent = `${money.format(c.total)} in total`;
  $('netLabel').textContent = `Net per order after ${c.refunds}% refunds & assumed GST`;
  $('net').textContent = money.format(c.net);
  $('fee').textContent = money.format(-c.fee);
  $('service').textContent = money.format(-c.delivery);
  $('margin').textContent = `${money.format(c.margin)} · ${(100*c.margin/c.net).toFixed(1)}%`;
  $('payback').textContent = c.breakEven === null ?
    'No break-even at this price and cost. I’d stop the campaign because each sale adds to the loss.' :
    `At this margin, I’d need at least ${count(c.breakEven)} orders a year to cover ${lakh(c.annualFloor / 100000)} in ongoing costs. ` +
    'That’s a minimum, not a sales target.';
}

function cash(plan, overrun) {
  const burn = plan / months * (100 + overrun) / 100;
  const funds = plan * (100 + buffer) / 100;
  return {burn, runway:funds / burn, balance:plan * (buffer - overrun) / 100};
}

function showCash(plan) {
  const overrun = Number($('overrun').value);
  const {burn, runway, balance} = cash(plan, overrun);
  $('increase').textContent = `${overrun}%`;
  $('burn').textContent = lakh(burn);
  $('runway').textContent = `${runway.toFixed(1)} months`;
  $('balance').textContent = balance === 0 ? 'No reserve left' :
    `${lakh(Math.abs(balance))} ${balance < 0 ? 'gap' : 'left'}`;
}

function download(budget, plan, results) {
  const rows = [
    ['Ritova Tutor planning scenarios 2026-12-25', 'INR unless marked', 'Estimates and targets'],
    ['Pass days',90], ['Assumed GST %',tax], ['Payment cost %',feeRate],
    ['Outreach',outreach], ['Staff time',labour], ['Per trial',sample],
    ['My estimated monthly cost for models and development (25 Dec 2026)',2000000],
    ['Core annual fixed costs after pilot',results.base.annualFloor],
    ['Input tokens per pass',600000], ['Output tokens per pass',120000],
    ['USD per million input',1], ['USD per million output',5], ['INR per USD',110],
    ['Support per pass included in delivery',60], [],
    ['Campaign', ...Object.keys(results)]
  ];
  const fields = {
    groups:'Groups', size:'Invites per group', reach:'Invites', start:'Trial %', trials:'Trials',
    convert:'Paid % of trials', paid:'First orders', price:'Price', billed:'Gross billed',
    refunds:'Refund %', net:'Net per order', fee:'Processing per order', delivery:'Delivery per order',
    margin:'Before acquisition per order', cost:'Acquisition spend', cac:'Acquisition per order',
    unit:'Contribution per order', total:'Campaign contribution', breakEven:'Annual break-even orders'
  };
  for (const [key, label] of Object.entries(fields)) {
    rows.push([label, ...Object.values(results).map(c => c[key] === null ? 'Not possible' : +c[key].toFixed(2))]);
  }
  rows.push([], ['Budget', 'INR lakh'], ...budget, ['Planned',plan], ['Reserve %',buffer],
    ['Reserve',plan * buffer / 100], ['Required',plan * (100 + buffer) / 100], ['Months',months],
    ['If all roles covered incl reserve',(plan - months * 2) * (100 + buffer) / 100],
    ['If both engineers extra incl reserve',(plan + months * 3) * (100 + buffer) / 100], [],
    ['Overspend %','Monthly burn lakh','Runway months','Month 18 balance lakh']);
  for (let i = 0; i <= 50; i += 5) {
    const {burn, runway, balance} = cash(plan, i);
    rows.push([i, burn.toFixed(3), runway.toFixed(2), balance.toFixed(3)]);
  }
  const csv = rows.map(row => row.map(v => `"${String(v).replaceAll('"','""')}"`).join(',')).join('\r\n');
  $('download').href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
}

export function initModel() {
  const items = Array.from(document.querySelectorAll('#budget details'));
  const budget = items.map(item =>
    [item.querySelector('summary').firstChild.textContent.trim(), Number(item.dataset.lakh)]);
  const plan = budget.reduce((sum, [, amount]) => sum + amount, 0);
  const recurring = items.filter(item => item.hasAttribute('data-recurring'))
    .reduce((sum, item) => sum + Number(item.dataset.lakh), 0);
  const annualFloor = recurring * 100000 * 12 / months;
  const results = Object.fromEntries(Object.entries(cases).map(([name, c]) => [name, campaign(c, annualFloor)]));
  $('scenario').onchange = () => showCampaign(results[$('scenario').value]);
  $('overrun').oninput = () => showCash(plan);
  showCampaign(results[$('scenario').value]);
  showCash(plan);
  download(budget, plan, results);
  $('print').onclick = () => window.print();
  let collapsed = [];
  window.addEventListener('beforeprint', () => {
    collapsed = Array.from(document.querySelectorAll('main details:not([open], [data-player] details)'));
    collapsed.forEach(item => item.open = true);
  });
  window.addEventListener('afterprint', () => collapsed.forEach(item => item.open = false));
}
