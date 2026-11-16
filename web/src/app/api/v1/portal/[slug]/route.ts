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

    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        slug: org.slug,
        status: org.status,
        industry: parsedSettings.industry || 'Enterprise & Consumer Services',
        dpoEmail: parsedSettings.dpoEmail || `privacy@${org.slug}.in`,
        createdAt: org.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Error fetching portal organization:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
