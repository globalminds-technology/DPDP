import { Injectable, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { UserSessionPayload } from '../../common/decorators/current-user.decorator';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) { }

  private get jwtSecret(): string {
    return process.env.JWT_SECRET || 'dpdp-dev-super-secret-key-change-in-production-min-32-chars';
  }

  createToken(payload: UserSessionPayload): string {
    const secret = this.jwtSecret;
    return jwt.sign(payload, secret, {
      expiresIn: (process.env.JWT_EXPIRES_IN || '24h') as any,
    });
  }

  async login(email: string, pass: string): Promise<{ token: string; user: UserSessionPayload }> {
    const user = await this.prisma.userIdentity.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            organization: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const membership = user.memberships[0];
    const sessionPayload: UserSessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.displayName,
      role: membership?.role || 'DATA_PRINCIPAL',
      organizationId: membership?.organizationId,
      organizationSlug: membership?.organization?.slug,
    };

    const token = this.createToken(sessionPayload);
    return { token, user: sessionPayload };
  }

  async switchRole(email: string): Promise<{ token: string; user: UserSessionPayload }> {
    const user = await this.prisma.userIdentity.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            organization: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with email "${email}" not found.`);
    }

    const membership = user.memberships[0];
    const sessionPayload: UserSessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.displayName,
      role: membership?.role || 'DATA_PRINCIPAL',
      organizationId: membership?.organizationId,
      organizationSlug: membership?.organization?.slug,
    };

    const token = this.createToken(sessionPayload);
    return { token, user: sessionPayload };
  }

  async getMe(userId: string): Promise<any> {
    const user = await this.prisma.userIdentity.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: {
            organization: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User profile not found.');
    }

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      status: user.status,
      memberships: user.memberships.map((m) => ({
        id: m.id,
        role: m.role,
        organizationId: m.organizationId,
        organizationName: m.organization.name,
        organizationSlug: m.organization.slug,
      })),
    };
  }
}
