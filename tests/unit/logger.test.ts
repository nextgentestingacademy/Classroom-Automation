import { describe, it, expect } from 'vitest';
import { sanitizeLogData } from '@/lib/logger';

describe('Structured Logger Sanitization (src/lib/logger.ts)', () => {
  it('redacts sensitive keys including password, api_key, and token', () => {
    const rawContext = {
      userId: 'usr_123',
      password: 'SuperSecretPassword123!',
      apiKey: 'AIzaSySecretApiKey',
      nested: {
        token: 'sensitive_jwt_token',
        publicField: 'safe_value',
      },
    };

    const sanitized = sanitizeLogData(rawContext) as Record<string, unknown>;

    expect(sanitized.userId).toBe('usr_123');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.apiKey).toBe('[REDACTED]');

    const nested = sanitized.nested as Record<string, unknown>;
    expect(nested.token).toBe('[REDACTED]');
    expect(nested.publicField).toBe('safe_value');
  });

  it('redacts bearer tokens and jwt strings even if under non-sensitive keys', () => {
    const rawContext = {
      header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.doNotLeak',
      arbitraryData: 'header.payload.signature',
    };

    const sanitized = sanitizeLogData(rawContext) as Record<string, unknown>;
    expect(sanitized.header).toBe('[REDACTED_TOKEN]');
    expect(sanitized.arbitraryData).toBe('[REDACTED_TOKEN]');
  });
});
