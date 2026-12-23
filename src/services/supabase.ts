import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function sanitizeUrl(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/\/(rest|auth)\/v1\/?.*$/i, '')
    .replace(/\/+$/, '');
}

const url = sanitizeUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const anonKey = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '').trim();

let client: SupabaseClient | null = null;
if (url && anonKey) {
  try {
    client = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch {
    client = null;
  }
}

export const supabase: SupabaseClient | null = client;
export const hasSupabaseConfig = Boolean(client);
