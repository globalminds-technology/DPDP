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
      dpoName,
      dpoEmail,
      dpoPhone,
      dpoAddress,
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

    const effectiveDpoName = dpoName || adminName || `${organizationName} DPO`;
    const effectiveDpoEmail = dpoEmail || dpoContact || email;
    const effectiveDpoPhone = dpoPhone || '+91 (080) 4129-9000';
    const effectiveDpoAddress = dpoAddress || 'Statutory Registered Office, India';

    // 1-5. Create Organization, Admin, optional separate DPO, Super Admin oversight, and Processing Purpose atomically
    const passwordHash = await bcrypt.hash(password, 10);

    const { org, user } = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: organizationName,
          slug: cleanSlug,
          status: 'ACTIVE',
          settings: JSON.stringify({
            industry: industry || 'Technology & Digital Services',
            dpoName: effectiveDpoName,
            dpoEmail: effectiveDpoEmail,
            dpoContact: effectiveDpoEmail,
            dpoPhone: effectiveDpoPhone,
            dpoAddress: effectiveDpoAddress,
            timezone: 'Asia/Kolkata',
            retentionAlertDays: 30,
            enforceDualApprovalForDeletion: true,
          }),
        },
      });

      const user = await tx.userIdentity.create({
        data: {
          email,
          displayName: adminName || organizationName + ' Admin',
          passwordHash,
          status: 'ACTIVE',
        },
      });

      await tx.organizationMembership.create({
        data: {
          organizationId: org.id,
          userIdentityId: user.id,
          role: 'ORG_ADMIN',
          status: 'ACTIVE',
        },
      });

      // Create separate DPO user only if distinct from Admin (schema allows 1 membership per user per org)
      if (effectiveDpoEmail.toLowerCase() !== email.toLowerCase()) {
        let dpoUser = await tx.userIdentity.findUnique({
          where: { email: effectiveDpoEmail },
        });
        if (!dpoUser) {
          dpoUser = await tx.userIdentity.create({
            data: {
              email: effectiveDpoEmail,
              displayName: effectiveDpoName,
              passwordHash,
              status: 'ACTIVE',
            },
          });
        }
        await tx.organizationMembership.create({
          data: {
            organizationId: org.id,
            userIdentityId: dpoUser.id,
            role: 'DPO',
            status: 'ACTIVE',
          },
        });
      }

      // Add Super Admin as PLATFORM_ADMIN member so Super Admin can help oversee
      const superAdmin = await tx.userIdentity.findUnique({
        where: { email: 'admin@dpdp-platform.gov' },
      });
      if (superAdmin && superAdmin.id !== user.id) {
        await tx.organizationMembership.create({
          data: {
            organizationId: org.id,
            userIdentityId: superAdmin.id,
            role: 'PLATFORM_ADMIN',
            status: 'ACTIVE',
          },
        });
      }

      await tx.processingPurpose.create({
        data: {
          organizationId: org.id,
          name: 'Customer Account & Service Delivery',
          description: 'Processing customer identity and service metadata under Section 4 DPDP Act consent.',
          lawfulBasis: 'CONSENT',
          owner: email,
          status: 'ACTIVE',
        },
      });

      return { org, user };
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
