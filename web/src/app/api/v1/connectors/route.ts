import { NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('CONNECTORS_MANAGE');
  if (errorResponse) return errorResponse;

  const whereClause = session.role === 'PLATFORM_ADMIN'
    ? {}
    : { organizationId: session.organizationId };

  const connectors = await prisma.connectorInstance.findMany({
    where: whereClause,
    include: {
      organization: {
        select: { name: true, slug: true },
      },
      _count: {
        select: { jobs: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const formatted = connectors.map((c) => {
    let caps = [];
    try {
      caps = JSON.parse(c.capabilities || '[]');
    } catch {
      caps = [];
    }
    return {
      id: c.id,
      name: c.name,
      version: c.version,
      status: c.status,
      capabilities: caps,
      lastSeenAt: c.lastSeenAt,
      createdAt: c.createdAt,
      organizationName: c.organization.name,
      totalJobs: c._count.jobs,
    };
  });

  return NextResponse.json({ connectors: formatted });
}

