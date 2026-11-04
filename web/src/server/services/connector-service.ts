import { prisma } from '../db';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'crypto';
import { logAuditEvent } from '../audit/audit-service';

export async function enrollConnector(
  organizationId: string,
  name: string,
  capabilities: string[],
  enrolledBy: string
) {
  // Generate random 32-char high-entropy machine token
  const rawToken = `dpdp-node-${randomBytes(24).toString('hex')}`;
  const tokenHash = await bcrypt.hash(rawToken, 10);

  const instance = await prisma.connectorInstance.create({
    data: {
      organizationId,
      name,
      machineTokenHash: tokenHash,
      capabilities: JSON.stringify(capabilities),
      status: 'ENROLLED',
    },
  });

  await logAuditEvent({
    organizationId,
    actorType: 'USER',
    actorId: enrolledBy,
    action: 'CONNECTOR.ENROLL',
    targetType: 'CONNECTOR_INSTANCE',
    targetId: instance.id,
    outcome: 'SUCCESS',
    metadata: { name, capabilities },
  });

  return {
    connectorId: instance.id,
    name: instance.name,
    token: rawToken, // Delivered only once upon enrollment
  };
}

export async function pollConnectorJobs(connectorId: string, organizationId: string) {
  // Return pending jobs assigned to this connector or eligible for it
  const jobs = await prisma.connectorJob.findMany({
    where: {
      organizationId,
      connectorInstanceId: connectorId,
      status: 'PENDING',
    },
    include: {
      dataSource: true,
    },
    take: 5,
  });

  return jobs.map((j) => ({
    jobId: j.id,
    jobType: j.jobType,
    dataSource: {
      id: j.dataSource.id,
      name: j.dataSource.name,
      sourceType: j.dataSource.sourceType,
      config: JSON.parse(j.dataSource.config || '{}'),
    },
    scopeDescriptor: JSON.parse(j.scopeDescriptor || '{}'),
    idempotencyKey: j.idempotencyKey,
    createdAt: j.createdAt,
  }));
}

export async function claimConnectorJob(jobId: string, connectorId: string) {
  const job = await prisma.connectorJob.findUnique({
    where: { id: jobId },
  });

  if (!job || job.connectorInstanceId !== connectorId) {
    throw new Error('Job not found or not assigned to this connector');
  }

  if (job.status !== 'PENDING') {
    throw new Error(`Job cannot be claimed from status: ${job.status}`);
  }

  const updated = await prisma.connectorJob.update({
    where: { id: jobId },
    data: {
      status: 'CLAIMED',
      startedAt: new Date(),
    },
  });

  await prisma.connectorJobEvent.create({
    data: {
      jobId,
      eventType: 'CLAIMED',
      details: 'Connector claimed job for execution',
      occurredAt: new Date(),
    },
  });

  return updated;
}

export async function submitConnectorResult(
  jobId: string,
  connectorId: string,
  resultStatus: 'COMPLETED' | 'FAILED',
  resultMetadata: Record<string, unknown>,
  details?: string
) {
  const job = await prisma.connectorJob.findUnique({
    where: { id: jobId },
  });

  if (!job || job.connectorInstanceId !== connectorId) {
    throw new Error('Job not found or not assigned to this connector');
  }

  const updated = await prisma.connectorJob.update({
    where: { id: jobId },
    data: {
      status: resultStatus,
      completedAt: new Date(),
      resultMetadata: JSON.stringify(resultMetadata),
    },
  });

  await prisma.connectorJobEvent.create({
    data: {
      jobId,
      eventType: resultStatus === 'COMPLETED' ? 'RESULT_SUBMITTED' : 'FAILED',
      details: details || `Result submitted with status: ${resultStatus}`,
      occurredAt: new Date(),
    },
  });

  await logAuditEvent({
    organizationId: job.organizationId,
    actorType: 'CONNECTOR',
    actorId: connectorId,
    action: `CONNECTOR.JOB_${resultStatus}`,
    targetType: 'CONNECTOR_JOB',
    targetId: jobId,
    outcome: resultStatus === 'COMPLETED' ? 'SUCCESS' : 'FAILURE',
    metadata: { jobType: job.jobType, resultMetadata },
  });

  return updated;
}

export async function revokeConnector(
  connectorId: string,
  organizationId: string,
  revokedBy: string,
  reason: string
) {
  const updated = await prisma.connectorInstance.update({
    where: { id: connectorId, organizationId },
    data: {
      status: 'REVOKED',
      revokedAt: new Date(),
    },
  });

  await logAuditEvent({
    organizationId,
    actorType: 'USER',
    actorId: revokedBy,
    action: 'CONNECTOR.REVOKE',
    targetType: 'CONNECTOR_INSTANCE',
    targetId: connectorId,
    outcome: 'SUCCESS',
    metadata: { reason },
  });

  return updated;
}

