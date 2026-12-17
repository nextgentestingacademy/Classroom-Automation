import { db } from './db';
import { auditLogs, NewAuditLog } from './db/schema/audit_logs';
import { logger } from './logger';

export interface AuditEventParams {
  instituteId?: string;
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  ipAddress?: string;
  userAgent?: string;
  payloadBefore?: Record<string, unknown>;
  payloadAfter?: Record<string, unknown>;
}

/**
 * Persists an immutable audit log entry.
 * Errors in audit logging are logged to stderr but will not crash parent workflows.
 */
export async function recordAuditLog(event: AuditEventParams): Promise<void> {
  try {
    const entry: NewAuditLog = {
      instituteId: event.instituteId,
      actorId: event.actorId,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      payloadBefore: event.payloadBefore,
      payloadAfter: event.payloadAfter,
    };

    await db.insert(auditLogs).values(entry);

    logger.info('Audit event recorded', {
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      actorId: event.actorId,
      instituteId: event.instituteId,
    });
  } catch (error) {
    logger.error('Failed to persist audit log entry', { event }, error);
  }
}
