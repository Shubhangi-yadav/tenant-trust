import { supabase } from '@/integrations/supabase/client';
import type { Attachment, Store } from './tenanttrust';

const bucket = supabase.storage.from('tenanttrust-files');
export const callbackUrl = () => new URL('/auth/callback', window.location.origin).href;

export async function readWorkspace(): Promise<Store> {
  const { data, error } = await supabase.rpc('tt_snapshot').abortSignal(AbortSignal.timeout(12000));
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Your profile could not be loaded. Sign in again to continue.');
  return data as Store;
}

export async function writeAction(actor: string, action: string, body: Record<string, unknown>) {
  const paths: string[] = [];
  try {
    const files = body.files as Attachment[] | undefined;
    if (files) {
      const stored: Attachment[] = [];
      for (const file of files) {
        const blob = await (await fetch(file.data)).blob();
        const path = `${actor}/${crypto.randomUUID()}`;
        const { error } = await bucket.upload(path, blob, { contentType: blob.type });
        if (error) throw error;
        paths.push(path);
        stored.push({ name: file.name, data: path });
      }
      body = { ...body, files: stored };
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user.id !== actor) throw new Error('Your session changed. Sign in again before saving.');
    const { error } = await supabase.rpc('tt_action', { action, body });
    if (error) {
      if (Number(error.code) >= 22000 && Number(error.code) < 24000) throw new Error('Some values are invalid or already exist. Check the form and try again.');
      throw error;
    }
  } catch (error) {
    if (paths.length) await bucket.remove(paths);
    throw new Error(error && typeof error === 'object' && 'message' in error ? String(error.message) : 'The change could not be saved.');
  }
}

export async function attachmentLink(path: string, name?: string) {
  const { data, error } = await bucket.createSignedUrl(path, 300, name ? { download: name } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

export async function resetDemo() {
  const { error } = await supabase.rpc('tt_seed_demo');
  if (error) throw new Error(error.message);
}
