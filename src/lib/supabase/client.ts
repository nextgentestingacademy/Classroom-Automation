import { createBrowserClient } from '@supabase/ssr';
import { getClientEnv } from '../env';

export function createClient() {
  const env = getClientEnv();
  let supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;

  // In development, if using mock-project placeholder, route auth through local Next.js dev server
  if (process.env.NODE_ENV !== 'production' && supabaseUrl.includes('mock-project.supabase.co')) {
    if (typeof window !== 'undefined' && window.location?.origin) {
      supabaseUrl = window.location.origin;
    } else {
      supabaseUrl = env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    }
  }

  return createBrowserClient(supabaseUrl, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
