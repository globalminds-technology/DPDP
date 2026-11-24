import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { revokeConnector } from '@/server/services/connector-service';

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('CONNECTORS_MANAGE');
  if (errorResponse) return errorResponse;

  const { connectorId, reason } = await req.json();

  const revoked = await revokeConnector(
    connectorId,
    session.organizationId,
    session.email,
    reason || 'Manual revocation by administrator'
  );

  return NextResponse.json({ success: true, connector: revoked });
}

