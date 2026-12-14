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

  // Automatically persist discovered PII Data Map onto DataSource.config (Technique 1: Scan Once, Query Mapped Tables)
  if (
    job.jobType === 'DISCOVERY' &&
    resultStatus === 'COMPLETED' &&
    Array.isArray(resultMetadata.tables)
  ) {
    try {
      const ds = await prisma.dataSource.findUnique({
        where: { id: job.dataSourceId },
        select: { config: true },
      });
      const existingConfig = JSON.parse(ds?.config || '{}');
      const piiTables = (resultMetadata.tables as any[])
        .filter((t) => t?.name && Array.isArray(t.personalDataColumns) && t.personalDataColumns.length > 0)
        .map((t) => ({
          name: String(t.name),
          columns: Array.isArray(t.columns) ? t.columns.map(String) : [],
          personalDataColumns: t.personalDataColumns.map(String),
        }));

      await prisma.dataSource.update({
        where: { id: job.dataSourceId },
        data: {
          config: JSON.stringify({
            ...existingConfig,
            piiTables,
            piiMapUpdatedAt: new Date().toISOString(),
          }),
        },
      });
    } catch (mapErr: any) {
      console.warn('[ConnectorService] Failed to persist PII Data Map:', mapErr.message);
    }
  }

  // Automatically sync linked DataPrincipalRequest, tasks, status timeline, and citizen notice
  try {
    const scope = JSON.parse(job.scopeDescriptor || '{}');
    const requestId = scope.requestId as string | undefined;
    if (requestId) {
      await prisma.requestTask.updateMany({
        where: {
          requestId,
          status: 'IN_PROGRESS',
          description: { contains: jobId },
        },
        data: {
          status: resultStatus === 'COMPLETED' ? 'COMPLETED' : 'FAILED',
        },
      });

      if (resultStatus === 'COMPLETED' && job.jobType === 'READ_ONLY_SEARCH') {
        const reqRecord = await prisma.dataPrincipalRequest.findUnique({
          where: { id: requestId },
        });
        if (reqRecord) {
          const matchCount = Number(resultMetadata.matchCount ?? 0);
          let parsedNotes: Record<string, any> = {};
          try {
            if (reqRecord.resolutionNotes) {
              const tmp = JSON.parse(reqRecord.resolutionNotes);
              if (tmp && typeof tmp === 'object') parsedNotes = tmp;
            }
          } catch {
            if (reqRecord.resolutionNotes) {
              parsedNotes = { summary: reqRecord.resolutionNotes };
            }
          }

          parsedNotes.lastSearchMatchCount = matchCount;
          parsedNotes.noRecordFound = matchCount === 0;
          parsedNotes.flaggedAsPotentialFake = matchCount === 0;
          parsedNotes.lastScannedAt = new Date().toISOString();

          await prisma.dataPrincipalRequest.update({
            where: { id: requestId },
            data: { resolutionNotes: JSON.stringify(parsedNotes) },
          });

          if (matchCount === 0) {
            await prisma.requestStatusEvent.create({
              data: {
                requestId,
                fromStatus: reqRecord.status,
                toStatus: reqRecord.status,
                actorId: connectorId,
                reason: 'Database scan returned 0 matching records. Flagged as potential fake / invalid request.',
              },
            });
          }
        }
      }

      if (
        resultStatus === 'COMPLETED' &&
        (job.jobType === 'APPROVAL_GATED_CORRECTION' || job.jobType === 'APPROVAL_GATED_ERASURE')
      ) {
        const reqRecord = await prisma.dataPrincipalRequest.findUnique({
          where: { id: requestId },
        });
        if (reqRecord) {
          let updatedResolutionNotes = reqRecord.resolutionNotes;
          try {
            const parsed = JSON.parse(reqRecord.resolutionNotes || '{}');
            if (job.jobType === 'APPROVAL_GATED_CORRECTION' && parsed.correction) {
              parsed.correction.appliedAt = new Date().toISOString();
              parsed.correction.executedSql = resultMetadata.executedSql;
              parsed.correction.rowsAffected = resultMetadata.rowsAffected;
              updatedResolutionNotes = JSON.stringify(parsed);
            }
          } catch {}

          const rowsAffected = Number(resultMetadata.rowsAffected || 0);
          const isCorrection = job.jobType === 'APPROVAL_GATED_CORRECTION';
          const reasonText = isCorrection
            ? `In-VPC connector updated ${rowsAffected} database record(s) under DPDP Section 12.`
            : `In-VPC connector anonymized ${rowsAffected} database record(s) under DPDP Section 12(3).`;

          if (reqRecord.status !== 'COMPLETED') {
            await prisma.dataPrincipalRequest.update({
              where: { id: requestId },
              data: {
                status: 'COMPLETED',
                closedAt: new Date(),
                ...(updatedResolutionNotes !== reqRecord.resolutionNotes
                  ? { resolutionNotes: updatedResolutionNotes }
                  : {}),
              },
            });

            await prisma.requestStatusEvent.create({
              data: {
                requestId,
                fromStatus: reqRecord.status,
                toStatus: 'COMPLETED',
                actorId: connectorId,
                reason: reasonText,
              },
            });
          } else if (updatedResolutionNotes !== reqRecord.resolutionNotes) {
            await prisma.dataPrincipalRequest.update({
              where: { id: requestId },
              data: { resolutionNotes: updatedResolutionNotes },
            });
          }

          await prisma.requestCommunication.create({
            data: {
              requestId,
              channel: 'PORTAL',
              direction: 'OUTBOUND',
              sender: 'dpdp-connector',
              subject: isCorrection
                ? `Personal Data Updated (${reqRecord.referenceNumber})`
                : `Personal Data Erasure Completed (${reqRecord.referenceNumber})`,
              message: isCorrection
                ? `Your requested corrections have been verified, DPO-approved, and applied live to our database (${rowsAffected} record(s) updated). Updated fields: ${Array.isArray(resultMetadata.updatedFields) ? resultMetadata.updatedFields.join(', ') : 'profile attributes'}.`
                : `Your Right to Erasure request has been verified, DPO-approved, and executed across our internal database (${rowsAffected} record(s) anonymized).`,
            },
          });
        }
      }
    }
  } catch (syncErr: any) {
    console.warn('[ConnectorService] Failed to sync request state after job completion:', syncErr.message);
  }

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

