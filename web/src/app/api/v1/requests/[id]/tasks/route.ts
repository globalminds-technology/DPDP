import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, errorResponse } = await authorizeUser('REQUESTS_MANAGE');
  if (errorResponse) return errorResponse;

  const { title, description, assignedTo, status } = await req.json();

  const task = await prisma.requestTask.create({
    data: {
      requestId: params.id,
      title,
      description,
      assignedTo: assignedTo || session.email,
      status: status || 'PENDING',
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'REQUEST_TASK.CREATE',
    targetType: 'REQUEST_TASK',
    targetId: task.id,
    outcome: 'SUCCESS',
    metadata: { requestId: params.id, title },
  });

  return NextResponse.json({ task }, { status: 201 });
}

