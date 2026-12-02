import { useState } from 'react';
import { Camera, ClipboardList, IndianRupee, Plus, ShieldCheck } from 'lucide-react';
import { Badge, DemoForm, Empty, Field, Files, PageHead } from '@/components/TenantUI';
import { DepositDisputes, RaiseDispute, type UpdateCase } from '@/components/DepositDisputes';
import { accept, attachments, demos, depositCaseTotals, id, notify, photoTypes, rupees, text, type Attachment, type Case } from '@/lib/tenanttrust';
import type { WorkspaceProps } from './Tenant';

function EvidenceFiles({ files }: { files: Attachment[] }) {
  const photos = files.filter(file => /^data:image\/(png|jpeg|webp);base64,/.test(file.data));
  return <>{photos.length > 0 && <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{photos.map((file, index) => <a key={index} href={file.data} download={file.name} aria-label={`Download ${file.name}`}><img src={file.data} alt={file.name} loading="lazy" className="aspect-[4/3] w-full rounded-lg border bg-blue-50 object-contain"/></a>)}</div>}<Files files={files}/></>;
}

function PropertyCondition({ item, name, update }: { item: Case; name: string; update: UpdateCase }) {
  return <section className="card"><h2 className="mb-3 flex items-center gap-2"><Camera size={19}/> Property condition</h2>
    <div className="space-y-4">{(['Move-in', 'Move-out'] as const).map(phase => {
      const entries = item.evidence.filter(e => e.phase === phase);
      return <div key={phase}><h3 className="mb-2 text-sm">{phase}</h3>{entries.length ? <ul className="space-y-2">{entries.map(e => <li className="entry rounded-xl border p-3 text-sm" key={e.id}><b>{e.author}</b><p className="mt-1 whitespace-pre-wrap">{e.notes}</p><EvidenceFiles files={e.files}/></li>)}</ul> : <Empty>No {phase.toLowerCase()} records yet.</Empty>}</div>;
    })}</div>
    <h3 className="mb-3 mt-5">Add a condition record</h3>
    <DemoForm submitLabel="Save condition record" onSubmit={async data => {
      const notes = text(data, 'notes');
      if (notes.length < 5) throw new Error('Add a short description of the property condition.');
      const files = await attachments(data, 'photos', true);
      const phase = text(data, 'phase') === 'Move-out' ? 'Move-out' : 'Move-in';
      return update(current => ({ ...current, evidence: [...current.evidence, { id: id(), phase, notes, author: name, files }] }), `${phase} condition record saved.`);
    }}>
      <Field title="Inspection stage"><select name="phase"><option>Move-in</option><option>Move-out</option></select></Field>
      <Field title="Condition photographs (optional)"><input name="photos" type="file" accept={photoTypes} multiple/><span className="muted text-xs font-normal">Up to 3 JPG, PNG or WebP files, 512 KB each.</span></Field>
      <div className="sm:col-span-2"><Field title="Condition notes"><textarea name="notes" required minLength={5} maxLength={600}/></Field></div>
    </DemoForm>
  </section>;
}

