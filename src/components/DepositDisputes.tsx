import { Badge, DemoForm, Empty, Field } from '@/components/TenantUI';
import { id, rupees, text, type Case, type Deduction, type Dispute } from '@/lib/tenanttrust';

export type UpdateCase = (change: (current: Case) => Case, message: string) => boolean;

export function RaiseDispute({ deduction, update }: { deduction: Deduction; update: UpdateCase }) {
  return <details className="mt-3 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2">
    <summary className="cursor-pointer text-sm font-bold text-blue-800">Dispute this deduction</summary>
    <div className="mt-3"><DemoForm columns={false} submitLabel="Submit dispute" onSubmit={data => {
      const reason = text(data, 'reason');
      const amount = Number(text(data, 'amount'));
      if (!Number.isInteger(amount) || amount < 1 || amount > deduction.amount) throw new Error('Enter the amount you dispute, up to the proposed deduction.');
      if (reason.length < 5) throw new Error('Explain why you disagree with this deduction.');
      return update(current => {
        if (current.disputes.some(d => d.deduction === deduction.id)) throw new Error('A dispute already exists for this deduction.');
        return { ...current, disputes: [...current.disputes, { id: id(), deduction: deduction.id, amount, reason, status: 'Submitted' }] };
      }, `Dispute submitted for ${rupees(amount)}.`);
    }}>
      <Field title="Disputed amount (₹)"><input name="amount" required type="number" min={1} max={deduction.amount} step={1} defaultValue={deduction.amount}/></Field>
      <Field title="Why do you disagree?"><textarea name="reason" required minLength={5} maxLength={600}/></Field>
    </DemoForm></div>
  </details>;
}

const stages: Dispute['status'][] = ['Submitted', 'Under Review', 'Resolved'];
export function DepositDisputes({ item, landlord, update }: { item: Case; landlord: boolean; update: UpdateCase }) {
  return <section className="card"><h2 className="mb-3">Dispute progress</h2>
    {item.disputes.length ? <div className="grid gap-3 xl:grid-cols-2">{item.disputes.map(d => {
      const deduction = item.deductions.find(x => x.id === d.deduction);
      if (!deduction) return null;
      const step = stages.indexOf(d.status);
      const undisputed = deduction.amount - d.amount;
      return <article key={d.id} className="entry rounded-xl border p-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-2"><h3>{deduction.description}</h3><Badge status={d.status}/></div>
        <p className="muted mt-2">Proposed: <b>{rupees(deduction.amount)}</b> <span aria-hidden="true">·</span> Disputed: <b>{rupees(d.amount)}</b></p>
        <p className="mt-2 whitespace-pre-wrap">{d.reason}</p>
        <ol className="my-4 grid grid-cols-3 gap-2 text-xs font-bold" aria-label="Dispute progress">{stages.map((stage, index) => <li key={stage} aria-current={stage === d.status ? 'step' : undefined} className={`border-t-2 pt-2 ${index <= step ? 'border-blue-600 text-blue-800' : 'muted'}`}>{index + 1}. {stage}</li>)}</ol>
        {d.status === 'Resolved' && <p className="mb-2 font-bold text-teal-800">Final deduction: {rupees(d.finalDeduction ?? deduction.amount)}</p>}
        {d.response && <p className="mb-3 whitespace-pre-wrap rounded-lg bg-blue-50 p-3"><b>Landlord resolution:</b> {d.response}</p>}
        {landlord && d.status === 'Submitted' && <button type="button" className="btn btn-primary" onClick={() => update(current => ({ ...current, disputes: current.disputes.map(x => x.id === d.id && x.status === 'Submitted' ? { ...x, status: 'Under Review' } : x) }), 'Dispute moved to Under Review.')}>Start review</button>}
        {landlord && d.status === 'Under Review' && <DemoForm columns={false} submitLabel="Resolve dispute" onSubmit={data => {
          const response = text(data, 'response');
          const raw = text(data, 'finalDeduction');
          const finalDeduction = Number(raw);
          if (!raw || !Number.isInteger(finalDeduction) || finalDeduction < undisputed || finalDeduction > deduction.amount) throw new Error(`Enter a final deduction between ${rupees(undisputed)} and ${rupees(deduction.amount)}.`);
          if (response.length < 5) throw new Error('Explain how you resolved the dispute.');
          return update(current => {
            if (!current.disputes.some(x => x.id === d.id && x.status === 'Under Review')) throw new Error('This dispute is no longer under review.');
            return { ...current, disputes: current.disputes.map(x => x.id === d.id ? { ...x, status: 'Resolved', response, finalDeduction } : x) };
          }, 'Dispute resolved. Refund total updated.');
        }}>
          <Field title="Final deduction (₹)"><input name="finalDeduction" type="number" required min={undisputed} max={deduction.amount} step={1} defaultValue={deduction.amount}/><span className="muted text-xs font-normal">Keep, reduce, or waive the disputed part. The undisputed part is {rupees(undisputed)}.</span></Field>
          <Field title="Resolution notes"><textarea name="response" required minLength={5} maxLength={600}/></Field>
        </DemoForm>}
      </article>;
    })}</div> : <Empty>No disputes yet. Tenants can dispute individual deductions above.</Empty>}
  </section>;
}
