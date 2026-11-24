import { NextRequest, NextResponse } from 'next/server';
import { switchUserSession, createSessionToken } from '@/server/auth/session';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const session = await switchUserSession(email);
    if (!session) {
      return NextResponse.json({ error: 'User or membership not found' }, { status: 404 });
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

