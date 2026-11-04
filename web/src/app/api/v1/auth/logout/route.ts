import { NextResponse } from 'next/server';
import { clearSessionCookie, getSession } from '@/server/auth/session';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST() {
  const session = await getSession();
  if (session) {
    await logAuditEvent({
      organizationId: session.organizationId,
      actorType: 'USER',
      actorId: session.userId,
      actorEmail: session.email,
      action: 'AUTH.LOGOUT',
      targetType: 'USER_IDENTITY',
      targetId: session.userId,
      outcome: 'SUCCESS',
    });
  }

  await clearSessionCookie();
  return NextResponse.json({ success: true });
}

