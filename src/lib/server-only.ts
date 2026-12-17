/**
 * Security Guard: Ensures server-only modules are never bundled to the client.
 */
import 'server-only';

export function assertServerEnvironment(): void {
  if (typeof window !== 'undefined') {
    throw new Error('SECURITY VIOLATION: Server-only code executed in client context.');
  }
}
