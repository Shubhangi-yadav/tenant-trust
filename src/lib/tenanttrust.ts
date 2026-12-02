export type Role = 'tenant' | 'landlord';
export type Decision = 'Pending' | 'Verified' | 'Rejected';
export type Account = { id: string; role: Role; name: string; email: string; phone: string; credential?: string; rent?: number };
export type Attachment = { name: string; data: string };
export type Rental = { id: string; tenant: string; address: string; landlord: string; email: string; rent: number; start: string; end: string; status: Decision; files: Attachment[] };
export type Payment = { id: string; tenant: string; month: string; amount: number; onTime: boolean };
export type Request = { id: string; tenant: string; email: string; rent: number; suggested: number; score: number; status: 'Pending' | 'Approved' | 'Rejected' };
export type Evidence = { id: string; phase: 'Move-in' | 'Move-out'; notes: string; author: string; file?: Attachment };
export type Deduction = { id: string; description: string; amount: number; author: string };
export type Dispute = { id: string; deduction: string; reason: string; status: 'Open' | 'Under review' | 'Resolved'; response?: string };
export type Case = { tenant: string; email: string; property: string; amount: number; evidence: Evidence[]; deductions: Deduction[]; disputes: Dispute[] };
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
  return {
    accounts: [tenant, landlord],
    rentals: [
      { id: 'r1', tenant: tenant.id, address: 'Flat 3B, Lakeview Residency, HSR Layout, Bengaluru', landlord: landlord.name, email: landlord.email, rent: 22000, start: '2023-01', end: '2024-12', status: 'Verified', files: [] },
      { id: 'r2', tenant: tenant.id, address: 'Flat 204, Maple Heights, Indiranagar, Bengaluru', landlord: landlord.name, email: landlord.email, rent: 24000, start: '2025-01', end: '2025-12', status: 'Pending', files: [] },
    ],
    payments: Array.from({length: 8}, (_, i) => ({ id: `p${i}`, tenant: tenant.id, month: `2025-${String(i + 5).padStart(2,'0')}`, amount: 24000, onTime: i !== 1 })),
    requests: [{ id: 'q1', tenant: tenant.id, email: landlord.email, rent: 24000, suggested: 36000, score: 86, status: 'Pending' }],
    cases: [{ tenant: tenant.id, email: landlord.email, property: 'Flat 204, Maple Heights, Indiranagar, Bengaluru', amount: 48000,
      evidence: [{ id: 'e1', phase: 'Move-in', notes: 'Minor scuff marks on the living room wall were present at handover.', author: tenant.name }, { id: 'e2', phase: 'Move-out', notes: 'Flat cleaned, keys returned, and living room scuffs noted again.', author: landlord.name }],
      deductions: [{ id: 'd1', description: 'Living room repainting', amount: 4500, author: landlord.name }],
      disputes: [{ id: 's1', deduction: 'd1', reason: 'The marks were already documented at move-in. Please review the condition notes before making a deduction.', status: 'Open' }],
    }],
    notices: [{ id: 'n1', tenant: tenant.id, text: 'Your DepositSafe dispute is open and awaiting a landlord response.', date: '2025-12-20' }, { id: 'n2', tenant: tenant.id, text: 'Your Maple Heights rental record is awaiting verification.', date: '2025-12-19' }, { id: 'n3', tenant: tenant.id, text: 'Your Lakeview Residency rental record was verified.', date: '2025-12-17' }],
  };
}
export function notify(store: Store, tenant: string, text: string): Store {
  return { ...store, notices: [{ id: id(), tenant, text, date: new Date().toISOString().slice(0,10) }, ...store.notices] };
}
export function load(): Store {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) as Store : seed(); } catch { return seed(); }
}
export function scoreParts(store: Store, tenant: string) {
  const payments = store.payments.filter(p => p.tenant === tenant);
  const verified = store.rentals.filter(r => r.tenant === tenant && r.status === 'Verified');
  const index = (value: string) => { const [y, m] = value.split('-').map(Number); return y * 12 + m; };
  const months = new Set<number>();
  verified.forEach(r => { for (let m = index(r.start); m <= index(r.end) && months.size < 24; m++) months.add(m); });
  const open = store.cases.filter(c => c.tenant === tenant).flatMap(c => c.disputes).filter(d => d.status !== 'Resolved').length;
  return [
    { name: 'Payment punctuality', max: 40, value: payments.length ? Math.round(40 * payments.filter(p => p.onTime).length / payments.length) : 0, tip: 'Log on-time rent payments to build your payment track record.' },
    { name: 'Verified rental history', max: 25, value: Math.min(25, verified.length * 20), tip: 'Ask previous landlords to verify your rental records.' },
    { name: 'Rental duration', max: 20, value: Math.round(months.size * 20 / 24), tip: 'Add proof of longer tenancies. Up to 24 verified months count.' },
    { name: 'Dispute history', max: 15, value: verified.length || payments.length ? Math.max(0, 15 - open * 4) : 0, tip: 'Keep a condition record and follow up on unresolved disputes. This is an illustrative scoring rule, not a judgment of fault.' },
  ];
}
export const trust = (store: Store, tenant: string) => scoreParts(store, tenant).reduce((total, part) => total + part.value, 0);
export const multiplier = (value: number) => value >= 90 ? 1 : value >= 80 ? 1.5 : value >= 65 ? 2 : value >= 50 ? 2.5 : 3;
export async function credential(email: string, password: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tenanttrust-demo:${email}:${password}`));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
export async function attachment(data: FormData, name: string): Promise<Attachment | undefined> {
  const file = data.get(name);
  if (!(file instanceof File) || !file.size) return;
  if (file.size > 512 * 1024) throw new Error('Each attachment must be 512 KB or smaller.');
  if (!['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Attach a PDF, PNG, JPG or WebP file.');
  const encoded = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('The attachment could not be read.')); reader.readAsDataURL(file); });
  return { name: file.name, data: encoded };
}
export const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();
export const accept = 'application/pdf,image/png,image/jpeg,image/webp';
export type Save = (next: Store | ((current: Store) => Store), message: string) => boolean;
