import { NextRequest, NextResponse } from 'next/server';
import { verifyConnectorRequest } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';

export async function POST(req: NextRequest) {
  const { connector, errorResponse } = await verifyConnectorRequest(req);
  if (errorResponse) return errorResponse;

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    // Body is optional for heartbeat
  }

  const version = body?.version || '1.0.0';

  await prisma.connectorInstance.update({
    where: { id: connector!.id },
    data: {
      version,
      lastSeenAt: new Date(),
      status: 'ACTIVE',
    },
  });

  return NextResponse.json({
    status: 'HEALTHY',
    connectorId: connector!.id,
    name: connector!.name,
    timestamp: new Date().toISOString(),
  });
}

