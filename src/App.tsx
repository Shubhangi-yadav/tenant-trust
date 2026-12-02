import { useEffect, useState } from 'react';
import { ArrowLeftRight, ClipboardCheck, Gauge, IndianRupee, LayoutDashboard, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Simulation, Toast } from './components/TenantUI';
import { demos, type Account, type Save, type Store } from './lib/tenanttrust';
import { SessionProvider, useSession } from './components/SessionProvider';
import { supabase } from './integrations/supabase/client';
import { readWorkspace, resetDemo, writeAction } from './lib/backend';
import AuthCallback from './pages/AuthCallback';
import Index, { Brand } from './pages/Index';
import Access from './pages/Access';
import { Deposit, History, TenantDashboard, TrustScore } from './pages/Tenant';
import Landlord from './pages/Landlord';
import DepositSafe from './pages/DepositSafe';
import './App.css';

const tenantNav = [
  { label: 'Overview', path: '', icon: LayoutDashboard }, { label: 'Rental history', path: 'history', icon: ClipboardCheck },
  { label: 'Trust Score', path: 'score', icon: Gauge }, { label: 'Deposit calculator', path: 'deposit', icon: IndianRupee },
  { label: 'DepositSafe', path: 'safe', icon: ShieldCheck },
];
const landlordNav = [ { label: 'Overview', path: '', icon: LayoutDashboard }, { label: 'DepositSafe', path: 'safe', icon: ShieldCheck } ];

