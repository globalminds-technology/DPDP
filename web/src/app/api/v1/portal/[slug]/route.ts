import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const slug = params?.slug;
    if (!slug) {
      return NextResponse.json({ error: 'Slug is required' }, { status: 400 });
    }

    const org = await prisma.organization.findUnique({
      where: { slug: slug.toLowerCase() },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        settings: true,
        createdAt: true,
        memberships: {
          include: {
            user: {
              select: {
                displayName: true,
                email: true,
              },
            },
          },
        },
        privacyNotices: {
          where: { status: 'PUBLISHED' },
          include: {
            publications: {
              orderBy: { publishedAt: 'desc' },
              take: 1,
            },
          },
          orderBy: { createdAt: 'desc' },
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

    // Resolve organization-specific DPO from memberships or settings
    const dpoMember = org.memberships.find((m) => m.role === 'DPO');
    const privacyMember = org.memberships.find((m) => m.role === 'PRIVACY_OFFICER');
    const adminMember = org.memberships.find((m) => m.role === 'ORG_ADMIN');

    const dpoName =
      parsedSettings.dpoName ||
      dpoMember?.user?.displayName ||
      privacyMember?.user?.displayName ||
      adminMember?.user?.displayName ||
      `${org.name} Data Protection Officer`;

    const dpoEmail =
      parsedSettings.dpoEmail ||
      parsedSettings.dpoContact ||
      dpoMember?.user?.email ||
      privacyMember?.user?.email ||
      adminMember?.user?.email ||
      `dpo@${org.slug}.in`;

    const dpoPhone = parsedSettings.dpoPhone || '+91 (080) 4129-9000';
    const dpoAddress =
      parsedSettings.dpoAddress ||
      'Level 4, Embassy Tech Village, Outer Ring Road, Devarabeesanahalli, Bengaluru, Karnataka - 560103, India';

    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        slug: org.slug,
        status: org.status,
        industry: parsedSettings.industry || 'Enterprise & Consumer Services',
        dpoName,
        dpoEmail,
        dpoPhone,
        dpoAddress,
        createdAt: org.createdAt,
        publishedNotices: org.privacyNotices.map((n) => ({
          id: n.id,
          name: n.name,
          language: n.language,
          version: n.publications[0]?.version || '1.0',
          title: n.publications[0]?.title || n.name,
          content: n.publications[0]?.content || '',
          contentHash: n.publications[0]?.contentHash || '',
          publishedAt: n.publications[0]?.publishedAt || n.createdAt,
        })),
      },
    });
  } catch (error: any) {
    console.error('Error fetching portal organization:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
