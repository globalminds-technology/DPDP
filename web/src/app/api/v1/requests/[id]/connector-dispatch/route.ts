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

  const body = await req.json();
  const { jobType, updates: requestedUpdatesOverride } = body;
  const validJobTypes = ['READ_ONLY_SEARCH', 'APPROVAL_GATED_ERASURE', 'APPROVAL_GATED_CORRECTION', 'DISCOVERY'];
  const targetJobType = validJobTypes.includes(jobType) ? jobType : 'READ_ONLY_SEARCH';

  const request = await prisma.dataPrincipalRequest.findUnique({
    where: { id: params.id, organizationId: session.organizationId },
    include: { organization: true, approvals: true },
  });

  if (!request) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }

  // Security Gate 1: Write operations require identity verification + confirmed DB record match
  if (targetJobType === 'APPROVAL_GATED_ERASURE' || targetJobType === 'APPROVAL_GATED_CORRECTION') {
    if (request.identityVerificationStatus !== 'VERIFIED') {
      return NextResponse.json(
        {
          error: 'IDENTITY_NOT_VERIFIED',
          message: 'Under DPDP Section 12, citizen identity must be marked as VERIFIED before modifying or erasing database records.',
        },
        { status: 400 }
      );
    }

    let flaggedZeroMatch = false;
    let hasConfirmedMatch = false;
    try {
      const parsedNotes = JSON.parse(request.resolutionNotes || '{}');
      if (parsedNotes?.flaggedAsPotentialFake === true || parsedNotes?.lastSearchMatchCount === 0) {
        flaggedZeroMatch = true;
      }
      if (typeof parsedNotes?.lastSearchMatchCount === 'number' && parsedNotes.lastSearchMatchCount > 0) {
        hasConfirmedMatch = true;
      }
    } catch {}

    if (flaggedZeroMatch) {
      return NextResponse.json(
        {
          error: 'NO_CUSTOMER_RECORD_FOUND',
          message: '0 matching records found in customer database. This request is flagged as a potential fake or invalid request and cannot be executed.',
        },
        { status: 400 }
      );
    }

    if (!hasConfirmedMatch) {
      return NextResponse.json(
        {
          error: 'SCAN_REQUIRED_FIRST',
          message: 'Run "Scan Database Records" first to confirm this citizen exists in the customer database before executing updates or erasure.',
        },
        { status: 400 }
      );
    }
  }

  // Security Gate 2: Correction requires DPO Dual-Approval and valid update fields
  let correctionUpdates: Record<string, string> | undefined;
  if (targetJobType === 'APPROVAL_GATED_CORRECTION') {
    const hasDpoApproval = request.approvals?.some((a) => a.decision === 'APPROVED');
    if (!hasDpoApproval) {
      return NextResponse.json(
        {
          error: 'DPO_APPROVAL_REQUIRED',
          message: 'Under DPDP Section 12, Data Protection Officer (DPO) approval is required before dispatching database correction.',
        },
        { status: 400 }
      );
    }

    let rawUpdates: Record<string, unknown> = requestedUpdatesOverride || {};
    if (!requestedUpdatesOverride && request.resolutionNotes) {
      try {
        const parsed = JSON.parse(request.resolutionNotes);
        if (parsed.correction?.requestedChanges) {
          rawUpdates = parsed.correction.requestedChanges;
        }
      } catch {}
    }

    const allowedKeys = ['full_name', 'phone_number', 'city', 'pan_number'];
    const cleanUpdates: Record<string, string> = {};
    for (const key of allowedKeys) {
      const val = rawUpdates[key];
      if (typeof val === 'string' && val.trim()) {
        cleanUpdates[key] = val.trim();
      }
    }

    if (Object.keys(cleanUpdates).length === 0) {
      return NextResponse.json(
        {
          error: 'NO_CORRECTION_FIELDS',
          message: 'No valid correction fields (full_name, phone_number, city, pan_number) found for this request.',
        },
        { status: 400 }
      );
    }
    correctionUpdates = cleanUpdates;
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

  // 2. Locate data source (prioritize primary relational database store)
  let dataSource = await prisma.dataSource.findFirst({
    where: {
      organizationId: connector.organizationId,
      sourceType: { in: ['DATABASE', 'POSTGRESQL', 'MYSQL'] },
    },
  });

  if (!dataSource) {
    dataSource = await prisma.dataSource.findFirst({
      where: { organizationId: connector.organizationId },
    });
  }

  if (!dataSource) {
    dataSource = await prisma.dataSource.findFirst();
  }

  if (!dataSource) {
    return NextResponse.json({ error: 'No data source registered' }, { status: 400 });
  }

  // 3. Extract saved PII Data Map (Technique 1) & create Connector Job targeted at this citizen
  let mappedTables: Array<{ name: string; columns?: string[]; personalDataColumns: string[] }> = [];
  try {
    const parsedConfig = JSON.parse(dataSource.config || '{}');
    if (Array.isArray(parsedConfig.piiTables)) {
      mappedTables = parsedConfig.piiTables;
    }
  } catch {}

  const scopeDescriptor = {
    queryTarget: request.requesterEmail,
    requesterName: request.requesterName,
    requestId: request.id,
    referenceNumber: request.referenceNumber,
    targetId: request.requesterEmail,
    table: mappedTables[0]?.name || 'customer_accounts',
    idColumn: 'email',
    ...(mappedTables.length > 0 ? { mappedTables } : {}),
    maskOnly: true,
    readOnly: targetJobType === 'READ_ONLY_SEARCH',
    ...(correctionUpdates ? { updates: correctionUpdates } : {}),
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
      title: `Data Connector: ${
        targetJobType === 'APPROVAL_GATED_ERASURE'
          ? 'Database Erasure Execution'
          : targetJobType === 'APPROVAL_GATED_CORRECTION'
          ? 'Database Record Correction (Sec. 12)'
          : 'Personal Data Discovery Search'
      }`,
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
