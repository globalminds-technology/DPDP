import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('INVENTORY_VIEW');
  if (errorResponse) return errorResponse;

  const dataSources = await prisma.dataSource.findMany({
    where: { organizationId: session.organizationId },
    include: {
      _count: {
        select: {
          inventoryItems: true,
          connectorJobs: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ dataSources });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('SOURCES_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, sourceType, owner, config } = await req.json();
  if (!name || !sourceType || !owner) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const ds = await prisma.dataSource.create({
    data: {
      organizationId: session.organizationId,
      name,
      sourceType,
      owner,
      config: JSON.stringify(config || {}),
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'DATA_SOURCE.CREATE',
    targetType: 'DATA_SOURCE',
    targetId: ds.id,
    outcome: 'SUCCESS',
    metadata: { name, sourceType },
  });

  return NextResponse.json({ dataSource: ds }, { status: 201 });
}

