import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { randomUUID } from 'crypto';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, errorResponse } = await authorizeUser('REQUESTS_VIEW');
  if (errorResponse) return errorResponse;

  const request = await prisma.dataPrincipalRequest.findUnique({
    where: { id: params.id, organizationId: session.organizationId },
  });

  if (!request) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }

  // Find jobs associated with this request's referenceNumber or email
  const allJobs = await prisma.connectorJob.findMany({
    where: { organizationId: session.organizationId },
    include: {
      connectorInstance: { select: { name: true, version: true, status: true } },
      dataSource: { select: { name: true, sourceType: true } },
      events: { orderBy: { occurredAt: 'desc' } },
    },
    orderBy: { createdAt: 'desc' },
    take: 15,
  });

  const matchingJobs = allJobs.filter((j) => {
    try {
      const scope = JSON.parse(j.scopeDescriptor || '{}');
      return (
        scope.requestId === request.id ||
        scope.referenceNumber === request.referenceNumber ||
        scope.queryTarget === request.requesterEmail
      );
    } catch {
      return false;
    }
  });

  return NextResponse.json({
    jobs: matchingJobs.map((j) => {
      let resultMeta: any = null;
      try {
        if (j.resultMetadata) resultMeta = JSON.parse(j.resultMetadata);
      } catch {}
      return {
        id: j.id,
        jobType: j.jobType,
        status: j.status,
        connectorName: j.connectorInstance.name,
        dataSourceName: j.dataSource.name,
        resultMetadata: resultMeta,
        createdAt: j.createdAt,
        completedAt: j.completedAt,
      };
    }),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, errorResponse } = await authorizeUser('REQUESTS_MANAGE');
  if (errorResponse) return errorResponse;

  const { jobType } = await req.json();
  const validJobTypes = ['READ_ONLY_SEARCH', 'APPROVAL_GATED_ERASURE', 'DISCOVERY'];
  const targetJobType = validJobTypes.includes(jobType) ? jobType : 'READ_ONLY_SEARCH';

  const request = await prisma.dataPrincipalRequest.findUnique({
    where: { id: params.id, organizationId: session.organizationId },
    include: { organization: true },
  });

  if (!request) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }

  // Security Gate: Deletion requires identity verification
  if (targetJobType === 'APPROVAL_GATED_ERASURE' && request.identityVerificationStatus !== 'VERIFIED') {
    return NextResponse.json(
      {
        error: 'IDENTITY_NOT_VERIFIED',
        message: 'Under DPDP Section 12, citizen identity must be marked as VERIFIED before executing destructive database erasure.',
      },
      { status: 400 }
    );
  }

  // 1. Locate active connector instance for this organization
  let connector = await prisma.connectorInstance.findFirst({
    where: { organizationId: session.organizationId, status: 'ACTIVE' },
    orderBy: { lastSeenAt: 'desc' },
  });

  if (!connector) {
    connector = await prisma.connectorInstance.findFirst({
      where: { organizationId: session.organizationId },
    });
  }

  // Fallback for platform super admins / demo environments
  if (!connector && session.role === 'PLATFORM_ADMIN') {
    connector = await prisma.connectorInstance.findFirst({
      where: { status: 'ACTIVE' },
    });
  }

  if (!connector) {
    return NextResponse.json(
      {
        error: 'NO_ACTIVE_CONNECTOR',
        message: 'No on-premise Data Connector node is currently enrolled or active for this organization.',
      },
      { status: 400 }
    );
  }

  // 2. Locate data source
  let dataSource = await prisma.dataSource.findFirst({
    where: { organizationId: connector.organizationId },
  });

  if (!dataSource) {
    dataSource = await prisma.dataSource.findFirst();
  }

  if (!dataSource) {
    return NextResponse.json({ error: 'No data source registered' }, { status: 400 });
  }

  // 3. Create Connector Job directly targeted at this citizen
  const scopeDescriptor = {
    queryTarget: request.requesterEmail,
    requesterName: request.requesterName,
    requestId: request.id,
    referenceNumber: request.referenceNumber,
    targetId: `CITIZEN-${request.referenceNumber.replace(/[^0-9]/g, '').slice(-4)}`,
    table: 'customer_accounts',
    idColumn: 'email',
    maskOnly: true,
    readOnly: targetJobType === 'READ_ONLY_SEARCH',
  };

  const job = await prisma.connectorJob.create({
    data: {
      organizationId: connector.organizationId,
      connectorInstanceId: connector.id,
      dataSourceId: dataSource.id,
      jobType: targetJobType,
      status: 'PENDING',
      scopeDescriptor: JSON.stringify(scopeDescriptor),
      requestedBy: session.email,
      idempotencyKey: `req-${request.id.slice(0, 8)}-${Date.now()}`,
    },
  });

  await prisma.connectorJobEvent.create({
    data: {
      jobId: job.id,
      eventType: 'PENDING',
      details: `Direct citizen dispatch for ${request.requesterName} (${request.requesterEmail}) [Type: ${targetJobType}]`,
      occurredAt: new Date(),
    },
  });

  // 4. Record as an operational Task on the Request
  await prisma.requestTask.create({
    data: {
      requestId: request.id,
      title: `Data Connector: ${targetJobType === 'APPROVAL_GATED_ERASURE' ? 'Database Erasure Execution' : 'Personal Data Discovery Search'}`,
      description: `Dispatched to node '${connector.name}' targeting ${request.requesterEmail}. Job ID: ${job.id}`,
      assignedTo: session.email,
      status: 'IN_PROGRESS',
    },
  });

  // 5. Update request status to EXECUTING if currently in INTAKE
  if (request.status === 'INTAKE' || request.status === 'IN_REVIEW') {
    await prisma.dataPrincipalRequest.update({
      where: { id: request.id },
      data: { status: 'EXECUTING' },
    });
  }

  // 6. Audit logging
  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'DATA_PRINCIPAL_REQUEST.CONNECTOR_DISPATCH',
    targetType: 'DATA_PRINCIPAL_REQUEST',
    targetId: request.id,
    outcome: 'SUCCESS',
    metadata: {
      referenceNumber: request.referenceNumber,
      jobId: job.id,
      jobType: targetJobType,
      targetEmail: request.requesterEmail,
      connectorName: connector.name,
    },
  });

  return NextResponse.json({
    success: true,
    jobId: job.id,
    jobType: targetJobType,
    connectorName: connector.name,
    targetEmail: request.requesterEmail,
    status: 'PENDING',
    message: `Job ${job.id} dispatched to on-premise node '${connector.name}'. Connector will execute and return results within 5 seconds.`,
  });
}
