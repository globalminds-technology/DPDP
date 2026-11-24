import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async getOrganization(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        memberships: {
          include: {
            user: true,
          },
        },
        dataSources: true,
        processingPurposes: true,
        connectorInstances: true,
      },
    });

    if (!org) {
      throw new NotFoundException(`Organization "${id}" not found.`);
    }

    return org;
  }

  async getAllOrganizations() {
    return this.prisma.organization.findMany({
      include: {
        memberships: true,
        _count: {
          select: {
            requests: true,
            dataSources: true,
            connectorInstances: true,
          },
        },
      },
    });
  }
}
