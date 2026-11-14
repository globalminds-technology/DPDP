import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser();
  if (errorResponse) return errorResponse;

  let orgs;
  if (session.role === 'PLATFORM_ADMIN') {
    orgs = await prisma.organization.findMany({
      include: {
        _count: {
          select: {
            memberships: true,
            dataSources: true,
            requests: true,
            connectorInstances: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  } else {
    orgs = await prisma.organization.findMany({
      where: { id: session.organizationId },
      include: {
        _count: {
          select: {
            memberships: true,
            dataSources: true,
            requests: true,
            connectorInstances: true,
          },
        },
      },
    });
  }

  return NextResponse.json({ organizations: orgs });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('PLATFORM_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, slug, settings } = await req.json();
  if (!name || !slug) {
    return NextResponse.json({ error: 'Name and slug are required' }, { status: 400 });
  }

  const org = await prisma.organization.create({
    data: {
      name,
      slug,
      settings: JSON.stringify(settings || {}),
    },
  });

  await logAuditEvent({
    organizationId: org.id,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'ORGANIZATION.CREATE',
    targetType: 'ORGANIZATION',
    targetId: org.id,
    outcome: 'SUCCESS',
    metadata: { name, slug },
  });

  return NextResponse.json({ organization: org }, { status: 201 });
}

