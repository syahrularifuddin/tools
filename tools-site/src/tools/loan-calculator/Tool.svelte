<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import type DataTableT from '../../components/DataTable.svelte';
  import Chart from '../../components/Chart.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtPercent, fmtInt, locale } from '../../lib/num';
  import { fmtMoney, currencySymbol, currencyDigits, roundTo } from '../../lib/money';
  import { amortize, mortgage, validate, validateMortgage, paymentDate, isIsoDate, type Freq, type LoanResult, type MortgageResult } from './logic';

  // `preset` set = emi-calculator ('emi') or mortgage-calculator ('mortgage').
  let { slug, preset = '' }: { slug: string; preset?: '' | 'emi' | 'mortgage' } = $props();
  const emi = preset === 'emi';
  const mort = preset === 'mortgage';

  const s = toolState(slug, {
    amount: '100000000', rate: mort ? '8' : '10', term: emi ? '60' : mort ? '20' : '5', termUnit: emi ? 'months' : 'years',
    freq: 'monthly', extra: '0', start: '',
    price: '1000000000', down: '20', downMode: 'pct', tax: '0', insurance: '0', pmi: '0', hoa: '0',
  });
  let view = $state('chart');
  let detail = $state('year');
  // The schedule (table, CSV export) sits behind a tab, so its code loads when that tab opens.
  let DataTable = $state.raw<typeof DataTableT | null>(null);
  $effect(() => { if (view === 'table' && !DataTable) void import('../../components/DataTable.svelte').then((m) => (DataTable = m.default)); });

  const cur = currencySymbol();
  const digits = currencyDigits();
  const money = (n: number) => fmtMoney(n);
  const short = (n: number) => fmtMoney(n, { compact: true });

  const freq = $derived((emi || mort ? 'monthly' : s.freq) as Freq);
  const months = $derived(parseNum(s.term) * (s.termUnit === 'months' ? 1 : 12));
  const loanIn = $derived({ amount: parseNum(s.amount), rate: parseNum(s.rate) / 100, months, freq, extra: emi ? 0 : parseNum(s.extra), digits });
  const mortIn = $derived({
    price: parseNum(s.price), down: parseNum(s.down) / (s.downMode === 'pct' ? 100 : 1), downIsPct: s.downMode === 'pct',
    rate: loanIn.rate, months, taxYear: parseNum(s.tax), insuranceYear: parseNum(s.insurance), pmiRate: parseNum(s.pmi) / 100,
    hoaMonth: parseNum(s.hoa), extra: loanIn.extra, digits,
  });
  const error = $derived(mort ? validateMortgage(mortIn) : validate(loanIn));
  const m = $derived(!error && mort ? mortgage(mortIn) : null);
  const r: LoanResult | null = $derived(error ? null : (m ?? amortize(loanIn)));
  // What the same loan costs without extra payments, to show the saving.
  const plain = $derived(r && loanIn.extra > 0 ? amortize({ ...loanIn, amount: m ? m.loan : loanIn.amount, extra: 0 }) : null);

  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const start = $derived(isIsoDate(s.start) ? s.start : today());
  const dateFmt = new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' });
  const showDate = (iso: string) => dateFmt.format(new Date(iso));
  const payoff = $derived(r ? showDate(paymentDate(start, freq, r.periods)) : '');

  const freqWord: Record<Freq, string> = { monthly: 'Monthly', biweekly: 'Biweekly', weekly: 'Weekly' };
  const perWord: Record<Freq, string> = { monthly: 'month', biweekly: '2 weeks', weekly: 'week' };
  const span = (n: number, ppy: number) => {
    const y = Math.floor(n / ppy), rest = n - y * ppy;
    if (ppy !== 12) return `${fmtInt(n)} payments (${(n / ppy).toLocaleString(locale(), { maximumFractionDigits: 1 })} years)`;
    return [y ? `${y} year${y === 1 ? '' : 's'}` : '', rest ? `${rest} month${rest === 1 ? '' : 's'}` : ''].filter(Boolean).join(' ');
  };

  const columns = $derived([
    { key: detail === 'year' ? 'year' : 'n', label: detail === 'year' ? 'Year' : 'No.' },
    ...(detail === 'year' ? [] : [{ key: 'date', label: 'Date' }]),
    { key: 'payment', label: 'Payment', align: 'right' as const },
    { key: 'principal', label: 'Principal', align: 'right' as const },
    { key: 'interest', label: 'Interest', align: 'right' as const },
    { key: 'balance', label: 'Balance', align: 'right' as const },
  ]);
  const tableRaw = $derived.by(() => {
    if (!r || view !== 'table') return [];
    if (detail === 'year') return r.years.map((x) => ({ ...x }));
    return r.rows.map((x) => ({ ...x, date: paymentDate(start, freq, x.n) }));
  });
  // Every payment is shown one year at a time (formatting thousands of rows on each keystroke stutters); CSV has them all.
  let page = $state('1');
  $effect(() => { if (r && Number(page) > r.years.length) page = '1'; });
  const shownRaw = $derived(detail === 'year' || !r ? tableRaw : tableRaw.filter((x) => 'n' in x && Math.ceil(x.n / r.perYear) === Number(page)));
  const tableRows = $derived(shownRaw.map((x) => ({
    ...x, date: 'date' in x ? showDate(x.date as string) : '',
    payment: money(x.payment), principal: money(x.principal), interest: money(x.interest), balance: money(x.balance),
  })));
  const csvRows = $derived(tableRaw.map((x) => ({ ...x, payment: roundTo(x.payment, digits), principal: roundTo(x.principal, digits), interest: roundTo(x.interest, digits), balance: roundTo(x.balance, digits) })));

  const principalTotal = $derived(r ? r.totalPaid - r.totalInterest : 0);
  const share = $derived(r && r.totalPaid > 0 ? principalTotal / r.totalPaid : 1);
  const mt = $derived(m as MortgageResult | null);
  const mortgageSub = $derived.by(() => {
    if (!mt) return '';
    const parts = [
      mt.tax && `tax ${money(mt.tax)}`, mt.insurance && `insurance ${money(mt.insurance)}`, mt.pmi && `PMI ${money(mt.pmi)}`,
      mt.hoa && `fees ${money(mt.hoa)}`, loanIn.extra > 0 && `extra ${money(loanIn.extra)}`,
    ].filter(Boolean);
    return parts.length ? `Principal & interest ${money(mt.payment)} + ${parts.join(' + ')}` : 'Principal and interest only';
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    {#if mort}
      <NumberInput label="Home price" bind:value={s.price} prefix={cur} min={0} />
      <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
        <NumberInput label="Down payment" bind:value={s.down} min={0} prefix={s.downMode === 'pct' ? '' : cur} suffix={s.downMode === 'pct' ? '%' : ''} />
        <Segmented label="Down payment as" hideLabel bind:value={s.downMode} options={[{ value: 'pct', label: '%' }, { value: 'amount', label: 'Amount' }]} />
      </div>
    {:else}
      <NumberInput label="Loan amount" bind:value={s.amount} prefix={cur} min={0} />
    {/if}
    <NumberInput label={emi ? 'Interest rate (p.a.)' : 'Annual interest rate'} bind:value={s.rate} suffix="%" min={0} max={100} />
    <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
      <NumberInput label={emi ? 'Loan tenure' : 'Loan term'} bind:value={s.term} min={0} />
      <Segmented label={emi ? 'Tenure unit' : 'Term unit'} hideLabel bind:value={s.termUnit} options={[{ value: 'years', label: 'Years' }, { value: 'months', label: 'Months' }]} />
    </div>
    {#if !emi && !mort}
      <Select label="Payment frequency" bind:value={s.freq} options={[
        { value: 'monthly', label: 'Monthly (12 a year)' }, { value: 'biweekly', label: 'Every 2 weeks (26 a year)' }, { value: 'weekly', label: 'Weekly (52 a year)' },
      ]} />
    {/if}
    {#if mort}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Property tax per year" bind:value={s.tax} prefix={cur} min={0} />
        <NumberInput label="Home insurance per year" bind:value={s.insurance} prefix={cur} min={0} />
        <NumberInput label="PMI per year" bind:value={s.pmi} suffix="%" min={0} hint="Of the loan, while LTV > 80 %" />
        <NumberInput label="HOA / fees per month" bind:value={s.hoa} prefix={cur} min={0} />
      </div>
    {/if}
    {#if !emi}
      <NumberInput label="Extra payment per {mort ? 'month' : 'period'}" bind:value={s.extra} prefix={cur} min={0} hint="Paid on top of every payment, straight off the principal" />
    {/if}
    <TextField label="Start date" type="date" bind:value={s.start} hint="Empty means today. The first payment is due one period later." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      {#if mt}
        <ResultCard label="Monthly payment" value={money(mt.monthlyTotal)} tone="primary" copy={String(roundTo(mt.monthlyTotal, digits))}
          sub={mortgageSub} />
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Loan amount" value={money(mt.loan)} sub="Down payment {money(mt.downAmount)}" />
          <ResultCard size="sm" label="Loan-to-value" value={fmtPercent(mt.ltv, 1)} sub={mt.ltv > 0.8 ? 'Above 80 %: lenders often require PMI' : 'At or below 80 %'} />
          <ResultCard size="sm" label="Total interest" value={money(mt.totalInterest)} />
          <ResultCard size="sm" label="Payoff date" value={payoff} sub={span(mt.periods, 12)} />
        </div>
        <ResultCard size="sm" label="Total cost of the loan" value={money(mt.totalCost)}
          sub="Principal, interest{mt.tax || mt.insurance || mt.hoa ? ', tax, insurance and fees' : ''}{mt.pmiMonths ? `, PMI for ${span(mt.pmiMonths, 12)} (${money(mt.totalPmi)})` : ''}; down payment not included" />
      {:else}
        <ResultCard label={emi ? 'EMI' : `${freqWord[freq]} payment`} value={money(r.payment)} tone="primary" copy={String(roundTo(r.payment, digits))}
          sub="{emi ? 'Every month' : `Every ${perWord[freq]}`} for {span(r.scheduled, r.perYear)}{Math.abs(r.lastPayment - r.payment - loanIn.extra) >= 10 ** -digits / 2 ? ` · final payment ${money(r.lastPayment)}` : ''}" />
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Total interest" value={money(r.totalInterest)} />
          <ResultCard size="sm" label={emi ? 'Total amount payable' : 'Total paid'} value={money(r.totalPaid)} />
          <ResultCard size="sm" label="Payoff date" value={payoff} sub={r.periods !== r.scheduled ? `After ${span(r.periods, r.perYear)}` : ''} />
          <ResultCard size="sm" label="Principal" value={money(principalTotal)} />
        </div>
      {/if}
      {#if plain}
        <p class="text-[13px] text-fg-2">With the extra payment you finish {fmtInt(plain.periods - r.periods)} payments early and save {money(plain.totalInterest - r.totalInterest)} in interest.</p>
      {/if}
      {#if emi}
        <div class="card p-4 grid gap-2">
          <p class="text-[13px] font-medium text-fg-2">Principal vs interest</p>
          <div class="flex h-3 rounded-full overflow-hidden bg-subtle" role="img" aria-label="Principal {fmtPercent(share, 1)}, interest {fmtPercent(1 - share, 1)} of the total payable">
            <div class="bg-primary" style:width="{share * 100}%"></div>
            <div style:width="{(1 - share) * 100}%" style:background="var(--color-chart-2)"></div>
          </div>
          <div class="flex flex-wrap justify-between gap-2 text-[13px]">
            <span class="flex items-center gap-2"><span class="h-2.5 w-2.5 rounded-sm bg-primary"></span>Principal {fmtPercent(share, 1)}</span>
            <span class="flex items-center gap-2"><span class="h-2.5 w-2.5 rounded-sm" style:background="var(--color-chart-2)"></span>Interest {fmtPercent(1 - share, 1)}</span>
          </div>
        </div>
      {/if}
      <div>
        <Tabs id="tabs" label="Breakdown" bind:value={view} options={[{ value: 'chart', label: 'Balance chart' }, { value: 'table', label: 'Amortisation schedule' }]} />
        <div class="pt-4 grid gap-3" role="tabpanel" id="tabs-panel" aria-labelledby="tabs-{view}">
          {#if view === 'chart'}
            <Chart label="Remaining balance and interest paid by year" yFormat={short}
              xLabels={['0', ...r.years.map((x) => String(x.year))]}
              series={[
                { label: 'Balance', values: [principalTotal, ...r.years.map((x) => x.balance)] },
                { label: 'Interest paid', values: r.years.reduce((acc, x) => [...acc, acc[acc.length - 1] + x.interest], [0]) },
              ]} />
          {:else}
            <div class="flex flex-wrap items-end gap-3">
              <Segmented label="Show" bind:value={detail} options={[{ value: 'year', label: 'By year' }, { value: 'all', label: 'Every payment' }]} />
              {#if detail === 'all' && r.years.length > 1}
                <Select label="Year" class="w-32" bind:value={page} options={r.years.map((y) => String(y.year))} />
              {/if}
            </div>
            {#if DataTable}<DataTable caption={detail === 'year' ? 'Amortisation schedule by year' : `Payments in year ${page} (CSV has every payment)`} filename="{slug}-schedule.csv" {columns} rows={tableRows} {csvRows} />{/if}
          {/if}
        </div>
      </div>
      <p class="text-[13px] text-fg-3">Fixed rate, interest charged each period on the remaining balance, amounts rounded to the currency's smallest unit; the last payment settles any rounding difference.</p>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
