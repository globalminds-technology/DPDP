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

  async createOrganization(data: { name: string; slug: string; settings?: any }, userId?: string) {
    const org = await this.prisma.organization.create({
      data: {
        name: data.name,
        slug: data.slug,
        status: 'ACTIVE',
        settings: JSON.stringify(data.settings || { industry: 'General Enterprise' }),
      },
    });

    if (userId) {
      await this.prisma.organizationMembership.create({
        data: {
          organizationId: org.id,
          userIdentityId: userId,
          role: 'ORG_ADMIN',
        },
      }).catch(() => {});
    }

    return org;
  }
}
