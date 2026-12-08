import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Cliente do servidor (service role). null enquanto o projeto Supabase não for configurado. */
export function supabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
