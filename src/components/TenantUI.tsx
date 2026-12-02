import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Check, FlaskConical } from 'lucide-react';
import type { Attachment } from '@/lib/tenanttrust';
import { attachmentLink } from '@/lib/backend';

export function PageHead({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="page-title">{title}</h1><p className="muted mt-2 text-sm sm:text-base">{subtitle}</p></div>{action}</div>;
}
export function Simulation({ children }: { children: ReactNode }) { return <div className="prototype-banner"><FlaskConical size={16}/>{children}</div>; }
export function Badge({ status }: { status: string }) {
  return <span className={`badge ${['Verified','Approved','Resolved','On time','Simulated protection'].includes(status) ? 'good' : ['Pending','Submitted','Under Review','Late'].includes(status) ? 'wait' : status === 'Rejected' ? 'bad' : ''}`}>{status}</span>;
}
export function Empty({ children }: { children: ReactNode }) { return <p className="muted rounded-xl border border-dashed p-4 text-sm">{children}</p>; }
export function Field({ title, children }: { title: string; children: ReactNode }) { return <label className="field">{title}{children}</label>; }
function StoredFile({ file, preview }: { file: Attachment; preview: boolean }) {
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!preview || !/\.(png|jpe?g|webp)$/i.test(file.name)) return;
    let active = true;
    attachmentLink(file.data).then(link => { if (active) setUrl(link); }).catch(() => {});
    return () => { active = false; };
  }, [file.data, file.name, preview]);
  async function download() {
    setNote('Preparing download…');
    try {
      const href = await attachmentLink(file.data, file.name);
      const link = document.createElement('a');
      link.href = href;
      link.click();
      setNote('');
    } catch { setNote('File unavailable. Please try again.'); }
  }
  return <div className="min-w-0">{url && <img src={url} alt={file.name} loading="lazy" className="mb-1 aspect-[4/3] w-full max-w-44 rounded-lg border bg-blue-50 object-contain"/>}<button type="button" className="text-link break-all text-left" onClick={download}>↓ {file.name}</button>{note && <p role="status" className="muted text-xs">{note}</p>}</div>;
}
export function Files({ files, preview = false }: { files: Attachment[]; preview?: boolean }) {
  return files.length ? <div className={preview ? 'mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3' : 'mt-2 flex flex-wrap gap-3'}>{files.map((file,i) => <StoredFile key={file.data + i} file={file} preview={preview}/>)}</div> : null;
}
export function DemoForm({ children, submitLabel, onSubmit, columns = true }: { children: ReactNode; submitLabel: string; onSubmit: (data: FormData) => boolean | Promise<boolean>; columns?: boolean }) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);setError('');
    try { if (await onSubmit(new FormData(form))) form.reset(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to save your changes.'); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className={`grid gap-4 ${columns ? 'sm:grid-cols-2' : ''}`}>{children}{error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm font-medium text-rose-800 sm:col-span-full">{error}</p>}<div className="sm:col-span-full"><button className="btn btn-primary" disabled={busy} type="submit">{busy ? 'Working…' : submitLabel}</button></div></form>;
}
export function ScoreRing({ score }: { score: number }) { return <div className="score-ring" aria-label={`${score} out of 100`}><svg width="116" height="116" viewBox="0 0 116 116" aria-hidden="true"><circle cx="58" cy="58" r="49" stroke="#e7eefb" strokeWidth="9" fill="none"/><circle cx="58" cy="58" r="49" stroke="#2457d6" strokeWidth="9" strokeLinecap="round" fill="none" pathLength="100" strokeDasharray={`${score} 100`}/></svg><div><strong>{score}</strong> <small>/100</small></div></div>; }
export function Toast({ message, dismiss }: { message: string; dismiss: () => void }) { return <div className="toast-demo" role="status"><Check size={19} className="shrink-0"/><span>{message}</span><button className="ml-2 px-1 text-lg" aria-label="Dismiss notification" onClick={dismiss}>×</button></div>; }
