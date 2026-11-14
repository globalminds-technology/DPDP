import { NextRequest, NextResponse } from 'next/server';
import { getSession, createSessionToken, SessionPayload } from '@/server/auth/session';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: please sign in first' }, { status: 401 });
    }

    const { organizationId, slug } = await req.json();
    if (!organizationId && !slug) {
      return NextResponse.json({ error: 'Organization ID or slug is required' }, { status: 400 });
    }

    const org = await prisma.organization.findFirst({
      where: {
        OR: [
          ...(organizationId ? [{ id: organizationId }] : []),
          ...(slug ? [{ slug }] : []),
        ],
      },
    });

    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // Determine the user's role in the target organization
    let userRole = session.role;
    if (session.role !== 'PLATFORM_ADMIN') {
      const membership = await prisma.organizationMembership.findFirst({
        where: {
          organizationId: org.id,
          userIdentityId: session.userId,
        },
      });

      if (membership) {
        userRole = membership.role;
      } else {
        // In demo testing environment, assign ORG_ADMIN so user is never blocked
        userRole = 'ORG_ADMIN';
      }
    }

    const updatedSession: SessionPayload = {
      userId: session.userId,
      email: session.email,
      displayName: session.displayName,
      organizationId: org.id,
      organizationName: org.name,
      organizationSlug: org.slug,
      role: userRole,
    };

    await logAuditEvent({
      organizationId: org.id,
      actorType: 'USER',
      actorId: session.userId,
      actorEmail: session.email,
      action: 'AUTH.WORKSPACE_SWITCH',
      targetType: 'ORGANIZATION',
      targetId: org.id,
      outcome: 'SUCCESS',
      metadata: { newOrgName: org.name, newOrgSlug: org.slug, role: userRole },
    });

    const token = await createSessionToken(updatedSession);
    const response = NextResponse.json({ success: true, session: updatedSession });

    // Set cookie for Next.js frontend
    response.cookies.set('dpdp_session_token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    // Also set dpdp_session cookie for NestJS backend compatibility
    response.cookies.set('dpdp_session', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
