import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, ClipboardCheck, Gauge, IndianRupee, LayoutDashboard, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Simulation, Toast } from './components/TenantUI';
import { demos, key, load, seed, sessionKey, type Account, type Save } from './lib/tenanttrust';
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
  return <div className="workspace"><aside className="sidebar"><div className="flex flex-wrap items-center justify-between gap-2"><Brand/><span className="badge min-[900px]:hidden">{account.role === 'tenant' ? 'Tenant' : 'Landlord'}</span></div><div className="overline hidden pl-2 pt-2 min-[900px]:block">{account.role.toUpperCase()} WORKSPACE</div><nav aria-label="Workspace" className="side-nav">{(account.role === 'tenant' ? tenantNav : landlordNav).map(({ label,path,icon: Icon }) => <NavLink end={!path} key={label} to={path ? `${base}/${path}` : base}><Icon size={17}/>{label}</NavLink>)}</nav><div className="side-bottom">{demo && <Link className="btn btn-outline" to={`/access/${opposite}?demo=1`}><ArrowLeftRight size={16}/> Switch to {opposite} demo</Link>}<AlertDialog><AlertDialogTrigger asChild><button className="btn btn-outline"><RotateCcw size={16}/> Reset demo data</button></AlertDialogTrigger><AlertDialogContent className="!w-[calc(100%-2rem)] !rounded-2xl !border-[#dbe6f5]"><AlertDialogHeader><AlertDialogTitle>Reset TenantTrust demo data?</AlertDialogTitle><AlertDialogDescription>This deletes changes, uploaded files and accounts created on this browser, then restores the original fictional data.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="!rounded-xl">Cancel</AlertDialogCancel><AlertDialogAction className="!rounded-xl !bg-[#2457d6] !text-white hover:!bg-[#1946bb]" onClick={reset}>Reset demo data</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></aside><div className="workspace-body"><header className="workspace-top flex min-h-[64px] items-center justify-between gap-3 px-4 sm:px-8"><div className="flex min-w-0 items-center gap-2"><span className="avatar" aria-hidden="true">{account.name.split(' ').slice(0,2).map(s => s[0]).join('')}</span><div className="min-w-0"><p className="truncate text-sm font-extrabold">{account.name}</p><p className="muted text-xs">{demo ? 'Demo account' : 'Local prototype account'}</p></div></div><button className="btn btn-outline shrink-0" onClick={logout}><LogOut size={16}/> Log out</button></header><main className="workspace-main"><Simulation>MBA academic prototype · Verification, scoring and deposit protection are simulated.</Simulation><Outlet/></main></div></div>;
}

function Application() {
  const [store, setStore] = useState(load);
  const current = useRef(store);
  const [session, setSession] = useState(() => { try { return localStorage.getItem(sessionKey); } catch { return null; } });
  const [toast,setToast] = useState('');
  const account = store.accounts.find(a => a.id === session);
  const nav = useNavigate();
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo({top:0,behavior:'instant'}); }, [pathname,hash]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 5200); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.storageArea !== localStorage || (event.key !== key && event.key !== null)) return;
      const updated = load();
      current.current = updated;
      setStore(updated);
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const save: Save = (next, message) => {
    const updated = typeof next === 'function' ? next(current.current) : next;
    try { localStorage.setItem(key, JSON.stringify(updated)); }
    catch { setToast('Unable to save: browser storage is full or unavailable.'); return false; }
    current.current = updated; setStore(updated); setToast(message); return true;
  };
  const signIn = useCallback((a: Account,next?: string) => {
    try { localStorage.setItem(sessionKey,a.id); } catch { /* Demo can still run in this tab. */ }
    setSession(a.id);
    nav(`/workspace/${a.role}${next ? `/${next}` : ''}`, { replace:true });
  }, [nav]);
  function logout() {
    try { localStorage.removeItem(sessionKey); } catch { /* Session state is cleared below. */ }
    setSession(null); nav('/',{replace:true});
  }
  function reset() { if (save(seed(),'Original demo data restored.') && account && account.id !== demos[account.role].id) logout(); }
  const props = account ? { account,store,save } : undefined;
  return <><Routes><Route path="/" element={<Index/>}/><Route path="/access/:role" element={<Access store={store} save={save} signIn={signIn}/>}/><Route path="/workspace/tenant" element={props?.account.role === 'tenant' ? <Workspace key={props.account.id} account={props.account} logout={logout} reset={reset}/> : <Navigate to="/access/tenant" replace/>}><Route index element={props && <TenantDashboard {...props}/>}/><Route path="history" element={props && <History {...props}/>}/><Route path="score" element={props && <TrustScore {...props}/>}/><Route path="deposit" element={props && <Deposit {...props}/>}/><Route path="safe" element={props && <DepositSafe {...props}/>}/></Route><Route path="/workspace/landlord" element={props?.account.role === 'landlord' ? <Workspace key={props.account.id} account={props.account} logout={logout} reset={reset}/> : <Navigate to="/access/landlord" replace/>}><Route index element={props && <Landlord {...props}/>}/><Route path="safe" element={props && <DepositSafe {...props}/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes>{toast && <Toast message={toast} dismiss={() => setToast('')}/>}</>;
}

export default function App() { return <BrowserRouter><Application/></BrowserRouter>; }
