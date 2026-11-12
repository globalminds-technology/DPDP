import { Injectable, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ConnectorsService {
  constructor(private prisma: PrismaService) {}

  async getConnectors(orgId: string) {
    return this.prisma.connectorInstance.findMany({
      where: { organizationId: orgId },
      include: {
        jobs: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async heartbeat(machineTokenHash: string) {
    const connector = await this.prisma.connectorInstance.findFirst({
      where: { machineTokenHash },
    });

    if (!connector) {
      throw new UnauthorizedException('Unrecognized connector machine token.');
    }

    return this.prisma.connectorInstance.update({
      where: { id: connector.id },
      data: {
        lastSeenAt: new Date(),
        status: 'ACTIVE',
      },
    });
  }

  async pollJobs(machineTokenHash: string) {
    const connector = await this.prisma.connectorInstance.findFirst({
      where: { machineTokenHash },
    });

    if (!connector) {
      throw new UnauthorizedException('Unrecognized connector machine token.');
    }

    // Update heartbeat
    await this.prisma.connectorInstance.update({
      where: { id: connector.id },
      data: { lastSeenAt: new Date() },
    });

    // Check for pending jobs for this connector
    return this.prisma.connectorJob.findMany({
      where: {
        connectorInstanceId: connector.id,
        status: 'PENDING',
      },
      include: {
        dataSource: true,
      },
      take: 10,
    });
  }

  async submitJobResult(jobId: string, resultData: any) {
    const job = await this.prisma.connectorJob.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      throw new NotFoundException(`Job "${jobId}" not found.`);
    }

    return this.prisma.connectorJob.update({
      where: { id: jobId },
      data: {
        status: resultData.status || 'COMPLETED',
        resultMetadata: typeof resultData.metadata === 'string' ? resultData.metadata : JSON.stringify(resultData.metadata || {}),
        completedAt: new Date(),
        events: {
          create: {
            eventType: 'RESULT_SUBMITTED',
            details: `Job completed with status: ${resultData.status || 'COMPLETED'}`,
          },
        },
      },
      include: {
        events: true,
      },
    });
  }
}
