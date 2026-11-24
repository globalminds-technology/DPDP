import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';
import { createHash } from 'crypto';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('INVENTORY_VIEW');
  if (errorResponse) return errorResponse;

  const notices = await prisma.privacyNotice.findMany({
    where: { organizationId: session.organizationId },
    include: {
      publications: {
        orderBy: { publishedAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ notices });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('NOTICES_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, language, initialContent, version } = await req.json();

  const notice = await prisma.privacyNotice.create({
    data: {
      organizationId: session.organizationId,
      name,
      language: language || 'en',
      status: 'PUBLISHED',
    },
  });

  const content = initialContent || `Standard Privacy Notice for ${name}. Formulated under the Digital Personal Data Protection Act, 2023.`;
  const contentHash = `sha256-${createHash('sha256').update(content).digest('hex').slice(0, 16)}`;

  await prisma.noticePublication.create({
    data: {
      noticeId: notice.id,
      version: version || '1.0',
      title: `${name} v${version || '1.0'}`,
      content,
      contentHash,
    },
  });

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'PRIVACY_NOTICE.CREATE',
    targetType: 'PRIVACY_NOTICE',
    targetId: notice.id,
    outcome: 'SUCCESS',
    metadata: { name, language, version: version || '1.0' },
  });

  return NextResponse.json({ notice }, { status: 201 });
}

