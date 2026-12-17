import { createServerClient } from '@supabase/ssr';
import { cookies, headers } from 'next/headers';
import { getClientEnv } from '../env';

export async function createClient() {
  const env = getClientEnv();
  const cookieStore = await cookies();
  let supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;

  // In development, if using mock-project placeholder, route auth through local Next.js dev server
  if (process.env.NODE_ENV !== 'production' && supabaseUrl.includes('mock-project.supabase.co')) {
    try {
      const headerList = await headers();
      const host = headerList.get('x-forwarded-host') || headerList.get('host');
      const proto = headerList.get('x-forwarded-proto') || 'http';
      if (host) {
        supabaseUrl = `${proto}://${host}`;
      } else {
        supabaseUrl = env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      }
    } catch {
      supabaseUrl = env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    }
  }

  return createServerClient(supabaseUrl, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Parameters<typeof cookieStore.set>[2] }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing user sessions.
        }
      },
    },
  });
}
