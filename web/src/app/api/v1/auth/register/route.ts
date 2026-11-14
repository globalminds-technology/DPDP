import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import bcrypt from 'bcryptjs';
import { createSessionToken, SessionPayload } from '@/server/auth/session';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  try {
    const {
      organizationName,
      slug,
      industry,
      dpoContact,
      adminName,
      email,
      password,
    } = await req.json();

    if (!organizationName || !email || !password) {
      return NextResponse.json(
        { error: 'Organization name, work email, and password are required.' },
        { status: 400 }
      );
    }

    // Clean or auto-generate slug
    const cleanSlug = (slug || organizationName.toLowerCase().replace(/[^a-z0-9]/g, '-'))
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    // Check for existing slug
    const existingOrg = await prisma.organization.findUnique({
      where: { slug: cleanSlug },
    });
    if (existingOrg) {
      return NextResponse.json(
        { error: `The organization URL slug "${cleanSlug}" is already taken. Please choose another.` },
        { status: 409 }
      );
    }

    // Check for existing user email
    const existingUser = await prisma.userIdentity.findUnique({
      where: { email },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: `An account with email "${email}" already exists. Please sign in instead.` },
        { status: 409 }
      );
    }

    // 1. Create Organization
    const org = await prisma.organization.create({
      data: {
        name: organizationName,
        slug: cleanSlug,
        status: 'ACTIVE',
        settings: JSON.stringify({
          industry: industry || 'Technology & Digital Services',
          dpoContact: dpoContact || email,
          timezone: 'Asia/Kolkata',
          retentionAlertDays: 30,
          enforceDualApprovalForDeletion: true,
        }),
      },
    });

    // 2. Hash Password and Create Admin User
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.userIdentity.create({
      data: {
        email,
        displayName: adminName || organizationName + ' Admin',
        passwordHash,
        status: 'ACTIVE',
      },
    });

    // 3. Create ORG_ADMIN Membership
    await prisma.organizationMembership.create({
      data: {
        organizationId: org.id,
        userIdentityId: user.id,
        role: 'ORG_ADMIN',
        status: 'ACTIVE',
      },
    });

    // 4. Also add Super Admin as PLATFORM_ADMIN member so Super Admin can help oversee
    const superAdmin = await prisma.userIdentity.findUnique({
      where: { email: 'admin@dpdp-platform.gov' },
    });
    if (superAdmin) {
      await prisma.organizationMembership.create({
        data: {
          organizationId: org.id,
          userIdentityId: superAdmin.id,
          role: 'PLATFORM_ADMIN',
          status: 'ACTIVE',
        },
      });
    }

    // 5. Pre-seed default In-VPC Data Connector machine token
    const machineToken = `dpdp-connector-token-${cleanSlug}-01`;
    const connector = await prisma.connectorInstance.create({
      data: {
        organizationId: org.id,
        name: `${organizationName} Primary In-VPC Connector Node`,
        version: '1.2.0',
        status: 'PENDING_ENROLLMENT',
        machineTokenHash: machineToken,
        capabilities: JSON.stringify(['DISCOVERY', 'READ_ONLY_SEARCH', 'DRY_RUN', 'APPROVAL_GATED_ERASURE']),
      },
    });

    // 6. Pre-seed standard Processing Purpose
    await prisma.processingPurpose.create({
      data: {
        organizationId: org.id,
        name: 'Customer Account & Service Delivery',
        description: 'Processing customer identity and service metadata under Section 4 DPDP Act consent.',
        lawfulBasis: 'CONSENT',
        owner: email,
        status: 'ACTIVE',
      },
    });

    // 7. Log immutable audit trail
    await logAuditEvent({
      organizationId: org.id,
      actorType: 'USER',
      actorId: user.id,
      actorEmail: user.email,
      action: 'ORGANIZATION.REGISTER',
      targetType: 'ORGANIZATION',
      targetId: org.id,
      outcome: 'SUCCESS',
      metadata: { orgName: org.name, slug: org.slug },
    });

    // 8. Generate Session & Set Cookie for immediate login
    const sessionPayload: SessionPayload = {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      organizationId: org.id,
      organizationName: org.name,
      organizationSlug: org.slug,
      role: 'ORG_ADMIN',
    };

    const token = await createSessionToken(sessionPayload);
    const response = NextResponse.json({
      success: true,
      message: 'Organization registered successfully',
      organization: { id: org.id, name: org.name, slug: org.slug },
      connectorToken: machineToken,
      session: sessionPayload,
    });

    response.cookies.set('dpdp_session_token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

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
