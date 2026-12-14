import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { randomUUID } from 'crypto';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('CONNECTORS_MANAGE');
  if (errorResponse) return errorResponse;

  const { connectorId, dataSourceId, jobType, queryTarget } = await req.json();

  let connector = null;
  const isPlatformAdmin = session.role === 'PLATFORM_ADMIN';

  if (connectorId && connectorId !== 'conn-demo-01') {
    connector = await prisma.connectorInstance.findFirst({
      where: isPlatformAdmin
        ? { id: connectorId }
        : { id: connectorId, organizationId: session.organizationId },
    });
  }

  if (!connector) {
    connector =
      (await prisma.connectorInstance.findFirst({
        where: isPlatformAdmin
          ? { status: 'ACTIVE' }
          : { organizationId: session.organizationId, status: 'ACTIVE' },
      })) ||
      (await prisma.connectorInstance.findFirst({
        where: isPlatformAdmin
          ? {}
          : { organizationId: session.organizationId },
      }));
  }

  if (!connector) return NextResponse.json({ error: 'No enrolled connector found' }, { status: 404 });

  const targetOrgId = connector.organizationId;

  let dsId = dataSourceId;
  if (!dsId) {
    let defaultDs = await prisma.dataSource.findFirst({
      where: { organizationId: targetOrgId },
    });
    if (!defaultDs) {
      const org = await prisma.organization.findUnique({
        where: { id: targetOrgId },
        select: { name: true },
      });
      defaultDs = await prisma.dataSource.create({
        data: {
          organizationId: targetOrgId,
          name: `${org?.name || 'Customer'} Primary In-VPC Database`,
          sourceType: 'DATABASE',
          owner: 'Appointed DPO',
          status: 'ACTIVE',
          config: JSON.stringify({ host: '10.0.1.5', port: 5432, database: 'production_db' }),
        },
      });
    }
    dsId = defaultDs.id;
  }

  const job = await prisma.connectorJob.create({
    data: {
      organizationId: targetOrgId,
      connectorInstanceId: connector.id,
      dataSourceId: dsId,
      jobType: jobType || 'READ_ONLY_SEARCH',
      status: 'PENDING',
      scopeDescriptor: JSON.stringify({
        queryTarget: queryTarget || 'priya.sharma@example.com',
        allowlistedTables: ['employees', 'contacts', 'consents'],
        readOnly: true,
      }),
      requestedBy: session.email,
      idempotencyKey: `test-${randomUUID().slice(0, 8)}`,
    },
  });

  await prisma.connectorJobEvent.create({
    data: {
      jobId: job.id,
      eventType: 'PENDING',
      details: `Test job queued for connector '${connector.name}' by ${session.email}`,
      occurredAt: new Date(),
    },
  });

  await logAuditEvent({
    organizationId: targetOrgId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'CONNECTOR.TRIGGER_JOB',
    targetType: 'CONNECTOR_JOB',
    targetId: job.id,
    outcome: 'SUCCESS',
    metadata: { jobType: job.jobType, connectorId: connector.id },
  });

  return NextResponse.json({ success: true, job }, { status: 201 });
}

