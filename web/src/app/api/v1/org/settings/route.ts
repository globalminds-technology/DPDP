import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/server/auth/session';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const org = await prisma.organization.findUnique({
    where: { id: session.organizationId },
    include: {
      memberships: {
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              email: true,
              status: true,
              lastLoginAt: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!org) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  let parsedSettings: any = {};
  try {
    parsedSettings = org.settings ? JSON.parse(org.settings) : {};
  } catch {
    parsedSettings = {};
  }

  const members = org.memberships.map((m) => ({
    id: m.id,
    userId: m.user.id,
    displayName: m.user.displayName,
    email: m.user.email,
    role: m.role,
    status: m.status,
    createdAt: m.createdAt,
  }));

  return NextResponse.json({
    organization: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      status: org.status,
      createdAt: org.createdAt,
    },
    settings: {
      industry: parsedSettings.industry || 'Technology & Digital Services',
      dpoName: parsedSettings.dpoName || members.find((m) => m.role === 'DPO')?.displayName || `${org.name} DPO`,
      dpoEmail: parsedSettings.dpoEmail || parsedSettings.dpoContact || members.find((m) => m.role === 'DPO')?.email || `dpo@${org.slug}.in`,
      dpoPhone: parsedSettings.dpoPhone || '+91 (080) 4129-9000',
      dpoAddress: parsedSettings.dpoAddress || 'Level 4, Embassy Tech Village, Outer Ring Road, Bengaluru - 560103',
      timezone: parsedSettings.timezone || 'Asia/Kolkata',
      retentionAlertDays: parsedSettings.retentionAlertDays || 30,
      enforceDualApprovalForDeletion: parsedSettings.enforceDualApprovalForDeletion !== false,
    },
    members,
  });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.role !== 'ORG_ADMIN' && session.role !== 'PLATFORM_ADMIN' && session.role !== 'DPO') {
    return NextResponse.json({ error: 'Forbidden: only Admin or DPO can update statutory settings' }, { status: 403 });
  }

  const body = await req.json();
  const { dpoName, dpoEmail, dpoPhone, dpoAddress, industry, retentionAlertDays, enforceDualApprovalForDeletion } = body;

  const org = await prisma.organization.findUnique({
    where: { id: session.organizationId },
  });

  if (!org) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  let currentSettings: any = {};
  try {
    currentSettings = org.settings ? JSON.parse(org.settings) : {};
  } catch {
    currentSettings = {};
  }

  const updatedSettings = {
    ...currentSettings,
    ...(dpoName ? { dpoName } : {}),
    ...(dpoEmail ? { dpoEmail, dpoContact: dpoEmail } : {}),
    ...(dpoPhone ? { dpoPhone } : {}),
    ...(dpoAddress ? { dpoAddress } : {}),
    ...(industry ? { industry } : {}),
    ...(retentionAlertDays ? { retentionAlertDays: Number(retentionAlertDays) } : {}),
    ...(typeof enforceDualApprovalForDeletion === 'boolean' ? { enforceDualApprovalForDeletion } : {}),
  };

  await prisma.organization.update({
    where: { id: org.id },
    data: { settings: JSON.stringify(updatedSettings) },
  });

  await logAuditEvent({
    organizationId: org.id,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'SETTINGS.UPDATE',
    targetType: 'ORGANIZATION',
    targetId: org.id,
    outcome: 'SUCCESS',
    metadata: { dpoName, dpoEmail, dpoPhone },
  });

  return NextResponse.json({ success: true, settings: updatedSettings });
}
