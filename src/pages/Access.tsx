import { useEffect, useState } from 'react';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { ArrowLeft, ArrowRight, Building2, Home, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Brand } from './Index';
import { DemoForm, Field, Simulation } from '@/components/TenantUI';
import { callbackUrl } from '@/lib/backend';
import { demoPassword, demos, text, type Account } from '@/lib/tenanttrust';
import { supabase } from '@/integrations/supabase/client';

const authAppearance = { theme: ThemeSupa, variables: { default: { colors: { brand: '#2457d6', brandAccent: '#1946bb', inputText: '#122345', inputBorder: '#cbd6e6' }, radii: { borderRadiusButton: '12px', inputBorderRadius: '12px' } } } };
const tenantPages = ['history','score','safe','deposit'];
export default function Access({ account }: { account?: Account }) {
  const { role } = useParams();
  const [params] = useSearchParams();
  const [notice, setNotice] = useState('');
  const [forgot, setForgot] = useState(false);
  const [demoError, setDemoError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const demo = role === 'tenant' || role === 'landlord' ? demos[role] : undefined;
  const demoMode = params.get('demo') === '1';
  const registering = params.get('mode') === 'register';
  const suffix = registering ? '?mode=register' : '';
  const requested = params.get('next') ?? '';
  useEffect(() => {
    setDemoError('');
    if (!demoMode || !demo || account?.id === demo.id) return;
    let active = true;
    supabase.auth.signInWithPassword({ email: demo.email, password: demoPassword }).then(({ error }) => {
      if (active && error) setDemoError(error.message);
    }).catch(() => { if (active) setDemoError('Could not reach Supabase.'); });
    return () => { active = false; };
  }, [demo, demoMode, account?.id, attempt]);
  if (!demo) return <Navigate to="/access/tenant" replace/>;
  if (account && (!demoMode || account.id === demo.id)) return <Navigate to={'/workspace/' + account.role + (account.role === 'tenant' && tenantPages.includes(requested) ? '/' + requested : '')} replace/>;
  async function submit(data: FormData) {
    const email = text(data, 'email').toLowerCase();
    const password = String(data.get('password') ?? '');
    const name = text(data, 'name');
    const phone = text(data, 'phone');
    if (name.length < 2) throw new Error('Enter a name with at least two characters.');
    if (!/^[6-9][0-9]{9}$/.test(phone)) throw new Error('Enter a 10-digit Indian mobile number.');
    const { data: result, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callbackUrl(), data: { name, phone, role } } });
    if (error) throw new Error(error.message);
    if (!result.session) setNotice('Check your email for a confirmation link, then sign in.');
    return true;
  }
  async function resetPassword(data: FormData) {
    const { error } = await supabase.auth.resetPasswordForEmail(text(data, 'email'), { redirectTo: callbackUrl() });
    if (error) throw new Error(error.message);
    setNotice('If the address is registered, you’ll receive a password reset link.');
    setForgot(false);
    return true;
  }
  return <main className="min-h-screen bg-[#f6f9ff]"><header className="wrap flex min-h-[72px] items-center justify-between gap-3"><Brand/><Link to="/" className="text-link"><ArrowLeft size={16}/> Home</Link></header><div className="wrap mx-auto grid max-w-[1030px] gap-4 pb-12 pt-3 md:grid-cols-[.9fr_1.1fr] md:pt-10"><aside className="auth-panel flex flex-col justify-center rounded-[24px] border p-6 sm:p-9"><div className="icon-box blue mb-5"><ShieldCheck size={25}/></div><div className="overline">TENANTTRUST WORKSPACE</div><h2 className="page-title mt-2">A better way to build rental credibility.</h2><p className="muted mt-4 text-sm leading-6">Explore a fictional tenancy with a pending verification, a deposit recommendation and an open DepositSafe dispute.</p><img src="/deposit-safe.svg" className="mt-4 hidden w-52 md:block" alt=""/></aside><section className="card !p-5 sm:!p-8"><Simulation>Academic prototype · Use fictional information only.</Simulation><h1 className="page-title mb-4">{registering ? 'Create an account' : 'Log in to TenantTrust'}</h1><nav aria-label="Account role" className="mb-5 grid grid-cols-2 gap-2">{(['tenant','landlord'] as const).map(r => <Link key={r} aria-current={role === r ? 'page' : undefined} className={`btn ${role === r ? 'btn-primary' : 'btn-outline'}`} to={`/access/${r}${suffix}`}>{r === 'tenant' ? <Home size={17}/> : <Building2 size={17}/>} {r === 'tenant' ? 'Tenant' : 'Landlord'}</Link>)}</nav>{demoMode && !demoError ? <p role="status">Signing in to the {role} demo…</p> : registering ? <DemoForm key={`${role}-${registering}`} onSubmit={submit} submitLabel="Create account" columns={false}>{registering && <><Field title="Full name"><input name="name" autoComplete="name" required maxLength={80}/></Field><Field title="Mobile number"><input name="phone" type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" placeholder="10-digit Indian mobile number"/></Field></>}<Field title="Email address"><input name="email" type="email" autoComplete="username" required maxLength={120} placeholder="you@example.com"/></Field><Field title="Password"><input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={8} maxLength={100}/></Field></DemoForm> : <Auth key={role} supabaseClient={supabase} redirectTo={callbackUrl()} providers={[]} showLinks={false} appearance={authAppearance} theme="light"/>}{demoError && <p role="alert" className="mt-2 text-sm text-rose-700">{demoError} <button className="text-link" type="button" onClick={() => setAttempt(attempt + 1)}>Retry demo</button></p>}{notice && <p role="status" className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-800">{notice}</p>}{!registering && !demoMode && <button type="button" className="text-link mt-3" onClick={() => setForgot(!forgot)}>{forgot ? 'Cancel reset' : 'Forgot password?'}</button>}{forgot && <div className="mt-3"><DemoForm onSubmit={resetPassword} columns={false} submitLabel="Send reset email"><Field title="Email address"><input name="email" type="email" required/></Field></DemoForm></div>}<p className="muted mt-4 text-sm">{registering ? 'Already registered?' : 'New to TenantTrust?'} <Link className="text-link" to={`/access/${role}${registering ? '' : '?mode=register'}`}>{registering ? 'Log in' : 'Create an account'}</Link></p><div className="mt-5 rounded-xl border bg-[#f5f8ff] p-4"><Link to={`/access/${role}?demo=1`} className="text-link">Open {role} demo <ArrowRight size={16}/></Link><p className="muted entry mt-2 text-xs">{demo.email} · {demoPassword}</p></div></section></div></main>;
}
