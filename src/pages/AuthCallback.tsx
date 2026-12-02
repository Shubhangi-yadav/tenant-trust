import { Link, Navigate } from 'react-router-dom';
import { DemoForm, Field } from '@/components/TenantUI';
import { useSession } from '@/components/SessionProvider';
import { supabase } from '@/integrations/supabase/client';

export default function AuthCallback() {
  const { ready, session, recovery, finishRecovery } = useSession();
  if (!ready) return <p className="wrap py-8" role="status">Confirming your sign-in…</p>;
  if (session && !recovery) return <Navigate to="/access/tenant" replace/>;
  return <main className="wrap py-10"><section className="card mx-auto max-w-lg">
    <h1 className="page-title mb-4">{session ? 'Set a new password' : 'Sign-in link unavailable'}</h1>
    {session ? <DemoForm columns={false} submitLabel="Update password" onSubmit={async data => {
      const { error } = await supabase.auth.updateUser({ password: String(data.get('password')) });
      if (error) throw new Error(error.message);
      finishRecovery();
      return true;
    }}><Field title="New password"><input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={100} required/></Field></DemoForm> : <><p className="muted mb-3">This link may be expired or already used. Sign in or request a new link.</p><Link className="text-link" to="/access/tenant">Back to login</Link></>}
  </section></main>;
}
