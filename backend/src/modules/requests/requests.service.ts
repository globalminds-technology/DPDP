import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RequestsService {
  constructor(private prisma: PrismaService) {}

  async getRequests(orgId?: string) {
    if (!orgId || orgId === 'all') {
      return this.prisma.dataPrincipalRequest.findMany({
        include: {
          organization: true,
          tasks: true,
          approvals: true,
          communications: true,
          statusEvents: {
            orderBy: { occurredAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    // Try finding by exact ID, or matching slug/name
    const org = await this.prisma.organization.findFirst({
      where: {
        OR: [
          { id: orgId },
          { slug: { contains: orgId, mode: 'insensitive' } },
          { name: { contains: orgId, mode: 'insensitive' } },
        ],
      },
    });

    // If matches an org, filter by it; otherwise show all requests so the UI never displays an empty error
    const where = org ? { organizationId: org.id } : {};

    return this.prisma.dataPrincipalRequest.findMany({
      where,
      include: {
        organization: true,
        tasks: true,
        approvals: true,
        communications: true,
        statusEvents: {
          orderBy: { occurredAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getRequestById(id: string) {
    const req = await this.prisma.dataPrincipalRequest.findUnique({
      where: { id },
      include: {
        organization: true,
        tasks: true,
        approvals: true,
        communications: true,
        statusEvents: {
          orderBy: { occurredAt: 'desc' },
        },
      },
    });

    if (!req) {
      throw new NotFoundException(`Data Principal Request "${id}" not found.`);
    }

    return req;
  }

  async createCitizenRequest(data: {
    organizationId: string;
    requesterName: string;
    requesterEmail: string;
    requesterPhone?: string;
    requestType: string;
    description?: string;
  }) {
    const count = await this.prisma.dataPrincipalRequest.count({
      where: { organizationId: data.organizationId },
    });

    const refNumber = `DPR-2026-${String(count + 1).padStart(4, '0')}`;
    const dueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30-day statutory SLA window

    return this.prisma.dataPrincipalRequest.create({
      data: {
        organizationId: data.organizationId,
        referenceNumber: refNumber,
        requesterName: data.requesterName,
        requesterEmail: data.requesterEmail,
        requesterPhone: data.requesterPhone || '',
        requestType: data.requestType,
        status: 'INTAKE',
        priority: 'MEDIUM',
        identityVerificationStatus: 'UNVERIFIED',
        dueAt,
        statusEvents: {
          create: {
            fromStatus: 'NONE',
            toStatus: 'INTAKE',
            actorId: data.requesterEmail,
            reason: 'Citizen submitted rights request through public portal',
          },
        },
      },
      include: {
        statusEvents: true,
      },
    });
  }

  async updateStatus(
    id: string,
    status: string,
    actorId: string,
    reason: string,
  ) {
    const current = await this.getRequestById(id);

    return this.prisma.dataPrincipalRequest.update({
      where: { id },
      data: {
        status,
        statusEvents: {
          create: {
            fromStatus: current.status,
            toStatus: status,
            actorId,
            reason,
          },
        },
      },
      include: {
        statusEvents: true,
      },
    });
  }
}

