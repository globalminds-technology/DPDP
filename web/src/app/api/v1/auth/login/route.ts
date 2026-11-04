import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import bcrypt from 'bcryptjs';
import { setSessionCookie, createSessionToken } from '@/server/auth/session';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const user = await prisma.userIdentity.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            organization: true,
          },
        },
      },
    });

    if (!user) {
      await logAuditEvent({
        actorType: 'USER',
        actorId: email,
        action: 'AUTH.LOGIN_FAILED',
        targetType: 'USER_IDENTITY',
        targetId: 'unknown',
        outcome: 'FAILURE',
        metadata: { reason: 'User not found' },
      });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      await logAuditEvent({
        organizationId: user.memberships[0]?.organizationId,
        actorType: 'USER',
        actorId: user.id,
        actorEmail: user.email,
        action: 'AUTH.LOGIN_FAILED',
        targetType: 'USER_IDENTITY',
        targetId: user.id,
        outcome: 'FAILURE',
        metadata: { reason: 'Password mismatch' },
      });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const membership = user.memberships[0];
    const sessionPayload = {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      organizationId: membership?.organizationId || '',
      organizationName: membership?.organization?.name || '',
      organizationSlug: membership?.organization?.slug || '',
      role: membership?.role || 'DATA_PRINCIPAL',
    };

    const token = await createSessionToken(sessionPayload);
    await setSessionCookie(sessionPayload);

    await prisma.userIdentity.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await logAuditEvent({
      organizationId: membership?.organizationId,
      actorType: 'USER',
      actorId: user.id,
      actorEmail: user.email,
      action: 'AUTH.LOGIN_SUCCESS',
      targetType: 'USER_IDENTITY',
      targetId: user.id,
      outcome: 'SUCCESS',
      metadata: { role: sessionPayload.role },
    });

    const response = NextResponse.json({ success: true, session: sessionPayload });
    response.cookies.set('dpdp_session_token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Login failed' },
      { status: 500 }
    );
  }
}

