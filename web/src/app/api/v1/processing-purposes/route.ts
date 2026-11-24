import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('INVENTORY_VIEW');
  if (errorResponse) return errorResponse;

  const purposes = await prisma.processingPurpose.findMany({
    where: { organizationId: session.organizationId },
    include: {
      _count: {
        select: {
          inventoryItems: true,
          consentEvents: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ purposes });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('INVENTORY_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, description, lawfulBasis, owner } = await req.json();
  if (!name || !lawfulBasis || !owner) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const purpose = await prisma.processingPurpose.create({
    data: {
      organizationId: session.organizationId,
      name,
      description: description || '',
      lawfulBasis,
      owner,
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'PURPOSE.CREATE',
    targetType: 'PROCESSING_PURPOSE',
    targetId: purpose.id,
    outcome: 'SUCCESS',
    metadata: { name, lawfulBasis },
  });

  return NextResponse.json({ purpose }, { status: 201 });
}

