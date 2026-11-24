import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { updateRequestStatus, updateVerificationStatus } from '@/server/services/request-service';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, errorResponse } = await authorizeUser('REQUESTS_VIEW');
  if (errorResponse) return errorResponse;

  const request = await prisma.dataPrincipalRequest.findUnique({
    where: { id: params.id },
    include: {
      tasks: true,
      approvals: true,
      communications: {
        orderBy: { sentAt: 'desc' },
      },
      statusEvents: {
        orderBy: { occurredAt: 'desc' },
      },
    },
  });

  if (!request || request.organizationId !== session.organizationId) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }

  // Data Principal can only view their own request
  if (session.role === 'DATA_PRINCIPAL' && request.requesterEmail !== session.email) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json({ request });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, errorResponse } = await authorizeUser('REQUESTS_MANAGE');
  if (errorResponse) return errorResponse;

  const body = await req.json();

  if (body.status) {
    await updateRequestStatus(
      params.id,
      session.organizationId,
      body.status,
      session.userId,
      body.reason
    );
  }

  if (body.identityVerificationStatus) {
    await updateVerificationStatus(
      params.id,
      session.organizationId,
      body.identityVerificationStatus,
      session.userId,
      body.resolutionNotes
    );
  }

  const updated = await prisma.dataPrincipalRequest.findUnique({
    where: { id: params.id },
    include: {
      tasks: true,
      approvals: true,
      communications: true,
      statusEvents: {
        orderBy: { occurredAt: 'desc' },
      },
    },
  });

  return NextResponse.json({ request: updated });
}

