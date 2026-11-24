import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth/session';
import { prisma } from '@/server/db';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null });
  }

  const user = await prisma.userIdentity.findUnique({
    where: { id: session.userId },
    include: {
      memberships: {
        include: {
          organization: true,
        },
      },
    },
  });

  return NextResponse.json({
    authenticated: true,
    session,
    user: {
      id: user?.id,
      email: user?.email,
      displayName: user?.displayName,
      memberships: user?.memberships.map((m) => ({
        organizationId: m.organizationId,
        organizationName: m.organization.name,
        organizationSlug: m.organization.slug,
        role: m.role,
      })),
    },
  });
}

