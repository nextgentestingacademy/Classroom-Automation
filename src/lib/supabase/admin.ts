import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getClientEnv, getServerEnv } from '../env';

/**
 * Supabase Admin Client
 * Uses SUPABASE_SERVICE_ROLE_KEY to bypass Row Level Security.
 * Strictly forbidden in client components.
 */
export function createAdminClient() {
  const clientEnv = getClientEnv();
  const serverEnv = getServerEnv();

  return createClient(clientEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