function Deductions({ item, landlord, name, update }: { item: Case; landlord: boolean; name: string; update: UpdateCase }) {
  const remaining = item.amount - depositCaseTotals(item).proposed;
  return <section className="card"><h2 className="mb-3 flex items-center gap-2"><ClipboardList size={19}/> Landlord deductions</h2>
    {item.deductions.length ? <ul className="space-y-3">{item.deductions.map(d => {
      const dispute = item.disputes.find(x => x.deduction === d.id);
      return <li className="entry rounded-xl border p-4 text-sm" key={d.id}>
        <div className="flex flex-wrap items-start justify-between gap-2"><h3>{d.description}</h3><b>{rupees(d.amount)} proposed</b></div>
        {d.reason && <p className="mt-2 whitespace-pre-wrap"><b>Reason:</b> {d.reason}</p>}
        <p className="muted mt-1 text-xs">Recorded by {d.author}</p>
        <EvidenceFiles files={d.files}/>
        {dispute ? <div className="mt-3 flex flex-wrap items-center gap-2"><Badge status={dispute.status}/><span>{rupees(dispute.amount)} disputed</span></div> : !landlord && d.amount > 0 && <RaiseDispute deduction={d} update={update}/>}
      </li>;
    })}</ul> : <Empty>No deductions have been proposed.</Empty>}
    {landlord && (remaining > 0 ? <><h3 className="mb-3 mt-5">Propose a deduction</h3>
      <DemoForm submitLabel="Submit proposed deduction" onSubmit={async data => {
        const description = text(data, 'description');
        const reason = text(data, 'reason');
        const amount = Number(text(data, 'amount'));
        if (description.length < 4 || reason.length < 5) throw new Error('Provide a title and explain the reason for the deduction.');
        if (!Number.isInteger(amount) || amount < 1) throw new Error('Enter a positive whole rupee amount.');
        const files = await attachments(data, 'evidence');
        return update(current => {
          if (amount > current.amount - depositCaseTotals(current).proposed) throw new Error('Total proposed deductions cannot exceed the original deposit.');
          return { ...current, deductions: [...current.deductions, { id: id(), description, reason, amount, author: name, files }] };
        }, `Deduction of ${rupees(amount)} proposed.`);
      }}>
        <Field title="Deduction title"><input name="description" required minLength={4} maxLength={150} placeholder="e.g. Living room repainting"/></Field>
        <Field title="Proposed deduction (₹)"><input name="amount" required type="number" min={1} max={remaining} step={1}/></Field>
        <div className="sm:col-span-2"><Field title="Reason for this deduction"><textarea name="reason" required minLength={5} maxLength={600}/></Field></div>
        <div className="sm:col-span-2"><Field title="Supporting evidence (optional)"><input name="evidence" type="file" accept={accept} multiple/><span className="muted text-xs font-normal">Attach up to 3 PDFs or photos, 512 KB each.</span></Field></div>
      </DemoForm></> : <p className="muted mt-4 text-sm">Proposed deductions have reached the original deposit amount.</p>)}
  </section>;
}

function CaseDetails({ item, account, store, save }: WorkspaceProps & { item: Case }) {
  const landlord = account.role === 'landlord';
  const update: UpdateCase = (change, message) => save(s => {
    if (!s.cases.some(c => c.id === item.id)) throw new Error('This deposit case is no longer available.');
    return notify({ ...s, cases: s.cases.map(c => c.id === item.id ? change(c) : c) }, item.tenant, message);
  }, message);
  const { proposed, disputed, pending, applied, refundable } = depositCaseTotals(item);
  return <article className="space-y-4">
    <section className="card relative overflow-hidden">
      <img src="/deposit-safe.svg" alt="" className="pointer-events-none absolute right-3 top-1 hidden w-40 opacity-80 sm:block"/>
      <div className="relative z-[1] sm:pr-36"><div className="icon-box teal mb-2"><ShieldCheck size={23}/></div><h2 className="entry">{item.property}</h2><p className="muted entry mt-1 text-sm">{landlord ? `Tenant: ${store.accounts.find(a => a.id === item.tenant)?.name ?? 'Tenant'}` : `Landlord: ${store.accounts.find(a => a.email === item.email)?.name ?? item.email}`}</p><div className="mt-2"><Badge status="Simulated protection"/></div></div>
      <dl className="relative mt-4 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4" aria-live="polite">{[
        { title: 'Original deposit', value: rupees(item.amount) },
        { title: 'Proposed deductions', value: rupees(proposed) },
        { title: 'Disputed amount', value: rupees(disputed) },
        { title: 'Final refundable amount', value: pending ? 'Pending' : rupees(refundable), highlight: true },
      ].map(metric => <div key={metric.title} className={`min-w-0 rounded-xl p-3 ${metric.highlight ? 'bg-teal-50 text-teal-900' : 'bg-blue-50/70'}`}><dt className="text-xs font-bold">{metric.title}</dt><dd className="mt-1 break-words"><span className="block text-lg font-extrabold sm:text-xl">{metric.value}</span>{metric.highlight && <span className="mt-1 block text-xs">{pending ? `${rupees(refundable)} estimated at current deductions` : 'Simulated · no money transferred'}</span>}</dd></div>)}</dl>
      <p className="muted mt-3 flex items-start gap-1.5 text-xs leading-5"><IndianRupee size={14} className="mt-0.5 shrink-0"/>{pending ? 'Final refund available once all disputes are resolved. The estimate uses proposed charges for disputes still open.' : `Original deposit minus ${rupees(applied)} in deductions, based on the current case records.`}</p>
    </section>
    <div className="grid items-start gap-4 xl:grid-cols-2"><PropertyCondition item={item} name={account.name} update={update}/><Deductions item={item} landlord={landlord} name={account.name} update={update}/></div>
    <DepositDisputes item={item} landlord={landlord} update={update}/>
  </article>;
}

