import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getClientEnv, getServerEnv, _resetEnvCacheForTesting } from '@/lib/env';

describe('Environment Variable Validation (src/lib/env.ts)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    _resetEnvCacheForTesting();
  });

  afterEach(() => {
    process.env = originalEnv;
    _resetEnvCacheForTesting();
  });

  it('validates public client environment when required variables are present', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000';
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://valid-supabase.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'valid_anon_key';

    const clientEnv = getClientEnv();
    expect(clientEnv.NEXT_PUBLIC_APP_URL).toBe('http://localhost:3000');
    expect(clientEnv.NEXT_PUBLIC_SUPABASE_URL).toBe('https://valid-supabase.supabase.co');
    expect(clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe('valid_anon_key');
  });

  it('fails with clear error when required client variables are missing', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    _resetEnvCacheForTesting();

    expect(() => {
      getClientEnv();
    }).toThrow();
  });

  it('validates server-only environment when required secrets are present', () => {
    process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/postgres';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service_role_secret';

    const serverEnv = getServerEnv();
    expect(serverEnv.DATABASE_URL).toContain('postgresql://');
    expect(serverEnv.SUPABASE_SERVICE_ROLE_KEY).toBe('service_role_secret');
  });
});
