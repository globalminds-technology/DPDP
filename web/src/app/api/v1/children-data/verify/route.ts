import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('REQUESTS_APPROVE');
  if (errorResponse) return errorResponse;

  const { requestId, decision, notes } = await req.json();

  if (!requestId || !decision) {
    return NextResponse.json({ error: 'Missing requestId or decision' }, { status: 400 });
  }

  // Handle demo fallback
  if (requestId.startsWith('req-demo-minor')) {
    return NextResponse.json({
      success: true,
      message: `Parental consent proof for demo request ${requestId} marked as ${decision}.`,
      verificationStatus: decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED',
    });
  }

  const request = await prisma.dataPrincipalRequest.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }

  const newStatus = decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED';

  const updated = await prisma.dataPrincipalRequest.update({
    where: { id: requestId },
    data: {
      identityVerificationStatus: newStatus,
    },
  });

  await prisma.requestStatusEvent.create({
    data: {
      requestId: request.id,
      fromStatus: request.status,
      toStatus: request.status,
      actorId: session.userId,
      reason: `Section 9 Parental Consent verification ${newStatus}: ${notes || 'Verified by Compliance Officer'}`,
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'CONSENT.PARENTAL_VERIFIED',
    targetType: 'DATA_PRINCIPAL_REQUEST',
    targetId: request.id,
    outcome: 'SUCCESS',
    metadata: {
      decision,
      newStatus,
      notes,
      dpoEmail: session.email,
    },
  });

  return NextResponse.json({
    success: true,
    verificationStatus: newStatus,
    message: `Parental verification has been successfully set to ${newStatus}.`,
  });
}
