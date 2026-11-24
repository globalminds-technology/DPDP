import { NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';

export async function GET() {
  try {
    const { session, errorResponse } = await authorizeUser('CONNECTORS_MANAGE');
    if (errorResponse) return errorResponse;

    const whereClause = session.role === 'PLATFORM_ADMIN'
      ? {}
      : { organizationId: session.organizationId };

    const jobs = await prisma.connectorJob.findMany({
      where: whereClause,
      include: {
        dataSource: {
          select: { name: true, sourceType: true },
        },
        connectorInstance: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });

    return NextResponse.json({ jobs });
  } catch (error: any) {
    console.error('Error fetching connector jobs:', error);
    return NextResponse.json({ error: 'Failed to load connector jobs' }, { status: 500 });
  }
}
