import { prisma } from '../db';
import { randomUUID } from 'crypto';

export interface AuditParams {
  organizationId?: string | null;
  actorType: 'USER' | 'CONNECTOR' | 'SYSTEM';
  actorId: string;
  actorEmail?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  outcome: 'SUCCESS' | 'FAILURE' | 'DENIED';
  correlationId?: string;
  metadata?: Record<string, unknown>;
}

export async function logAuditEvent(params: AuditParams) {
  try {
    return await prisma.auditEvent.create({
      data: {
        organizationId: params.organizationId || null,
        actorType: params.actorType,
        actorId: params.actorId,
        actorEmail: params.actorEmail || null,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        outcome: params.outcome,
        correlationId: params.correlationId || `corr-${randomUUID().slice(0, 8)}`,
        metadata: JSON.stringify(params.metadata || {}),
      },
    });
  } catch (error) {
    console.error('CRITICAL: Failed to write audit event:', error);
  }
}

