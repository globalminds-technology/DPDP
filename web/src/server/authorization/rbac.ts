import { NextRequest, NextResponse } from 'next/server';
import { getSession, SessionPayload } from '../auth/session';
import { prisma } from '../db';
import bcrypt from 'bcryptjs';

export type Permission =
  | 'PLATFORM_MANAGE'
  | 'ORG_SETTINGS_MANAGE'
  | 'MEMBERS_MANAGE'
  | 'SOURCES_MANAGE'
  | 'INVENTORY_VIEW'
  | 'INVENTORY_MANAGE'
  | 'REQUESTS_VIEW'
  | 'REQUESTS_MANAGE'
  | 'REQUESTS_APPROVE'
  | 'RETENTION_VIEW'
  | 'RETENTION_MANAGE'
  | 'RETENTION_APPROVE'
  | 'NOTICES_MANAGE'
  | 'INCIDENTS_VIEW'
  | 'INCIDENTS_MANAGE'
  | 'CONNECTORS_MANAGE'
  | 'AUDIT_VIEW'
  | 'REPORTS_VIEW'
  | 'REPORTS_EXPORT';

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  PLATFORM_ADMIN: [
    'PLATFORM_MANAGE',
    'ORG_SETTINGS_MANAGE',
    'MEMBERS_MANAGE',
    'SOURCES_MANAGE',
    'INVENTORY_VIEW',
    'INVENTORY_MANAGE',
    'REQUESTS_VIEW',
    'REQUESTS_MANAGE',
    'REQUESTS_APPROVE',
    'RETENTION_VIEW',
    'RETENTION_MANAGE',
    'RETENTION_APPROVE',
    'NOTICES_MANAGE',
    'INCIDENTS_VIEW',
    'INCIDENTS_MANAGE',
    'CONNECTORS_MANAGE',
    'AUDIT_VIEW',
    'REPORTS_VIEW',
    'REPORTS_EXPORT',
  ],
  ORG_ADMIN: [
    'ORG_SETTINGS_MANAGE',
    'MEMBERS_MANAGE',
    'SOURCES_MANAGE',
    'INVENTORY_VIEW',
    'INVENTORY_MANAGE',
    'REQUESTS_VIEW',
    'REQUESTS_MANAGE',
    'REQUESTS_APPROVE',
    'RETENTION_VIEW',
    'RETENTION_MANAGE',
    'RETENTION_APPROVE',
    'NOTICES_MANAGE',
    'INCIDENTS_VIEW',
    'INCIDENTS_MANAGE',
    'CONNECTORS_MANAGE',
    'AUDIT_VIEW',
    'REPORTS_VIEW',
    'REPORTS_EXPORT',
  ],
  PRIVACY_OFFICER: [
    'INVENTORY_VIEW',
    'INVENTORY_MANAGE',
    'REQUESTS_VIEW',
    'REQUESTS_MANAGE',
    'REQUESTS_APPROVE',
    'RETENTION_VIEW',
    'RETENTION_MANAGE',
    'NOTICES_MANAGE',
    'INCIDENTS_VIEW',
    'CONNECTORS_MANAGE',
    'AUDIT_VIEW',
    'REPORTS_VIEW',
    'REPORTS_EXPORT',
  ],
  DPO: [
    'INVENTORY_VIEW',
    'REQUESTS_VIEW',
    'REQUESTS_MANAGE',
    'REQUESTS_APPROVE',
    'RETENTION_VIEW',
    'RETENTION_MANAGE',
    'RETENTION_APPROVE',
    'NOTICES_MANAGE',
    'INCIDENTS_VIEW',
    'INCIDENTS_MANAGE',
    'AUDIT_VIEW',
    'REPORTS_VIEW',
    'REPORTS_EXPORT',
  ],
  REQUEST_HANDLER: [
    'INVENTORY_VIEW',
    'REQUESTS_VIEW',
    'REQUESTS_MANAGE',
    'REPORTS_VIEW',
  ],
  AUDITOR: [
    'INVENTORY_VIEW',
    'REQUESTS_VIEW',
    'RETENTION_VIEW',
    'INCIDENTS_VIEW',
    'AUDIT_VIEW',
    'REPORTS_VIEW',
    'REPORTS_EXPORT',
  ],
  INCIDENT_RESPONDER: [
    'INCIDENTS_VIEW',
    'INCIDENTS_MANAGE',
    'AUDIT_VIEW',
  ],
  DATA_PRINCIPAL: [
    'REQUESTS_VIEW',
  ],
};

export function hasPermission(role: string, permission: Permission): boolean {
  const allowed = ROLE_PERMISSIONS[role] || [];
  return allowed.includes(permission);
}

// Server-side tenant auth verification for Route Handlers
export async function authorizeUser(permission?: Permission): Promise<{
  session: SessionPayload;
  errorResponse?: NextResponse;
}> {
  const session = await getSession();
  if (!session) {
    return {
      session: null as unknown as SessionPayload,
      errorResponse: NextResponse.json(
        { error: 'Unauthorized: Session missing or expired' },
        { status: 401 }
      ),
    };
  }

  if (permission && !hasPermission(session.role, permission)) {
    return {
      session,
      errorResponse: NextResponse.json(
        {
          error: `Forbidden: Role '${session.role}' lacks permission '${permission}'`,
        },
        { status: 403 }
      ),
    };
  }

  return { session };
}

// Machine token authentication for DPDP Data Connector requests
export async function verifyConnectorRequest(req: NextRequest): Promise<{
  connector?: {
    id: string;
    organizationId: string;
    name: string;
    capabilities: string[];
  };
  errorResponse?: NextResponse;
}> {
  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Unauthorized: Missing Authorization Bearer token' },
        { status: 401 }
      ),
    };
  }

  // Find all active connectors and verify hash
  const connectors = await prisma.connectorInstance.findMany({
    where: {
      status: { in: ['ENROLLED', 'ACTIVE'] },
      revokedAt: null,
    },
  });

  for (const conn of connectors) {
    const isMatch = await bcrypt.compare(token, conn.machineTokenHash);
    if (isMatch) {
      let caps: string[] = [];
      try {
        caps = JSON.parse(conn.capabilities);
      } catch {
        caps = [];
      }

      // Update last seen
      await prisma.connectorInstance.update({
        where: { id: conn.id },
        data: { lastSeenAt: new Date(), status: 'ACTIVE' },
      });

      return {
        connector: {
          id: conn.id,
          organizationId: conn.organizationId,
          name: conn.name,
          capabilities: caps,
        },
      };
    }
  }

  return {
    errorResponse: NextResponse.json(
      { error: 'Unauthorized: Invalid or revoked connector machine token' },
      { status: 401 }
    ),
  };
}

