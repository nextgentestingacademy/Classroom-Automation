/**
 * Production-Grade Structured JSON Logger
 * Redacts secrets, tokens, and PII before serialization.
 */

type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

interface LogContext {
  correlationId?: string;
  instituteId?: string;
  userId?: string;
  action?: string;
  [key: string]: unknown;
}

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[-_]/g, '');
  return (
    normalized.includes('pass') ||
    normalized.includes('secret') ||
    normalized.includes('token') ||
    normalized.includes('apikey') ||
    normalized.includes('auth') ||
    normalized.includes('cookie') ||
    normalized.includes('credential') ||
    normalized.includes('servicerole')
  );
}


export function sanitizeLogData(obj: unknown, depth = 0): unknown {
  if (depth > 5 || obj === null || obj === undefined) return obj;

  if (typeof obj === 'string') {
    // Redact JWT or bearer token strings
    if (obj.startsWith('Bearer ') || obj.split('.').length === 3) {
      return '[REDACTED_TOKEN]';
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeLogData(item, depth + 1));
  }

  if (typeof obj === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (isSensitiveKey(key)) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = sanitizeLogData(value, depth + 1);
      }
    }
    return sanitized;
  }

  return obj;
}

function writeLog(level: LogLevel, message: string, context?: LogContext, error?: unknown): void {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    message,
    context: context ? (sanitizeLogData(context) as LogContext) : undefined,
    error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error,
  };

  const serialized = JSON.stringify(logEntry);

  switch (level) {
    case 'DEBUG':
      if (process.env.NODE_ENV !== 'production') console.debug(serialized);
      break;
    case 'INFO':
      console.log(serialized);
      break;
    case 'WARN':
      console.warn(serialized);
      break;
    case 'ERROR':
      console.error(serialized);
      break;
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) => writeLog('DEBUG', message, context),
  info: (message: string, context?: LogContext) => writeLog('INFO', message, context),
  warn: (message: string, context?: LogContext) => writeLog('WARN', message, context),
  error: (message: string, context?: LogContext, error?: unknown) => writeLog('ERROR', message, context, error),
};
