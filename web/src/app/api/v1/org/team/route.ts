import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/server/auth/session';
import { prisma } from '@/server/db';
import bcrypt from 'bcryptjs';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.role !== 'ORG_ADMIN' && session.role !== 'PLATFORM_ADMIN') {
    return NextResponse.json({ error: 'Forbidden: only Org Admin can add team members' }, { status: 403 });
  }

  const { displayName, email, role, password } = await req.json();

  if (!displayName || !email || !role) {
    return NextResponse.json({ error: 'Name, email, and role are required' }, { status: 400 });
  }

  const validRoles = [
    'ORG_ADMIN',
    'DPO',
    'PRIVACY_OFFICER',
    'REQUEST_HANDLER',
    'INCIDENT_RESPONDER',
    'AUDITOR',
  ];

  if (!validRoles.includes(role)) {
    return NextResponse.json({ error: `Invalid role. Must be one of: ${validRoles.join(', ')}` }, { status: 400 });
  }

  // Find or create UserIdentity
  let user = await prisma.userIdentity.findUnique({
    where: { email },
  });

  if (!user) {
    const passwordHash = await bcrypt.hash(password || 'DemoPassword123!', 10);
    user = await prisma.userIdentity.create({
      data: {
        email,
        displayName,
        passwordHash,
        status: 'ACTIVE',
      },
    });
  }

  // Check if user already member of this org
  const existingMembership = await prisma.organizationMembership.findFirst({
    where: {
      organizationId: session.organizationId,
      userIdentityId: user.id,
    },
  });

  if (existingMembership) {
    // Update role
    await prisma.organizationMembership.update({
      where: { id: existingMembership.id },
      data: { role, status: 'ACTIVE' },
    });
  } else {
    await prisma.organizationMembership.create({
      data: {
        organizationId: session.organizationId,
        userIdentityId: user.id,
        role,
        status: 'ACTIVE',
      },
    });
  }

  // If this member was added as DPO, also sync dpoName & dpoEmail to org settings
  if (role === 'DPO') {
    const org = await prisma.organization.findUnique({
      where: { id: session.organizationId },
    });
    if (org) {
      let currentSettings: any = {};
      try {
        currentSettings = JSON.parse(org.settings || '{}');
      } catch {}
      const updatedSettings = {
        ...currentSettings,
        dpoName: displayName,
        dpoEmail: email,
        dpoContact: email,
      };
      await prisma.organization.update({
        where: { id: org.id },
        data: { settings: JSON.stringify(updatedSettings) },
      });
    }
  }

  await logAuditEvent({
    organizationId: session.organizationId,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'TEAM.MEMBER_ADD',
    targetType: 'USER',
    targetId: user.id,
    outcome: 'SUCCESS',
    metadata: { displayName, email, role },
  });

  return NextResponse.json({
    success: true,
    member: {
      id: user.id,
      displayName,
      email,
      role,
      status: 'ACTIVE',
    },
  });
}
