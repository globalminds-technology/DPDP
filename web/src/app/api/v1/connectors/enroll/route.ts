import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { enrollConnector } from '@/server/services/connector-service';

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('CONNECTORS_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, capabilities } = await req.json();
  if (!name) {
    return NextResponse.json({ error: 'Connector name is required' }, { status: 400 });
  }

  const result = await enrollConnector(
    session.organizationId,
    name,
    capabilities || ['DISCOVERY', 'READ_ONLY_SEARCH'],
    session.email
  );

  return NextResponse.json(result, { status: 201 });
}

