import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, errorResponse } = await authorizeUser('REQUESTS_MANAGE');
  if (errorResponse) return errorResponse;

  const { subject, message, channel } = await req.json();

  const comm = await prisma.requestCommunication.create({
    data: {
      requestId: params.id,
      channel: channel || 'PORTAL',
      direction: 'OUTBOUND',
      sender: session.email,
      subject,
      message,
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'REQUEST_COMMUNICATION.SEND',
    targetType: 'REQUEST_COMMUNICATION',
    targetId: comm.id,
    outcome: 'SUCCESS',
    metadata: { requestId: params.id, subject },
  });

  return NextResponse.json({ communication: comm }, { status: 201 });
}

