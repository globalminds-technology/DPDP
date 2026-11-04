import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';

export async function GET(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('AUDIT_VIEW');
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const action = url.searchParams.get('action');
  const actor = url.searchParams.get('actor');
  const outcome = url.searchParams.get('outcome');

  const whereClause: any = {};
  if (session.role !== 'PLATFORM_ADMIN') {
    whereClause.organizationId = session.organizationId;
  }
  if (action) whereClause.action = { contains: action };
  if (actor) whereClause.actorEmail = { contains: actor };
  if (outcome) whereClause.outcome = outcome;

  const events = await prisma.auditEvent.findMany({
    where: whereClause,
    orderBy: { occurredAt: 'desc' },
    take: 100,
  });

  return NextResponse.json({ events });
}

