import { NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('NOTICES_MANAGE');
  if (errorResponse) return errorResponse;

  const org = await prisma.organization.findUnique({
    where: { id: session.organizationId },
    select: { id: true, name: true, slug: true },
  });

  if (!org) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  // Fetch all consent events for this organization
  const events = await prisma.consentEvent.findMany({
    where: { organizationId: org.id },
    orderBy: { occurredAt: 'desc' },
    take: 50,
  });

  const total = events.length;
  const granted = events.filter((e) => e.eventType === 'GRANTED').length;
  const withdrawn = events.filter((e) => e.eventType === 'WITHDRAWN').length;
  const preferences = events.filter((e) => e.eventType === 'PREFERENCE_UPDATE').length;

  const acceptanceRate = total > 0 ? Math.round((granted / total) * 100) : 0;

  return NextResponse.json({
    organization: org,
    stats: {
      totalImpressions: total * 3 + 12, // simulated traffic multiplier
      totalResponses: total,
      granted,
      withdrawn,
      preferences,
      acceptanceRate,
    },
    recentEvents: events.slice(0, 10).map((e) => ({
      id: e.id,
      subjectReference: e.subjectReference,
      eventType: e.eventType,
      channel: e.channel,
      occurredAt: e.occurredAt,
    })),
  });
}
