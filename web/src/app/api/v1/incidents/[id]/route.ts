import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, errorResponse } = await authorizeUser('INCIDENTS_MANAGE');
  if (errorResponse) return errorResponse;

  const { status, eventType, eventDescription, postIncidentNotes } = await req.json();

  const updateData: any = {};
  if (status) {
    updateData.status = status;
    if (status === 'CLOSED') {
      updateData.closedAt = new Date();
      updateData.postIncidentNotes = postIncidentNotes;
    }
  }

  const updated = await prisma.incident.update({
    where: { id: params.id, organizationId: session.organizationId },
    data: updateData,
  });

  if (eventType && eventDescription) {
    await prisma.incidentEvent.create({
      data: {
        incidentId: params.id,
        actorId: session.email,
        eventType,
        description: eventDescription,
      },
    });
  }

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'INCIDENT.UPDATE',
    targetType: 'INCIDENT',
    targetId: params.id,
    outcome: 'SUCCESS',
    metadata: { status, eventType },
  });

  return NextResponse.json({ incident: updated });
}

