import { NextRequest, NextResponse } from 'next/server';
import { switchUserSession, createSessionToken } from '@/server/auth/session';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  try {
    // Strictly disabled unless explicitly enabled for local automated test scripts
    if (process.env.ALLOW_DEMO_ROLE_SWITCH !== 'true') {
      return NextResponse.json(
        { error: 'Passwordless role switching is disabled. Please sign in with email and password.' },
        { status: 403 }
      );
    }

    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const session = await switchUserSession(email);
    if (!session) {
      return NextResponse.json({ error: 'User or membership not found' }, { status: 404 });
    }

    if (session.role === 'PLATFORM_ADMIN') {
      return NextResponse.json(
        { error: 'Demo switcher cannot elevate to PLATFORM_ADMIN. Use standard credential login.' },
        { status: 403 }
      );
    }

    await logAuditEvent({
      organizationId: session.organizationId,
      actorType: 'USER',
      actorId: session.userId,
      actorEmail: session.email,
      action: 'AUTH.DEMO_ROLE_SWITCH',
      targetType: 'USER_IDENTITY',
      targetId: session.userId,
      outcome: 'SUCCESS',
      metadata: { newRole: session.role },
    });

    const token = await createSessionToken(session);
    const response = NextResponse.json({ success: true, session });
    response.cookies.set('dpdp_session_token', token, {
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

