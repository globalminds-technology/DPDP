import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('RETENTION_VIEW');
  if (errorResponse) return errorResponse;

  const reviews = await prisma.retentionReview.findMany({
    where: {
      policy: {
        organizationId: session.organizationId,
      },
    },
    include: {
      policy: true,
    },
    orderBy: { startedAt: 'desc' },
  });

  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('RETENTION_MANAGE');
  if (errorResponse) return errorResponse;

  const { policyId, action } = await req.json();

  const policy = await prisma.retentionPolicy.findFirst({
    where: { id: policyId, organizationId: session.organizationId },
    include: { exceptions: { where: { status: 'ACTIVE' } } },
  });

  if (!policy) return NextResponse.json({ error: 'Policy not found' }, { status: 404 });

  if (action === 'START_DRY_RUN') {
    // Generate simulated candidate audit
    const simulatedCandidates = [
      { id: 'REC-2024-001', category: policy.scope, ageDays: policy.retentionDays + 45, legalHold: false },
      { id: 'REC-2024-002', category: policy.scope, ageDays: policy.retentionDays + 80, legalHold: false },
      { id: 'REC-2024-099', category: policy.scope, ageDays: policy.retentionDays + 120, legalHold: policy.exceptions.length > 0, holdReason: policy.exceptions[0]?.reason },
    ];

    const review = await prisma.retentionReview.create({
      data: {
        policyId: policy.id,
        status: 'IN_DRY_RUN',
        candidateCount: simulatedCandidates.length,
        candidateDetails: JSON.stringify(simulatedCandidates),
        reviewedBy: session.email,
      },
    });

    await logAuditEvent({
      organizationId: session.organizationId,
      actorType: 'USER',
      actorId: session.userId,
      actorEmail: session.email,
      action: 'RETENTION_REVIEW.DRY_RUN',
      targetType: 'RETENTION_REVIEW',
      targetId: review.id,
      outcome: 'SUCCESS',
      metadata: { policyId, candidateCount: simulatedCandidates.length },
    });

    return NextResponse.json({ review }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