export default function DepositSafe(props: WorkspaceProps) {
  const { account, store, save } = props;
  const [selected, setSelected] = useState('');
  const [adding, setAdding] = useState(false);
  const tenant = account.role === 'tenant';
  const cases = store.cases.filter(c => tenant ? c.tenant === account.id : c.email === account.email);
  const item = cases.find(c => c.id === selected) ?? cases[0];
  return <>
    <PageHead title="DepositSafe" subtitle="Record deposits, document property condition, and resolve deductions. No funds are held or transferred." action={tenant && cases.length > 0 && <button type="button" className={`btn ${adding ? 'btn-outline' : 'btn-primary'}`} onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : <><Plus size={16}/> Record a deposit</>}</button>}/>
    {tenant && (adding || !cases.length) && <section className="card mb-4"><h2 className="mb-4">Record a security deposit</h2><DemoForm submitLabel="Save simulated deposit" onSubmit={data => {
      const property = text(data, 'property');
      const email = text(data, 'email').toLowerCase();
      const amount = Number(text(data, 'amount'));
      if (property.length < 8) throw new Error('Enter the full property address.');
      if (!store.accounts.some(a => a.role === 'landlord' && a.email === email)) throw new Error('Enter a registered landlord demo email.');
      if (!Number.isInteger(amount) || amount < 1 || amount > 10000000) throw new Error('Enter a valid whole rupee deposit amount.');
      const deposit: Case = { id: id(), tenant: account.id, email, property, amount, evidence: [], deductions: [], disputes: [] };
      const saved = save(s => notify({ ...s, cases: [...s.cases, deposit] }, account.id, 'DepositSafe case created.'), 'Simulated deposit recorded.');
      if (saved) { setSelected(deposit.id); setAdding(false); }
      return saved;
    }}><Field title="Property address"><input name="property" minLength={8} maxLength={160} required/></Field><Field title="Landlord demo email"><input name="email" type="email" required placeholder={demos.landlord.email} defaultValue={account.id === demos.tenant.id ? demos.landlord.email : undefined}/></Field><Field title="Original security deposit (₹)"><input name="amount" type="number" min={1} max={10000000} step={1} required/></Field></DemoForm></section>}
    {cases.length > 1 && item && <div className="mb-4 max-w-lg"><Field title="Deposit case"><select value={item.id} onChange={e => setSelected(e.target.value)}>{cases.map(c => <option key={c.id} value={c.id}>{c.property} · {rupees(c.amount)}</option>)}</select></Field></div>}
    {item ? <CaseDetails key={item.id} item={item} {...props}/> : !tenant && <Empty>No DepositSafe cases are assigned to this landlord.</Empty>}
  </>;
}
