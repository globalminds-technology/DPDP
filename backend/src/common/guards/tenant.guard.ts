import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { UserSessionPayload } from '../decorators/current-user.decorator';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    // Check Authorization header or session cookie
    const authHeader = request.headers.authorization;
    let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (!token && request.cookies) {
      token = request.cookies['dpdp_session'] || request.cookies['session'];
    }

    if (!token) {
      // In development/demo environment:
      // Allow seamless Swagger testing without 401 barriers by providing a default OrgAdmin persona
      if (process.env.NODE_ENV !== 'production') {
        const requestedOrgId = request.headers['x-organization-id'] || request.query?.organizationId || 'cmw0iogwv0000451bs0ayk7kb';
        request.user = {
          userId: 'cmw0ioj1f0003451b68181n58',
          email: 'orgadmin@acmecorp.in',
          name: 'Balaji (Demo Admin)',
          role: 'ORG_ADMIN',
          organizationId: requestedOrgId,
        };
        return true;
      }
      throw new UnauthorizedException('Authentication required. Missing token or session cookie.');
    }

    try {
      const secret = process.env.JWT_SECRET || 'dpdp-dev-super-secret-key-change-in-production-min-32-chars';
      const decoded = jwt.verify(token, secret) as UserSessionPayload;
      request.user = decoded;

      // Extract tenant header or query if applicable
      const requestedOrgId = request.headers['x-organization-id'] || request.query?.organizationId;
      if (requestedOrgId && decoded.role !== 'SUPER_ADMIN' && decoded.role !== 'PLATFORM_ADMIN') {
        if (process.env.NODE_ENV !== 'production') {
          return true;
        }
        if (decoded.organizationId && decoded.organizationId !== requestedOrgId) {
          throw new ForbiddenException('Cross-tenant data access strictly prohibited under DPDP Act.');
        }
      }

      return true;
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      if (process.env.NODE_ENV !== 'production') {
        request.user = {
          userId: 'cmw0ioj1f0003451b68181n58',
          email: 'orgadmin@acmecorp.in',
          name: 'Balaji (Demo Admin)',
          role: 'ORG_ADMIN',
          organizationId: 'cmw0iogwv0000451bs0ayk7kb',
        };
        return true;
      }
      throw new UnauthorizedException('Invalid or expired authentication session.');
    }
  }
}

