import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('INVENTORY_VIEW');
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const category = url.searchParams.get('category');
  const sourceId = url.searchParams.get('sourceId');

  const whereClause: any = { organizationId: session.organizationId };
  if (category) whereClause.dataCategory = category;
  if (sourceId) whereClause.dataSourceId = sourceId;

  const items = await prisma.dataInventoryItem.findMany({
    where: whereClause,
    include: {
      dataSource: true,
      processingPurpose: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('INVENTORY_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, dataSourceId, purposeId, dataCategory, storageLocation, retentionPeriod, reviewDate } =
    await req.json();

  if (!name || !dataSourceId || !dataCategory || !storageLocation) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Ensure dataSource belongs to session org
  const ds = await prisma.dataSource.findFirst({
    where: { id: dataSourceId, organizationId: session.organizationId },
  });
  if (!ds) return NextResponse.json({ error: 'Invalid data source' }, { status: 400 });

  const item = await prisma.dataInventoryItem.create({
    data: {
      organizationId: session.organizationId,
      name,
      dataSourceId,
      purposeId: purposeId || null,
      dataCategory,
      storageLocation,
      retentionPeriod: retentionPeriod || 'Default Statutory',
      reviewDate: reviewDate ? new Date(reviewDate) : null,
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'INVENTORY.ITEM_CREATE',
    targetType: 'DATA_INVENTORY_ITEM',
    targetId: item.id,
    outcome: 'SUCCESS',
    metadata: { name, dataCategory, dataSourceId },
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('INVENTORY_MANAGE');
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing item id' }, { status: 400 });
  }

  await prisma.dataInventoryItem.deleteMany({
    where: { id, organizationId: session.organizationId },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'INVENTORY.ITEM_DELETE',
    targetType: 'DATA_INVENTORY_ITEM',
    targetId: id,
    outcome: 'SUCCESS',
  });

  return NextResponse.json({ success: true });
}

