import { NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';

export async function GET() {
  try {
    const { session, errorResponse } = await authorizeUser('REPORTS_VIEW');
    if (errorResponse) return errorResponse;

    const orgId = session.organizationId;

    const [
      totalRequests,
      requestsByStatus,
      totalInventory,
      totalDataSources,
      totalPurposes,
      totalConnectors,
      activeConnectors,
      totalIncidents,
      openIncidents,
      retentionPolicies,
      recentAudits,
    ] = await Promise.all([
      prisma.dataPrincipalRequest.count({ where: { organizationId: orgId } }),
      prisma.dataPrincipalRequest.groupBy({
        by: ['status'],
        where: { organizationId: orgId },
        _count: true,
      }),
      prisma.dataInventoryItem.count({ where: { organizationId: orgId } }),
      prisma.dataSource.count({ where: { organizationId: orgId } }),
      prisma.processingPurpose.count({ where: { organizationId: orgId } }),
      prisma.connectorInstance.count({ where: { organizationId: orgId } }),
      prisma.connectorInstance.count({ where: { organizationId: orgId, status: 'ACTIVE' } }),
      prisma.incident.count({ where: { organizationId: orgId } }),
      prisma.incident.count({ where: { organizationId: orgId, status: { not: 'CLOSED' } } }),
      prisma.retentionPolicy.count({ where: { organizationId: orgId } }),
      prisma.auditEvent.count({ where: { organizationId: orgId } }),
    ]);

    return NextResponse.json({
      metrics: {
        requests: {
          total: totalRequests,
          byStatus: requestsByStatus.reduce((acc, curr) => {
            acc[curr.status] = curr._count;
            return acc;
          }, {} as Record<string, number>),
        },
        inventory: {
          totalItems: totalInventory,
          totalSources: totalDataSources,
          totalPurposes: totalPurposes,
        },
        connectors: {
          total: totalConnectors,
          active: activeConnectors,
        },
        incidents: {
          total: totalIncidents,
          open: openIncidents,
        },
        retention: {
          policies: retentionPolicies,
        },
        auditCount: recentAudits,
      },
    });
  } catch (err: any) {
    console.error('[reports/overview] Failed to fetch metrics:', err?.message);
    return NextResponse.json(
      { error: 'Failed to load compliance overview metrics' },
      { status: 500 }
    );
  }
}

