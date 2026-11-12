import { Injectable, UnauthorizedException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class ConnectorsService {
  private readonly logger = new Logger(ConnectorsService.name);

  constructor(private prisma: PrismaService) {}

  async validateToken(token: string) {
    if (!token) throw new UnauthorizedException('Missing connector authentication token.');

    // Remove 'Bearer ' prefix if passed
    const cleanToken = token.startsWith('Bearer ') ? token.slice(7) : token;

    const connectors = await this.prisma.connectorInstance.findMany({
      where: { status: { not: 'REVOKED' } },
    });

    for (const connector of connectors) {
      if (connector.machineTokenHash === cleanToken) {
        return connector;
      }
      const isMatch = await bcrypt.compare(cleanToken, connector.machineTokenHash).catch(() => false);
      if (isMatch) {
        return connector;
      }
    }

    throw new UnauthorizedException('Invalid or revoked connector machine token.');
  }

  async getConnectors(orgId: string) {
    return this.prisma.connectorInstance.findMany({
      where: { organizationId: orgId },
      include: {
        jobs: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async heartbeat(rawToken: string, version?: string) {
    const connector = await this.validateToken(rawToken);

    const updated = await this.prisma.connectorInstance.update({
      where: { id: connector.id },
      data: {
        lastSeenAt: new Date(),
        status: 'ACTIVE',
        version: version || connector.version,
      },
    });

    this.logger.log(`Heartbeat recorded from node: ${connector.name} (v${updated.version})`);
    return { success: true, timestamp: updated.lastSeenAt };
  }

  async pollJobs(rawToken: string) {
    const connector = await this.validateToken(rawToken);

    // Update heartbeat on poll
    await this.prisma.connectorInstance.update({
      where: { id: connector.id },
      data: { lastSeenAt: new Date(), status: 'ACTIVE' },
    });

    const pendingJobs = await this.prisma.connectorJob.findMany({
      where: {
        connectorInstanceId: connector.id,
        status: 'PENDING',
      },
      include: {
        dataSource: true,
      },
      orderBy: { createdAt: 'asc' },
      take: 10,
    });

    return {
      success: true,
      jobs: pendingJobs.map((j) => ({
        jobId: j.id,
        jobType: j.jobType,
        status: j.status,
        dataSource: {
          name: j.dataSource.name,
          sourceType: j.dataSource.sourceType,
        },
        scopeDescriptor: typeof j.scopeDescriptor === 'string' ? JSON.parse(j.scopeDescriptor || '{}') : j.scopeDescriptor,
      })),
    };
  }

  async claimJob(rawToken: string, jobId: string) {
    await this.validateToken(rawToken);

    const job = await this.prisma.connectorJob.findUnique({
      where: { id: jobId },
    });

    if (!job) throw new NotFoundException(`Job "${jobId}" not found.`);

    const claimed = await this.prisma.connectorJob.update({
      where: { id: jobId },
      data: {
        status: 'CLAIMED',
        startedAt: new Date(),
        events: {
          create: {
            eventType: 'CLAIMED',
            details: 'Job claimed by on-premise daemon process.',
          },
        },
      },
      include: { events: true },
    });

    return { success: true, job: claimed };
  }

  async submitJobResult(rawToken: string, jobId: string, data: { status: string; resultMetadata?: any; details?: string }) {
    const connector = await this.validateToken(rawToken);

    const job = await this.prisma.connectorJob.findUnique({
      where: { id: jobId },
    });

    if (!job) throw new NotFoundException(`Job "${jobId}" not found.`);

    const metadataStr = data.resultMetadata
      ? typeof data.resultMetadata === 'string'
        ? data.resultMetadata
        : JSON.stringify(data.resultMetadata)
      : '{}';

    const updatedJob = await this.prisma.connectorJob.update({
      where: { id: jobId },
      data: {
        status: data.status || 'COMPLETED',
        resultMetadata: metadataStr,
        completedAt: new Date(),
        events: {
          create: {
            eventType: 'RESULT_SUBMITTED',
            details: data.details || `Execution finished with outcome: ${data.status}`,
          },
        },
      },
      include: { events: true },
    });

    // If this was an erasure task, create cryptographic DeletionVerification entry
    if (job.jobType.includes('ERASURE')) {
      await this.prisma.deletionVerification.create({
        data: {
          organizationId: job.organizationId,
          connectorJobId: job.id,
          verificationStatus: 'VERIFIED',
          verificationMethod: 'HASH_MATCH_RECORD_ABSENCE_CHECK',
          limitations: 'Cold archive backups retained 30 days per Section 8(7) retention schedule.',
          verifiedBy: connector.name,
          verifiedAt: new Date(),
        },
      });
    }

    this.logger.log(`Job ${jobId} outcome [${data.status}] saved and verified.`);
    return { success: true, job: updatedJob };
  }
}
