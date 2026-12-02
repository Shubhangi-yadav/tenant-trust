import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Building2, Home, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Brand } from './Index';
import { DemoForm, Field, Simulation } from '@/components/TenantUI';
import { credential, demoPassword, demos, id, text, type Account, type Role, type Save, type Store } from '@/lib/tenanttrust';

type Props = { store: Store; save: Save; signIn: (account: Account, next?: string) => void };
const tenantPages = ['history','score','safe','deposit'];
function DemoEntry({ enter, role, next }: { enter: Props['signIn']; role: Role; next?: string }) {
  useEffect(() => { enter(demos[role], next); }, [enter, role, next]);
  return <p className="wrap py-8">Opening the {role} demo…</p>;
}
export default function Access({ store, save, signIn }: Props) {
  const { role } = useParams();
  const [params] = useSearchParams();
  if (role !== 'tenant' && role !== 'landlord') return <Navigate to="/access/tenant" replace/>;
  const registering = params.get('mode') === 'register';
  const requested = params.get('next') ?? '';
  const next = role === 'tenant' && tenantPages.includes(requested) ? requested : undefined;
  if (params.get('demo') === '1') return <DemoEntry enter={signIn} role={role} next={next}/>;
  const demo = demos[role];
  const suffix = registering ? '?mode=register' : '';
  async function submit(data: FormData) {
    const email = text(data,'email').toLowerCase();
    const password = String(data.get('password') ?? '');
    const account = store.accounts.find(a => a.email === email);
    if (registering) {
      const name = text(data,'name'); const phone = text(data,'phone');
      if (name.length < 2) throw new Error('Enter a name with at least two characters.');
      if (!/^[6-9]\d{9}$/.test(phone)) throw new Error('Enter a 10-digit Indian mobile number.');
      if (account) throw new Error('That email has already been registered on this browser.');
      const newAccount: Account = { id: id(), role: demo.role, name, phone, email, credential: await credential(email,password) };
      if (save(s => ({ ...s, accounts: [...s.accounts, newAccount] }), 'Demo account created.')) signIn(newAccount);
    } else {
      if (!account || account.role !== demo.role || (account.credential ? account.credential !== await credential(email,password) : password !== demoPassword)) throw new Error('Email or password does not match this demo role.');
      signIn(account);
    }
    return true;
  }
  return <main className="min-h-screen bg-[#f6f9ff]"><header className="wrap flex min-h-[72px] items-center justify-between gap-3"><Brand/><Link to="/" className="text-link"><ArrowLeft size={16}/> Home</Link></header><div className="wrap mx-auto grid max-w-[1030px] gap-4 pb-12 pt-3 md:grid-cols-[.9fr_1.1fr] md:pt-10"><aside className="auth-panel flex flex-col justify-center rounded-[24px] border p-6 sm:p-9"><div className="icon-box blue mb-5"><ShieldCheck size={25}/></div><div className="overline">TENANTTRUST WORKSPACE</div><h2 className="page-title mt-2">A better way to build rental credibility.</h2><p className="muted mt-4 text-sm leading-6">Explore a fictional tenancy with a pending verification, a deposit recommendation and an open DepositSafe dispute.</p><img src="/deposit-safe.svg" className="mt-4 hidden w-52 md:block" alt=""/></aside><section className="card !p-5 sm:!p-8"><Simulation>Academic prototype · Use fictional information only.</Simulation><h1 className="page-title mb-4">{registering ? 'Create an account' : 'Log in to TenantTrust'}</h1><nav aria-label="Account role" className="mb-5 grid grid-cols-2 gap-2">{(['tenant','landlord'] as const).map(r => <Link key={r} aria-current={role === r ? 'page' : undefined} className={`btn ${role === r ? 'btn-primary' : 'btn-outline'}`} to={`/access/${r}${suffix}`}>{r === 'tenant' ? <Home size={17}/> : <Building2 size={17}/>} {r === 'tenant' ? 'Tenant' : 'Landlord'}</Link>)}</nav><DemoForm key={`${role}-${registering}`} onSubmit={submit} submitLabel={registering ? 'Create demo account' : 'Log in'} columns={false}>{registering && <><Field title="Full name"><input name="name" autoComplete="name" required maxLength={80}/></Field><Field title="Mobile number"><input name="phone" type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" placeholder="10-digit Indian mobile number"/></Field></>}<Field title="Email address"><input name="email" type="email" autoComplete="username" required maxLength={120} placeholder="you@example.com"/></Field><Field title="Password"><input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={8} maxLength={100}/></Field></DemoForm><p className="muted mt-4 text-sm">{registering ? 'Already registered?' : 'New to TenantTrust?'} <Link className="text-link" to={`/access/${role}${registering ? '' : '?mode=register'}`}>{registering ? 'Log in' : 'Create an account'}</Link></p><div className="mt-5 rounded-xl border bg-[#f5f8ff] p-4"><Link to={`/access/${role}?demo=1`} className="text-link">Open {role} demo <ArrowRight size={16}/></Link><p className="muted entry mt-2 text-xs">{demo.email} · {demoPassword}</p></div></section></div></main>;
}
