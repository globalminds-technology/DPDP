import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('RETENTION_VIEW');
  if (errorResponse) return errorResponse;

  const policies = await prisma.retentionPolicy.findMany({
    where: { organizationId: session.organizationId },
    include: {
      reviews: {
        orderBy: { startedAt: 'desc' },
        take: 3,
      },
      exceptions: {
        where: { status: 'ACTIVE' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ policies });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('RETENTION_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, scope, retentionDays, reviewInterval, owner } = await req.json();

  const policy = await prisma.retentionPolicy.create({
    data: {
      organizationId: session.organizationId,
      name,
      scope,
      retentionDays: Number(retentionDays) || 365,
      reviewInterval: reviewInterval || 'ANNUAL',
      owner: owner || session.email,
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'RETENTION_POLICY.CREATE',
    targetType: 'RETENTION_POLICY',
    targetId: policy.id,
    outcome: 'SUCCESS',
    metadata: { name, retentionDays },
  });

  return NextResponse.json({ policy }, { status: 201 });
}

