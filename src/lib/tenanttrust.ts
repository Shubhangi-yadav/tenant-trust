export type Role = 'tenant' | 'landlord';
export type Decision = 'Pending' | 'Verified' | 'Rejected';
export type Account = { id: string; role: Role; name: string; email: string; phone: string; rent?: number };
export type Attachment = { name: string; data: string };
export type Rental = { id: string; tenant: string; address: string; landlord: string; email: string; rent: number; start: string; end: string; status: Decision; files: Attachment[] };
export type Payment = { id: string; tenant: string; month: string; amount: number; onTime: boolean };
export type Request = { id: string; tenant: string; email: string; rent: number; suggested: number; score: number; status: 'Pending' | 'Approved' | 'Rejected' };
export type Evidence = { id: string; phase: 'Move-in' | 'Move-out'; notes: string; author: string; files: Attachment[] };
export type Deduction = { id: string; description: string; amount: number; author: string; reason: string; files: Attachment[] };
export type Dispute = { id: string; deduction: string; reason: string; amount: number; status: 'Submitted' | 'Under Review' | 'Resolved'; response?: string; finalDeduction?: number };
export type Case = { id: string; tenant: string; email: string; property: string; amount: number; savedRefund?: number; evidence: Evidence[]; deductions: Deduction[]; disputes: Dispute[] };
export type Notice = { id: string; tenant: string; text: string; date: string };
export type Store = { accounts: Account[]; rentals: Rental[]; payments: Payment[]; requests: Request[]; cases: Case[]; notices: Notice[]; scores?: Record<string, number> };
export const demoPassword = 'TenantTrust123';
export const demos: Record<Role, Account> = {
  tenant: { id: '1845a800-1fa0-4b96-bd70-b9096fa00001', name: 'Aarav Sharma', email: 'aarav@tenanttrust.demo', phone: '9000001234', role: 'tenant', rent: 24000 },
  landlord: { id: '1845a800-1fa0-4b96-bd70-b9096fa00002', name: 'Meera Iyer', email: 'meera@tenanttrust.demo', phone: '9000005678', role: 'landlord' },
};
export const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
export const rupees = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
export const monthLabel = (month: string) => new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
export const currentMonth = () => new Date().toISOString().slice(0, 7);
export function depositCaseTotals(item: Case) {
  const proposed = item.deductions.reduce((total, d) => total + d.amount, 0);
  const disputed = item.disputes.reduce((total, d) => total + d.amount, 0);
  const pending = item.disputes.filter(d => d.status !== 'Resolved').length;
  const applied = item.deductions.reduce((total, deduction) => {
    const dispute = item.disputes.find(d => d.deduction === deduction.id && d.status === 'Resolved');
    return total + (dispute?.finalDeduction ?? deduction.amount);
  }, 0);
  return { proposed, disputed, pending, applied, refundable: item.savedRefund ?? item.amount - applied };
}
export function scoreParts(store: Store, tenant: string) {
  const payments = store.payments.filter(p => p.tenant === tenant);
  const onTime = payments.filter(p => p.onTime).length;
  const verified = store.rentals.filter(r => r.tenant === tenant && r.status === 'Verified');
  const index = (value: string) => { const [y, m] = value.split('-').map(Number); return y * 12 + m; };
  const months = new Set<number>();
  verified.forEach(r => { for (let m = index(r.start); m <= index(r.end) && months.size < 24; m++) months.add(m); });
  const open = store.cases.filter(c => c.tenant === tenant).flatMap(c => c.disputes).filter(d => d.status !== 'Resolved').length;
  const hasHistory = payments.length > 0 || verified.length > 0;
  return [
    { name: 'Rent payment punctuality', max: 40, value: payments.length ? Math.round(40 * onTime / payments.length) : 0,
      detail: `${onTime} of ${payments.length} logged payments on time. Points are proportional to that share.`, tip: 'Log your rent payments and aim to pay on time.' },
    { name: 'Verified rental history', max: 30, value: Math.min(30, verified.length * 15),
      detail: `${verified.length} verified ${verified.length === 1 ? 'record' : 'records'}. Each earns 15 points, up to 30.`, tip: 'Ask previous landlords to verify your rental records.' },
    { name: 'Rental duration', max: 20, value: Math.round(months.size * 20 / 24),
      detail: `${months.size} of 24 eligible months counted. Only verified months count, and overlaps count once.`, tip: 'Add proof of longer tenancies.' },
    { name: 'Dispute history', max: 10, value: hasHistory ? Math.max(0, 10 - open * 4) : 0,
      detail: `${open} unresolved ${open === 1 ? 'dispute' : 'disputes'}. With payment or verified rental history, start at 10 and subtract 4 per unresolved dispute (minimum 0).`, tip: 'Keep condition records and follow up on unresolved disputes. This rule does not assign fault.' },
  ];
}
export const trust = (store: Store, tenant: string) => store.scores?.[tenant] ?? scoreParts(store, tenant).reduce((total, part) => total + part.value, 0);

export const depositTiers = [
  { min: 80, max: 100, months: 1 },
  { min: 60, max: 79, months: 2 },
  { min: 40, max: 59, months: 3 },
  { min: 0, max: 39, months: 4 },
];
export const benchmarkMonths = 4;
export function depositEstimate(rent: number, score: number) {
  const months = depositTiers.find(tier => score >= tier.min)?.months ?? benchmarkMonths;
  const benchmark = rent * benchmarkMonths;
  const suggested = rent * months;
  const savings = benchmark - suggested;
  const savingsPercent = (benchmarkMonths - months) / benchmarkMonths * 100;
  return { months, benchmark, suggested, savings, savingsPercent };
}

export const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();
export const photoTypes = 'image/png,image/jpeg,image/webp';
export const accept = `application/pdf,${photoTypes}`;
export async function attachments(data: FormData, name: string, photoOnly = false): Promise<Attachment[]> {
  const files = data.getAll(name).filter((file): file is File => file instanceof File && file.size > 0);
  if (files.length > 3) throw new Error('Choose no more than three files per entry.');
  return Promise.all(files.map(async file => {
    if (file.size > 512 * 1024) throw new Error('Each file must be 512 KB or smaller.');
    if (!(photoOnly ? photoTypes : accept).split(',').includes(file.type)) throw new Error(photoOnly ? 'Choose PNG, JPG or WebP photographs.' : 'Attach a PDF, PNG, JPG or WebP file.');
    const encoded = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('The attachment could not be read.')); reader.readAsDataURL(file); });
    return { name: file.name, data: encoded };
  }));
}
export async function attachment(data: FormData, name: string): Promise<Attachment | undefined> {
  return (await attachments(data, name))[0];
}
export type Save = (action: string, body: Record<string, unknown>, message: string) => Promise<boolean>;
