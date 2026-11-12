import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async getDataSources(orgId: string) {
    return this.prisma.dataSource.findMany({
      where: { organizationId: orgId },
      include: {
        inventoryItems: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPurposes(orgId: string) {
    return this.prisma.processingPurpose.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getInventoryItems(orgId: string) {
    return this.prisma.dataInventoryItem.findMany({
      where: { organizationId: orgId },
      include: {
        dataSource: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createInventoryItem(orgId: string, data: any) {
    return this.prisma.dataInventoryItem.create({
      data: {
        organizationId: orgId,
        dataSourceId: data.dataSourceId,
        purposeId: data.purposeId || null,
        name: data.name,
        dataCategory: data.dataCategory,
        storageLocation: data.storageLocation,
        retentionPeriod: data.retentionPeriod,
        status: data.status || 'ACTIVE',
      },
    });
  }
}
