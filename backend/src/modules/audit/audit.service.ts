import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async getAuditEvents(orgId: string, limit = 50) {
    return this.prisma.auditEvent.findMany({
      where: { organizationId: orgId },
      orderBy: { occurredAt: 'desc' },
      take: limit,
    });
  }

  async logEvent(data: {
    organizationId?: string;
    actorType: string;
    actorId: string;
    actorEmail?: string;
    action: string;
    targetType: string;
    targetId: string;
    outcome: string;
    metadata?: any;
    correlationId?: string;
  }) {
    return this.prisma.auditEvent.create({
      data: {
        organizationId: data.organizationId || null,
        actorType: data.actorType,
        actorId: data.actorId,
        actorEmail: data.actorEmail || null,
        action: data.action,
        targetType: data.targetType,
        targetId: data.targetId,
        outcome: data.outcome,
        metadata: data.metadata ? (typeof data.metadata === 'string' ? data.metadata : JSON.stringify(data.metadata)) : '{}',
        correlationId: data.correlationId || null,
        occurredAt: new Date(),
      },
    });
  }
}