function Workspace({ account, logout, reset }: { account: Account; logout: () => void; reset: () => void }) {
  const demo = account.id === demos[account.role].id;
  const opposite = account.role === 'tenant' ? 'landlord' : 'tenant';
  const base = `/workspace/${account.role}`;
  return <div className="workspace"><aside className="sidebar"><div className="flex flex-wrap items-center justify-between gap-2"><Brand/><span className="badge min-[900px]:hidden">{account.role === 'tenant' ? 'Tenant' : 'Landlord'}</span></div><div className="overline hidden pl-2 pt-2 min-[900px]:block">{account.role.toUpperCase()} WORKSPACE</div><nav aria-label="Workspace" className="side-nav">{(account.role === 'tenant' ? tenantNav : landlordNav).map(({ label,path,icon: Icon }) => <NavLink end={!path} key={label} to={path ? `${base}/${path}` : base}><Icon size={17}/>{label}</NavLink>)}</nav><div className="side-bottom">{demo && <Link className="btn btn-outline" to={`/access/${opposite}?demo=1`}><ArrowLeftRight size={16}/> Switch to {opposite} demo</Link>}{demo && <AlertDialog><AlertDialogTrigger asChild><button className="btn btn-outline"><RotateCcw size={16}/> Reset demo data</button></AlertDialogTrigger><AlertDialogContent className="!w-[calc(100%-2rem)] !rounded-2xl !border-[#dbe6f5]"><AlertDialogHeader><AlertDialogTitle>Reset TenantTrust demo data?</AlertDialogTitle><AlertDialogDescription>This restores the shared fictional records for both demo accounts. Other people using the demo will see the reset too. Personal accounts and their records are not affected.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="!rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction className="!rounded-xl !bg-[#2457d6] !text-white hover:!bg-[#1946bb]" onClick={reset}>Reset demo data</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}</div></aside><div className="workspace-body"><header className="workspace-top flex min-h-[64px] items-center justify-between gap-3 px-4 sm:px-8"><div className="flex min-w-0 items-center gap-2"><span className="avatar" aria-hidden="true">{account.name.split(' ').slice(0,2).map(s => s[0]).join('')}</span><div className="min-w-0"><p className="truncate text-sm font-extrabold">{account.name}</p><p className="muted text-xs">{demo ? 'Demo account' : 'Supabase account'}</p></div></div><button className="btn btn-outline shrink-0" onClick={logout}><LogOut size={16}/> Log out</button></header><main className="workspace-main"><Simulation>MBA academic prototype · Verification, scoring and deposit protection are simulated.</Simulation><Outlet/></main></div></div>;
}

function Application() {
  const { ready, session, recovery } = useSession();
  const actor = session?.user.id;
  const [snapshot, setSnapshot] = useState<{ actor: string; store: Store }>();
  const [failure, setFailure] = useState<{ actor: string; message: string }>();
  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState('');
  const [feedback, setFeedback] = useState('');
  const store = snapshot?.actor === actor ? snapshot?.store : undefined;
  const account = store?.accounts.find(a => a.id === actor);
  const error = failure?.actor === actor ? failure?.message : undefined;
  const nav = useNavigate();
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname, hash]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 5200); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => {
    setFeedback('');
    if (!actor) { setSnapshot(undefined); return; }
    let active = true;
    let inFlight = false;
    async function refresh() {
      if (!active || inFlight || !actor) return;
      inFlight = true;
      try {
        const fresh = await readWorkspace();
        if (!fresh.accounts.some(a => a.id === actor)) throw new Error('The active profile could not be loaded.');
        if (active) { setSnapshot({ actor, store: fresh }); setFailure(undefined); }
      } catch (e) {
        if (active) setFailure({ actor, message: e instanceof Error ? e.message : 'Could not reach Supabase.' });
      } finally { inFlight = false; }
    }
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 4000);
    window.addEventListener('focus', refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [actor, revision]);
  const save: Save = async (action, body, message) => {
    if (!actor) return false;
    setFeedback('');
    try { await writeAction(actor, action, body); }
    catch (e) { setFeedback(e instanceof Error ? e.message : 'The change could not be saved.'); return false; }
    setRevision(r => r + 1);
    setToast(message);
    return true;
  };
  async function logout() {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) { setFeedback(error.message); return; }
    setToast(''); nav('/', { replace: true });
  }
  async function reset() {
    try { await resetDemo(); setToast('Original demo data restored.'); setRevision(r => r + 1); }
    catch (e) { setFeedback(e instanceof Error ? e.message : 'Could not reset the demo.'); }
  }
  const props = account && store ? { account, store, save } : undefined;
  const loading = <main className="wrap py-10"><section className="card" aria-live="polite">{error ? <><p role="alert" className="mb-3">Could not load your workspace. {error}</p><button className="btn btn-primary" onClick={() => setRevision(r => r + 1)}>Retry connection</button> <button className="btn btn-outline" onClick={logout}>Log out</button></> : 'Loading your workspace…'}</section></main>;
  const guard = (role: Account['role']) => recovery ? <Navigate to="/auth/callback" replace/> : !ready || (actor && !props) ? loading : !props ? <Navigate to={'/access/' + role} replace/> : props.account.role !== role ? <Navigate to={'/workspace/' + props.account.role} replace/> : <Workspace key={props.account.id} account={props.account} logout={logout} reset={reset}/>;
  return <><Routes><Route path="/" element={<Index/>}/><Route path="/access/:role" element={recovery ? <Navigate to="/auth/callback" replace/> : !ready || (actor && !account) ? loading : <Access account={account}/>}/><Route path="/auth/callback" element={<AuthCallback/>}/><Route path="/workspace/tenant" element={guard('tenant')}><Route index element={props && <TenantDashboard {...props}/>}/><Route path="history" element={props && <History {...props}/>}/><Route path="score" element={props && <TrustScore {...props}/>}/><Route path="deposit" element={props && <Deposit {...props}/>}/><Route path="safe" element={props && <DepositSafe {...props}/>}/></Route><Route path="/workspace/landlord" element={guard('landlord')}><Route index element={props && <Landlord {...props}/>}/><Route path="safe" element={props && <DepositSafe {...props}/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes>{(feedback || (error && account)) && <div role="alert" className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-900 shadow-lg">{feedback || ('Connection interrupted. Retrying… ' + error)}{feedback && <button type="button" className="ml-2 font-bold" onClick={() => setFeedback('')} aria-label="Dismiss error">×</button>}</div>}{toast && <Toast message={toast} dismiss={() => setToast('')}/>}</>;
}

export default function App() { return <BrowserRouter><SessionProvider><Application/></SessionProvider></BrowserRouter>; }
