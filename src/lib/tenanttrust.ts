export type Role = 'tenant' | 'landlord';
export type Decision = 'Pending' | 'Verified' | 'Rejected';
export type Account = { id: string; role: Role; name: string; email: string; phone: string; credential?: string; rent?: number };
export type Attachment = { name: string; data: string };
export type Rental = { id: string; tenant: string; address: string; landlord: string; email: string; rent: number; start: string; end: string; status: Decision; files: Attachment[] };
export type Payment = { id: string; tenant: string; month: string; amount: number; onTime: boolean };
export type Request = { id: string; tenant: string; email: string; rent: number; suggested: number; score: number; status: 'Pending' | 'Approved' | 'Rejected' };
export type Evidence = { id: string; phase: 'Move-in' | 'Move-out'; notes: string; author: string; files: Attachment[] };
export type Deduction = { id: string; description: string; amount: number; author: string; reason: string; files: Attachment[] };
export type Dispute = { id: string; deduction: string; reason: string; amount: number; status: 'Submitted' | 'Under Review' | 'Resolved'; response?: string; finalDeduction?: number };
export type Case = { id: string; tenant: string; email: string; property: string; amount: number; evidence: Evidence[]; deductions: Deduction[]; disputes: Dispute[] };
export type Notice = { id: string; tenant: string; text: string; date: string };
export type Store = { accounts: Account[]; rentals: Rental[]; payments: Payment[]; requests: Request[]; cases: Case[]; notices: Notice[] };
export const demoPassword = 'TenantTrust123';
export const demos: Record<Role, Account> = {
  tenant: { id: 'aarav', name: 'Aarav Sharma', email: 'aarav@tenanttrust.demo', phone: '9000001234', role: 'tenant', rent: 24000 },
  landlord: { id: 'meera', name: 'Meera Iyer', email: 'meera@tenanttrust.demo', phone: '9000005678', role: 'landlord' },
};
export const key = 'tenanttrust.store.v1';
export const sessionKey = 'tenanttrust.session.v1';
export const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
export const rupees = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
export const monthLabel = (month: string) => new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
export const currentMonth = () => new Date().toISOString().slice(0, 7);
const landlord = demos.landlord;
const tenant = demos.tenant;
export function seed(): Store {
  const store: Store = {
    accounts: [tenant, landlord],
    rentals: [
      { id: 'r1', tenant: tenant.id, address: 'Flat 3B, Lakeview Residency, HSR Layout, Bengaluru', landlord: landlord.name, email: landlord.email, rent: 22000, start: '2023-01', end: '2024-12', status: 'Verified', files: [] },
      { id: 'r2', tenant: tenant.id, address: 'Flat 204, Maple Heights, Indiranagar, Bengaluru', landlord: landlord.name, email: landlord.email, rent: 24000, start: '2025-01', end: '2025-12', status: 'Pending', files: [] },
    ],
    payments: Array.from({length: 8}, (_, i) => ({ id: `p${i}`, tenant: tenant.id, month: `2025-${String(i + 5).padStart(2,'0')}`, amount: 24000, onTime: i !== 1 })),
    requests: [],
    cases: [{ id: 'maple-heights', tenant: tenant.id, email: landlord.email, property: 'Flat 204, Maple Heights, Indiranagar, Bengaluru', amount: 48000,
      evidence: [{ id: 'e1', phase: 'Move-in', notes: 'Minor scuff marks on the living room wall were present at handover.', author: tenant.name, files: [] }, { id: 'e2', phase: 'Move-out', notes: 'Flat cleaned, keys returned, and living room scuffs noted again.', author: landlord.name, files: [] }],
      deductions: [{ id: 'd1', description: 'Living room repainting', amount: 4500, author: landlord.name, reason: 'Proposed repainting charge for scuff marks noted during the move-out inspection.', files: [] }],
      disputes: [{ id: 's1', deduction: 'd1', reason: 'The marks were already documented at move-in. Please review the condition notes before making a deduction.', amount: 4500, status: 'Submitted' }],
    }],
    notices: [{ id: 'n1', tenant: tenant.id, text: 'Your DepositSafe dispute was submitted and is awaiting landlord review.', date: '2025-12-20' }, { id: 'n2', tenant: tenant.id, text: 'Your Maple Heights rental record is awaiting verification.', date: '2025-12-19' }, { id: 'n3', tenant: tenant.id, text: 'Your Lakeview Residency rental record was verified.', date: '2025-12-17' }],
  };
  const score = trust(store, tenant.id);
  const rent = tenant.rent ?? 24000;
  store.requests.push({ id: 'q1', tenant: tenant.id, email: landlord.email, rent, suggested: depositEstimate(rent, score).suggested, score, status: 'Pending' });
  return store;
}
export function notify(store: Store, tenant: string, text: string): Store {
  return { ...store, notices: [{ id: id(), tenant, text, date: new Date().toISOString().slice(0,10) }, ...store.notices] };
}
export function load(): Store {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return seed();
    type SavedCase = Omit<Case, 'evidence' | 'disputes'> & {
      evidence: (Evidence & { file?: Attachment })[];
      disputes: (Omit<Dispute, 'status'> & { status: Dispute['status'] | 'Open' | 'Under review' })[];
    };
    const store = JSON.parse(saved) as Omit<Store, 'cases'> & { cases: SavedCase[] };
    return { ...store, cases: store.cases.map((c, i) => ({
      ...c, id: c.id ?? 'legacy-' + i,
      evidence: c.evidence.map(({ file, ...e }) => ({ ...e, files: e.files ?? (file ? [file] : []) })),
      deductions: c.deductions.map(d => ({ ...d, files: d.files ?? [], reason: d.reason ?? '' })),
      disputes: c.disputes.map(d => {
        const original = c.deductions.find(x => x.id === d.deduction)?.amount ?? 0;
        return { ...d, amount: d.amount ?? original,
          status: d.status === 'Open' ? 'Submitted' : d.status === 'Under review' ? 'Under Review' : d.status,
          finalDeduction: d.finalDeduction ?? (d.status === 'Resolved' ? original : undefined) };
      }),
    })) };
  } catch { return seed(); }
}
export function depositCaseTotals(item: Case) {
  const proposed = item.deductions.reduce((total, d) => total + d.amount, 0);
  const disputed = item.disputes.reduce((total, d) => total + d.amount, 0);
  const pending = item.disputes.filter(d => d.status !== 'Resolved').length;
  const applied = item.deductions.reduce((total, deduction) => {
    const dispute = item.disputes.find(d => d.deduction === deduction.id && d.status === 'Resolved');
    return total + (dispute?.finalDeduction ?? deduction.amount);
  }, 0);
  return { proposed, disputed, pending, applied, refundable: item.amount - applied };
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
export const trust = (store: Store, tenant: string) => scoreParts(store, tenant).reduce((total, part) => total + part.value, 0);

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

export async function credential(email: string, password: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tenanttrust-demo:${email}:${password}`));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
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
export type Save = (next: Store | ((current: Store) => Store), message: string) => boolean;
