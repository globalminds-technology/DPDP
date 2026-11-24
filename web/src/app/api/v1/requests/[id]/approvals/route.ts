import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const { decision, reason, approvalId } = body;

  const requiredPerm = approvalId ? 'REQUESTS_APPROVE' : 'REQUESTS_MANAGE';
  const { session, errorResponse } = await authorizeUser(requiredPerm);
  if (errorResponse) return errorResponse;

  if (approvalId) {
    // Deciding an existing approval
    const updated = await prisma.requestApproval.update({
      where: { id: approvalId },
      data: {
        decision,
        reason,
        decidedBy: session.email,
        decidedAt: new Date(),
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      actorType: 'USER',
      actorId: session.userId,
      actorEmail: session.email,
      action: `APPROVAL.${decision}`,
      targetType: 'REQUEST_APPROVAL',
      targetId: approvalId,
      outcome: 'SUCCESS',
      metadata: { requestId: params.id, decision, reason },
    });

    return NextResponse.json({ approval: updated });
  } else {
    // Creating a new approval request
    const approval = await prisma.requestApproval.create({
      data: {
        organizationId: session.organizationId,
        requestId: params.id,
        targetType: 'DATA_PRINCIPAL_REQUEST',
        targetId: params.id,
        requestedBy: session.email,
        decision: 'PENDING',
        reason,
      },
    });

    return NextResponse.json({ approval }, { status: 201 });
  }
}

