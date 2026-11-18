import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';
import { NotificationService } from '@/server/notifications/email-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('INCIDENTS_VIEW');
  if (errorResponse) return errorResponse;

  const incidents = await prisma.incident.findMany({
    where: { organizationId: session.organizationId },
    include: {
      events: {
        orderBy: { occurredAt: 'desc' },
      },
      evidence: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ incidents });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('INCIDENTS_MANAGE');
  if (errorResponse) return errorResponse;

  const { title, description, severity, ownerId } = await req.json();

  const count = await prisma.incident.count({
    where: { organizationId: session.organizationId },
  });
  const ref = `INC-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

  const incident = await prisma.incident.create({
    data: {
      organizationId: session.organizationId,
      referenceNumber: ref,
      title,
      description,
      severity: severity || 'MEDIUM',
      status: 'REPORTED',
      ownerId: ownerId || session.email,
    },
  });

  await prisma.incidentEvent.create({
    data: {
      incidentId: incident.id,
      actorId: session.email,
      eventType: 'DETECTION',
      description: 'Incident formally registered in DPDP portal.',
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'INCIDENT.CREATE',
    targetType: 'INCIDENT',
    targetId: incident.id,
    outcome: 'SUCCESS',
    metadata: { referenceNumber: ref, severity },
  });

  // Automated DPO Urgent Incident Alert
  try {
    const org = await prisma.organization.findUnique({
      where: { id: session.organizationId },
      select: { name: true },
    });

    const membership = await prisma.organizationMembership.findFirst({
      where: {
        organizationId: session.organizationId,
        role: { in: ['DPO', 'ORG_ADMIN'] },
      },
      include: { user: true },
    });

    const dpoEmail = membership?.user?.email || session.email;
    await NotificationService.sendDpoBreachAlertEmail({
      dpoEmail,
      orgName: org?.name || 'DPDP Data Fiduciary',
      incidentTitle: title,
      severity: severity || 'MEDIUM',
      referenceNumber: ref,
      organizationId: session.organizationId,
    });
  } catch (notifErr: any) {
    console.warn('[Incidents] Notification alert error:', notifErr.message);
  }

  return NextResponse.json({ incident }, { status: 201 });
}

