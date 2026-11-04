import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('INVENTORY_VIEW');
  if (errorResponse) return errorResponse;

  const events = await prisma.consentEvent.findMany({
    where: { organizationId: session.organizationId },
    include: {
      purpose: true,
      noticePublication: true,
    },
    orderBy: { occurredAt: 'desc' },
  });

  return NextResponse.json({ events });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('NOTICES_MANAGE');
  if (errorResponse) return errorResponse;

  const { subjectReference, purposeId, eventType, channel, noticePublicationId } = await req.json();

  const event = await prisma.consentEvent.create({
    data: {
      organizationId: session.organizationId,
      subjectReference,
      purposeId,
      eventType: eventType || 'GRANTED',
      channel: channel || 'WEB_PORTAL',
      noticePublicationId: noticePublicationId || null,
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: `CONSENT.${eventType || 'GRANTED'}`,
    targetType: 'CONSENT_EVENT',
    targetId: event.id,
    outcome: 'SUCCESS',
    metadata: { subjectReference, purposeId, eventType },
  });

  return NextResponse.json({ event }, { status: 201 });
}

