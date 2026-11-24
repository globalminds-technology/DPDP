import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class IncidentsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async getIncidents(orgId: string) {
    const incidents = await this.prisma.incident.findMany({
      where: { organizationId: orgId },
      include: {
        events: {
          orderBy: { occurredAt: 'desc' },
        },
        evidence: true,
      },
      orderBy: { discoveredAt: 'desc' },
    });

    return incidents.map((inc) => {
      const discoveredMs = new Date(inc.discoveredAt).getTime();
      const deadlineMs = discoveredMs + 72 * 60 * 60 * 1000;
      const nowMs = Date.now();
      const remainingMs = Math.max(0, deadlineMs - nowMs);
      const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
      const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

      return {
        ...inc,
        dpbiStatutoryWindow: '72 Hours (DPDP Section 9)',
        dpbiDeadline: new Date(deadlineMs).toISOString(),
        hoursRemaining: remainingHours,
        minutesRemaining: remainingMinutes,
        isOverdue: nowMs > deadlineMs && inc.status !== 'CLOSED',
      };
    });
  }

  async getIncidentById(id: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
      include: {
        organization: true,
        events: {
          orderBy: { occurredAt: 'desc' },
        },
        evidence: true,
      },
    });

    if (!incident) {
      throw new NotFoundException(`Incident "${id}" not found.`);
    }

    const discoveredMs = new Date(incident.discoveredAt).getTime();
    const deadlineMs = discoveredMs + 72 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const remainingMs = Math.max(0, deadlineMs - nowMs);

    return {
      ...incident,
      dpbiStatutoryWindow: '72 Hours',
      dpbiDeadline: new Date(deadlineMs).toISOString(),
      hoursRemaining: Math.floor(remainingMs / (1000 * 60 * 60)),
      minutesRemaining: Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60)),
    };
  }

  async createIncident(
    orgId: string,
    data: {
      title: string;
      description: string;
      severity: string;
      ownerId?: string;
    },
    reporterEmail: string,
  ) {
    const count = await this.prisma.incident.count({
      where: { organizationId: orgId },
    });

    const refNumber = `INC-2026-${String(count + 1).padStart(4, '0')}`;
    const discoveredAt = new Date();

    const incident = await this.prisma.incident.create({
      data: {
        organizationId: orgId,
        referenceNumber: refNumber,
        title: data.title,
        description: data.description,
        severity: data.severity || 'HIGH',
        status: 'TRIAGING',
        discoveredAt,
        ownerId: data.ownerId || reporterEmail,
        events: {
          create: {
            actorId: reporterEmail,
            eventType: 'DETECTION',
            description: `Incident detected and reported. 72-hour DPBI regulatory clock activated under Section 9.`,
          },
        },
      },
      include: {
        events: true,
      },
    });

    // Log tamper-evident audit entry
    await this.auditService.logEvent({
      organizationId: orgId,
      actorType: 'USER',
      actorId: reporterEmail,
      actorEmail: reporterEmail,
      action: 'INCIDENT.REPORT',
      targetType: 'INCIDENT',
      targetId: incident.id,
      outcome: 'SUCCESS',
      metadata: { referenceNumber: refNumber, severity: data.severity },
    });

    return incident;
  }

  async addEvent(
    incidentId: string,
    eventData: { eventType: string; description: string; actorId: string },
  ) {
    const incident = await this.getIncidentById(incidentId);

    const event = await this.prisma.incidentEvent.create({
      data: {
        incidentId,
        actorId: eventData.actorId,
        eventType: eventData.eventType,
        description: eventData.description,
      },
    });

    // Log audit event
    await this.auditService.logEvent({
      organizationId: incident.organizationId,
      actorType: 'USER',
      actorId: eventData.actorId,
      action: `INCIDENT.${eventData.eventType}`,
      targetType: 'INCIDENT',
      targetId: incidentId,
      outcome: 'SUCCESS',
      metadata: { description: eventData.description },
    });

    return event;
  }

  async updateStatus(incidentId: string, status: string, notes?: string) {
    const isClosing = status === 'CLOSED';

    return this.prisma.incident.update({
      where: { id: incidentId },
      data: {
        status,
        postIncidentNotes: notes || undefined,
        closedAt: isClosing ? new Date() : undefined,
      },
      include: {
        events: true,
        evidence: true,
      },
    });
  }

  async generateDpbiReport(incidentId: string) {
    const incident = await this.getIncidentById(incidentId);

    return {
      statutoryNoticeTitle: 'Official Breach Notification to the Data Protection Board of India (DPBI)',
      actReference: 'Digital Personal Data Protection Act, 2023 — Section 9',
      noticeId: `DPBI-NOTICE-${incident.referenceNumber}`,
      generatedAt: new Date().toISOString(),
      organization: {
        id: incident.organizationId,
        name: incident.organization.name,
      },
      incidentDetails: {
        referenceNumber: incident.referenceNumber,
        title: incident.title,
        severity: incident.severity,
        discoveredAt: incident.discoveredAt,
        deadline72Hours: incident.dpbiDeadline,
        hoursRemaining: incident.hoursRemaining,
        currentStatus: incident.status,
      },
      natureOfBreach: incident.description,
      containmentMeasures: incident.events.map((e) => ({
        phase: e.eventType,
        summary: e.description,
        timestamp: e.occurredAt,
      })),
      preservationHashEvidence: incident.evidence.map((ev) => ({
        classification: ev.classification,
        sha256Hash: ev.contentHash,
        storageLocator: ev.storageReference,
      })),
      regulatoryCertification:
        'This notification is submitted in strict accordance with the 72-hour reporting mandate of the DPDP Act 2023.',
    };
  }
}

