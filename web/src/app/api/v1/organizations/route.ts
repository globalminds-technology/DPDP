import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET() {
  const { session, errorResponse } = await authorizeUser();
  if (errorResponse) return errorResponse;

  let orgs;
  if (session.role === 'PLATFORM_ADMIN') {
    orgs = await prisma.organization.findMany({
      include: {
        _count: {
          select: {
            memberships: true,
            dataSources: true,
            requests: true,
            connectorInstances: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  } else {
    orgs = await prisma.organization.findMany({
      where: { id: session.organizationId },
      include: {
        _count: {
          select: {
            memberships: true,
            dataSources: true,
            requests: true,
            connectorInstances: true,
          },
        },
      },
    });
  }

  return NextResponse.json({ organizations: orgs });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('PLATFORM_MANAGE');
  if (errorResponse) return errorResponse;

  const { name, slug, settings, adminEmail, adminName, adminPassword } = await req.json();
  if (!name || !slug) {
    return NextResponse.json({ error: 'Name and slug are required' }, { status: 400 });
  }

  // 1. Create Organization
  const org = await prisma.organization.create({
    data: {
      name,
      slug,
      settings: JSON.stringify(settings || {
        industry: 'Enterprise Services',
        timezone: 'Asia/Kolkata',
        retentionAlertDays: 30,
        enforceDualApprovalForDeletion: true,
      }),
    },
  });

  // 2. If adminEmail provided, create Admin User & Membership
  const targetEmail = adminEmail || `admin@${slug}.in`;
  const targetPassword = adminPassword || 'Password@12345';
  const bcrypt = await import('bcryptjs');
  const passwordHash = await bcrypt.hash(targetPassword, 10);

  let user = await prisma.userIdentity.findUnique({ where: { email: targetEmail } });
  if (!user) {
    user = await prisma.userIdentity.create({
      data: {
        email: targetEmail,
        displayName: adminName || `${name} Admin`,
        passwordHash,
        status: 'ACTIVE',
      },
    });
  }

  // 3. Link Admin to Organization
  await prisma.organizationMembership.upsert({
    where: {
      organizationId_userIdentityId: {
        organizationId: org.id,
        userIdentityId: user.id,
      },
    },
    create: {
      organizationId: org.id,
      userIdentityId: user.id,
      role: 'ORG_ADMIN',
      status: 'ACTIVE',
    },
    update: {
      role: 'ORG_ADMIN',
    },
  });

  // 4. Also link Super Admin as PLATFORM_ADMIN so they can oversee it
  await prisma.organizationMembership.upsert({
    where: {
      organizationId_userIdentityId: {
        organizationId: org.id,
        userIdentityId: session.userId,
      },
    },
    create: {
      organizationId: org.id,
      userIdentityId: session.userId,
      role: 'PLATFORM_ADMIN',
      status: 'ACTIVE',
    },
    update: {
      role: 'PLATFORM_ADMIN',
    },
  });

  // 5. Pre-seed default in-VPC Data Connector
  const machineToken = `dpdp-connector-token-${slug}-01`;
  await prisma.connectorInstance.create({
    data: {
      organizationId: org.id,
      name: `${name} Primary In-VPC Connector Node`,
      version: '1.2.0',
      status: 'PENDING_ENROLLMENT',
      machineTokenHash: machineToken,
      capabilities: JSON.stringify(['DISCOVERY', 'READ_ONLY_SEARCH', 'DRY_RUN', 'APPROVAL_GATED_ERASURE', 'APPROVAL_GATED_CORRECTION']),
    },
  });

  await logAuditEvent({
    organizationId: org.id,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'ORGANIZATION.CREATE',
    targetType: 'ORGANIZATION',
    targetId: org.id,
    outcome: 'SUCCESS',
    metadata: { name, slug, adminEmail: targetEmail },
  });

  return NextResponse.json({
    organization: org,
    adminEmail: targetEmail,
    defaultPassword: targetPassword,
    connectorToken: machineToken,
  }, { status: 201 });
}

