import { NextResponse } from 'next/server';
import { prisma } from '@/server/db';

export async function GET() {
  try {
    const orgs = await prisma.organization.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        name: true,
        slug: true,
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ organizations: orgs });
  } catch (error) {
    console.error('Error listing public portal organizations:', error);
    return NextResponse.json({ error: 'Failed to load organizations' }, { status: 500 });
  }
}
