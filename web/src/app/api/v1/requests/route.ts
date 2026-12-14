import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/server/auth/session';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { createDataPrincipalRequest } from '@/server/services/request-service';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const status = url.searchParams.get('status');
  const type = url.searchParams.get('type');
  const reference = url.searchParams.get('reference');

  // Allow public tracking by specific reference number without requiring an internal admin session
  if (reference && reference.trim().length > 0) {
    const matchedRequest = await prisma.dataPrincipalRequest.findFirst({
      where: {
        referenceNumber: {
          equals: reference.trim(),
          mode: 'insensitive',
        },
      },
      include: {
        tasks: true,
        approvals: true,
        communications: true,
        statusEvents: {
          orderBy: { occurredAt: 'desc' },
        },
      },
    });

    return NextResponse.json({
      requests: matchedRequest ? [matchedRequest] : [],
    });
  }

  const { session, errorResponse } = await authorizeUser('REQUESTS_VIEW');
  if (errorResponse) return errorResponse;

  const whereClause: any = { organizationId: session.organizationId };

  // If role is DATA_PRINCIPAL, they can only view requests submitted by their own email
  if (session.role === 'DATA_PRINCIPAL') {
    whereClause.requesterEmail = session.email;
  }

  if (status) whereClause.status = status;
  if (type) whereClause.requestType = type;
  if (reference) whereClause.referenceNumber = { contains: reference };

  const requests = await prisma.dataPrincipalRequest.findMany({
    where: whereClause,
    include: {
      tasks: true,
      approvals: true,
      communications: true,
      statusEvents: {
        orderBy: { occurredAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  const body = await req.json();

  let organizationId = session?.organizationId || body.organizationId;
  if (!organizationId && body.slug) {
    const org = await prisma.organization.findUnique({
      where: { slug: String(body.slug).toLowerCase().trim() },
    });
    if (org) {
      organizationId = org.id;
    }
  }

  if (!organizationId) {
    // If not supplied, fallback to the first active organization
    const defaultOrg = await prisma.organization.findFirst({ where: { status: 'ACTIVE' } });
    if (!defaultOrg) return NextResponse.json({ error: 'No active organization found' }, { status: 400 });
    body.organizationId = defaultOrg.id;
  } else {
    body.organizationId = organizationId;
  }

  if (!body.requesterName || !body.requesterEmail || !body.requestType) {
    return NextResponse.json(
      { error: 'Name, email, and request type are required' },
      { status: 400 }
    );
  }

  const created = await createDataPrincipalRequest({
    organizationId: body.organizationId,
    requesterName: body.requesterName,
    requesterEmail: body.requesterEmail,
    requesterPhone: body.requesterPhone,
    requestType: body.requestType,
    priority: body.priority || 'MEDIUM',
    notes: body.notes,
    actorId: session?.userId,
    isMinor: body.isMinor,
    parentName: body.parentName,
    parentContact: body.parentContact,
    parentRelationship: body.parentRelationship,
    verificationMethod: body.verificationMethod,
    nomineeName: body.nomineeName,
    nomineeContact: body.nomineeContact,
    nomineeRelationship: body.nomineeRelationship,
    correctionFields: body.correctionFields,
  });

  return NextResponse.json({ request: created }, { status: 201 });
}

