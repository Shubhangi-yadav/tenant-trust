import { useState } from 'react';
import { ArrowRight, Bell, CalendarDays, IndianRupee, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, DemoForm, Empty, Field, Files, PageHead, ScoreRing } from '@/components/TenantUI';
import { accept, attachment, benchmarkMonths, currentMonth, demos, depositEstimate, depositTiers, id, monthLabel, notify, rupees, scoreParts, text, trust, type Account, type Attachment, type Save, type Store } from '@/lib/tenanttrust';

export type WorkspaceProps = { account: Account; store: Store; save: Save };
const tenantRoute = '/workspace/tenant';

export function TenantDashboard({ account, store, save }: WorkspaceProps) {
  const score = trust(store, account.id);
  const payments = store.payments.filter(p => p.tenant === account.id).sort((a,b) => b.month.localeCompare(a.month));
  const rent = account.rent ?? payments[0]?.amount ?? 0;
  const depositCases = store.cases.filter(c => c.tenant === account.id);
  const open = depositCases.flatMap(c => c.disputes).filter(d => d.status !== 'Resolved').length;
  const notices = store.notices.filter(n => n.tenant === account.id).slice(0, 5);
  return <><PageHead title={`Welcome, ${account.name.split(' ')[0]}`} subtitle="Track your rental credibility and deposit activity in one place." action={<Link className="btn btn-primary" to={`${tenantRoute}/history`}>Add rental record <ArrowRight size={16}/></Link>}/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><section className="card flex flex-col items-start"><h2>Trust Score</h2><ScoreRing score={score}/><Link className="text-link mt-auto" to={`${tenantRoute}/score`}>Score breakdown <ArrowRight size={15}/></Link></section><section className="card"><div className="icon-box blue mb-3"><IndianRupee size={21}/></div><h2>Monthly rent</h2><p className="mt-2 text-2xl font-extrabold">{rent ? rupees(rent) : 'Not set'}</p><a href="#rent-payments" className="text-link mt-3">Rent payments <ArrowRight size={15}/></a></section><section className="card"><div className="icon-box blue mb-3"><CalendarDays size={21}/></div><h2>Recommended deposit</h2><p className="mt-2 text-2xl font-extrabold">{rent ? rupees(depositEstimate(rent, score).suggested) : 'Not set'}</p><Link to={`${tenantRoute}/deposit`} className="text-link mt-3">Open calculator <ArrowRight size={15}/></Link></section><section className="card"><div className="icon-box teal mb-3"><ShieldCheck size={21}/></div><h2>DepositSafe</h2><div className="my-2"><Badge status={open ? `${open} active dispute${open === 1 ? '' : 's'}` : depositCases.length ? 'Simulated protection' : 'Not started'}/></div><Link to={`${tenantRoute}/safe`} className="text-link">Open DepositSafe <ArrowRight size={15}/></Link></section></div><div className="mt-4 grid items-start gap-4 xl:grid-cols-[1.5fr_1fr]"><section id="rent-payments" className="card"><h2 className="mb-3">Rental payments</h2>{payments.length ? <div className="mb-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="muted"><tr><th className="pb-2">Month</th><th className="pb-2">Amount</th><th className="pb-2">Status</th></tr></thead><tbody>{payments.map(p => <tr className="border-t" key={p.id}><td className="py-2">{monthLabel(p.month)}</td><td>{rupees(p.amount)}</td><td><Badge status={p.onTime ? 'On time' : 'Late'}/></td></tr>)}</tbody></table></div> : <Empty>No payments recorded yet.</Empty>}<h3 className="mb-3 mt-4">Log a rent payment</h3><DemoForm submitLabel="Save payment" onSubmit={data => {
    const month = text(data,'month'); const amount = Number(data.get('amount'));
    if (!month || month > currentMonth()) throw new Error('Choose a current or past month.');
    if (payments.some(p => p.month === month)) throw new Error('A payment already exists for this month.');
    return save(s => notify({ ...s, accounts: s.accounts.map(a => a.id === account.id && (!payments.length || month >= payments[0].month) ? { ...a, rent: amount } : a), payments: [...s.payments,{ id: id(), tenant: account.id, month, amount, onTime: text(data,'punctual') === 'yes' }] },account.id,`Rent payment logged for ${monthLabel(month)}.`),'Payment saved. Trust Score recalculated.');
  }}><Field title="Payment month"><input name="month" type="month" required max={currentMonth()}/></Field><Field title="Rent paid (₹)"><input name="amount" type="number" required min="1" max="10000000" defaultValue={rent || undefined}/></Field><Field title="Payment timing"><select name="punctual"><option value="yes">On time</option><option value="no">Late</option></select></Field></DemoForm></section><div className="grid gap-4"><section className="card"><h2 className="flex items-center gap-2"><UserRound size={19}/> Tenant profile</h2><p className="mt-3 font-bold">{account.name}</p><p className="muted entry text-sm">{account.email}</p><p className="muted text-sm">+91 {account.phone}</p></section><section className="card"><h2 className="mb-3 flex items-center gap-2"><Bell size={19}/> Recent notifications</h2>{notices.length ? <ul className="divide-y">{notices.map(n => <li key={n.id} className="py-2.5 text-sm">{n.text}<time className="muted mt-1 block text-xs" dateTime={n.date}>{new Date(`${n.date}T00:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</time></li>)}</ul> : <Empty>No updates yet.</Empty>}</section></div></div></>;
}

export function History({ account, store, save }: WorkspaceProps) {
  const records = store.rentals.filter(r => r.tenant === account.id).slice().reverse();
  return <><PageHead title="Rental history" subtitle="Build a portable rental record and ask previous landlords to verify it."/><div className="grid items-start gap-4 xl:grid-cols-[1.1fr_1fr]"><section className="card"><h2 className="mb-4">Add a rental record</h2><DemoForm submitLabel="Submit for verification" onSubmit={async data => {
    const address = text(data,'address'); const landlord = text(data,'landlord'); const email = text(data,'email').toLowerCase(); const start = text(data,'start'); const end = text(data,'end');
    if (address.length < 8 || landlord.length < 2) throw new Error('Enter a full property address and landlord name.');
    if (end < start || end > currentMonth()) throw new Error('The end month must be on or after the start month and not in the future.');
    if (email === account.email || store.accounts.some(a => a.email === email && a.role !== 'landlord')) throw new Error('Enter a landlord email, not a tenant email.');
    const files = (await Promise.all([attachment(data,'agreement'), attachment(data,'proof')])).filter((f): f is Attachment => Boolean(f));
    return save(s => notify({ ...s, rentals: [...s.rentals,{id: id(), tenant: account.id, address, landlord, email, start, end, rent: Number(data.get('rent')), status:'Pending', files}] },account.id,`Rental record submitted for ${address}.`),'Rental record submitted.');
  }}><div className="sm:col-span-2"><Field title="Property address"><input name="address" required maxLength={160} placeholder="Flat, building, locality, city"/></Field></div><Field title="Landlord name"><input name="landlord" required maxLength={80} placeholder="Meera Iyer"/></Field><Field title="Landlord email"><input name="email" type="email" required maxLength={120} placeholder={demos.landlord.email}/></Field><Field title="Start month"><input name="start" type="month" max={currentMonth()} required/></Field><Field title="End month"><input name="end" type="month" max={currentMonth()} required/></Field><Field title="Monthly rent (₹)"><input name="rent" type="number" min="1" max="10000000" required/></Field><div className="sm:col-span-2"><p className="muted text-xs">Optional fictional files, up to 512 KB each. PDF, PNG, JPG or WebP.</p></div><Field title="Rental agreement"><input name="agreement" type="file" accept={accept}/></Field><Field title="Rent payment proof"><input name="proof" type="file" accept={accept}/></Field></DemoForm></section><section className="card"><h2 className="mb-4">Submitted records</h2>{records.length ? <div className="space-y-3">{records.map(r => <article key={r.id} className="entry rounded-xl border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><h3>{r.address}</h3><Badge status={r.status}/></div><p className="muted mt-2 text-sm">{r.landlord} · {r.email}</p><p className="mt-2 text-sm">{monthLabel(r.start)} – {monthLabel(r.end)} · {rupees(r.rent)}/mo</p><Files files={r.files}/></article>)}</div> : <Empty>Add your first rental record to get started.</Empty>}</section></div></>;
}

export function TrustScore({ account, store }: WorkspaceProps) {
  const parts = scoreParts(store, account.id);
  const score = parts.reduce((total, part) => total + part.value, 0);
  return <>
    <PageHead title="Trust Score" subtitle="See how your demo rental records contribute to a score out of 100."/>
    <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
      <section className="card">
        <h2>Score breakdown</h2>
        <div className="mb-5 flex flex-wrap items-center gap-4" aria-live="polite">
          <ScoreRing score={score}/>
          <div><p className="font-bold">{score >= 80 ? 'Strong rental profile' : score >= 50 ? 'Developing rental profile' : 'Building rental history'}</p><p className="muted max-w-sm text-sm">Your score updates automatically when your logged payments, rental verifications, or dispute status change.</p></div>
        </div>
        <div className="space-y-5">{parts.map(p => <div key={p.name}>
          <div className="mb-1 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm font-semibold"><span>{p.name} <span className="muted ml-1 text-xs">({p.max}% weight)</span></span><span>{p.value}/{p.max} points</span></div>
          <div className="bar" role="progressbar" aria-label={p.name} aria-valuenow={p.value} aria-valuemax={p.max}><span style={{width: 100 * p.value / p.max + '%'}}/></div>
          <p className="muted mt-1.5 text-xs leading-5">{p.detail}</p>
        </div>)}</div>
      </section>
      <div className="grid gap-4">
        <aside className="card !border-blue-100 !bg-blue-50"><h2>About this score</h2><p className="muted mt-2 text-sm leading-6">The Trust Score methodology is illustrative and is not a validated credit scoring model. Component points are rounded to whole numbers and added together.</p></aside>
        <section className="card"><h2>How to improve your score</h2><ul className="muted mt-3 list-disc space-y-3 pl-5 text-sm leading-6">{parts.map(p => <li key={p.name}>{p.tip}</li>)}</ul><Link className="text-link mt-5" to={tenantRoute + '/deposit'}>Calculate a suggested deposit <ArrowRight size={16}/></Link></section>
      </div>
    </div>
  </>;
}

export function Deposit({ account, store, save }: WorkspaceProps) {
  const [rentInput, setRentInput] = useState<string>();
  const rent = rentInput ?? String(account.rent ?? '');
  const amount = Number(rent);
  const valid = Number.isInteger(amount) && amount > 0 && amount <= 10000000;
  const score = trust(store, account.id);
  const { months, benchmark, suggested, savings, savingsPercent } = depositEstimate(amount, score);
  const requests = store.requests.filter(r => r.tenant === account.id).slice().reverse();
  return <>
    <PageHead title="Security deposit calculator" subtitle="Compare your Trust Score recommendation with an illustrative four-month conventional deposit."/>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className="card">
        <h2 className="mb-4">Calculate a deposit</h2>
        <Field title="Monthly rent (₹)"><input type="number" min="1" max="10000000" step="1" value={rent} onChange={e => setRentInput(e.target.value)} placeholder="e.g. 24000" aria-invalid={Boolean(rent && !valid)} /></Field>
        {rent && !valid && <p className="mt-2 text-sm text-rose-700" role="alert">Enter a whole rupee amount between ₹1 and ₹1,00,00,000.</p>}
        <p className="muted mt-3 text-sm">Trust Score: <b>{score}/100</b> · Recommended deposit: <b>{months}×</b> monthly rent</p>
        <div aria-live="polite" aria-atomic="true">
          {valid && <div className="my-4 space-y-3 rounded-xl bg-[#f4f7ff] p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1"><span>Conventional deposit ({benchmarkMonths} months)</span><b>{rupees(benchmark)}</b></div>
            <div className="bar" aria-hidden="true"><span className="!bg-slate-400" style={{width:'100%'}}/></div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1"><span>Recommended deposit ({months} {months === 1 ? 'month' : 'months'})</span><b>{rupees(suggested)}</b></div>
            <div className="bar" aria-hidden="true"><span style={{width: months / benchmarkMonths * 100 + '%'}}/></div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-t pt-3 font-extrabold text-teal-800"><span>Potential savings</span><span>{rupees(savings)} ({savingsPercent}%)</span></div>
          </div>}
        </div>
        <p className="muted mt-3 text-sm leading-6">These rules and the four-month benchmark are illustrative, not legal limits or guaranteed savings. Actual deposits are subject to applicable rental laws and landlord agreement.</p>
      </section>
      <div className="grid gap-4">
        <section className="card">
          <h2 className="mb-3">Deposit rules by Trust Score</h2>
          <table className="w-full text-left text-sm">
            <thead className="muted"><tr><th scope="col" className="px-2 pb-2">Trust Score</th><th scope="col" className="px-2 pb-2">Recommended rent multiple</th></tr></thead>
            <tbody>{depositTiers.map(tier => <tr key={tier.min} className={months === tier.months ? 'bg-blue-50 font-bold text-blue-900' : 'border-t'}>
              <td className="rounded-l-lg px-2 py-2">{tier.min}–{tier.max}{months === tier.months && <span className="ml-2 text-xs">(your tier)</span>}</td>
              <td className="rounded-r-lg px-2 py-2">{tier.months} {tier.months === 1 ? 'month' : 'months'}</td>
            </tr>)}</tbody>
          </table>
        </section>
        <section className="card"><h2 className="mb-4">Send to a landlord</h2><DemoForm columns={false} submitLabel="Submit deposit request" onSubmit={data => {
          if (!valid) throw new Error('Enter a valid monthly rent in the calculator first.');
          const email = text(data,'email').toLowerCase();
          if (!store.accounts.some(a => a.email === email && a.role === 'landlord')) throw new Error('Use an email from a registered landlord demo account.');
          if (requests.some(r => r.email === email && r.status === 'Pending')) throw new Error('This landlord already has a pending request from you.');
          return save(s => notify({ ...s, requests: [...s.requests,{ id: id(), tenant: account.id, email, rent: amount, suggested, score, status: 'Pending' }] },account.id,'Deposit recommendation of ' + rupees(suggested) + ' submitted.'),'Deposit request submitted.');
        }}><Field title="Landlord demo email"><input name="email" type="email" required placeholder={demos.landlord.email} defaultValue={account.id === demos.tenant.id ? demos.landlord.email : ''}/></Field></DemoForm><h3 className="mb-3 mt-6">Request history</h3>{requests.length ? <ul className="divide-y">{requests.map(r => <li className="entry flex flex-wrap justify-between gap-2 py-3 text-sm" key={r.id}><div><b>{rupees(r.suggested)}</b><p className="muted">{r.email} · Score at request: {r.score}</p></div><Badge status={r.status}/></li>)}</ul> : <Empty>No deposit requests submitted.</Empty>}</section>
      </div>
    </div>
  </>;
}
