import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tenantSlug, subjectReference, eventType, categories, channel } = body;

    if (!tenantSlug || !subjectReference) {
      return NextResponse.json({ error: 'Missing tenantSlug or subjectReference' }, { status: 400 });
    }

    const org = await prisma.organization.findUnique({
      where: { slug: tenantSlug },
      include: { processingPurposes: true },
    });

    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // Find or create default website processing purpose
    let purpose = org.processingPurposes.find((p) => p.name.includes('Website') || p.name.includes('Analytics'));
    if (!purpose) {
      purpose = await prisma.processingPurpose.create({
        data: {
          organizationId: org.id,
          name: 'Website Operations & Analytics',
          description: 'Telemetry and cookie preference capture via public website consent banner.',
          lawfulBasis: 'CONSENT',
          owner: 'Privacy Team',
          status: 'ACTIVE',
        },
      });
    }

    // Record the consent event
    const consentRecord = await prisma.consentEvent.create({
      data: {
        organizationId: org.id,
        purposeId: purpose.id,
        subjectReference: subjectReference,
        eventType: eventType || 'GRANTED',
        channel: channel || 'WEB_BANNER',
        occurredAt: new Date(),
      },
    });

    // Log tamper-evident audit event
    await logAuditEvent({
      organizationId: org.id,
      actorType: 'USER',
      actorId: subjectReference,
      action: 'CONSENT.WEB_BANNER_RECORDED',
      targetType: 'CONSENT_EVENT',
      targetId: consentRecord.id,
      outcome: 'SUCCESS',
      metadata: {
        eventType,
        categories: categories || {},
        channel: channel || 'WEB_BANNER',
      },
    });

    return NextResponse.json({
      success: true,
      consentId: consentRecord.id,
      message: 'Consent recorded in compliance with DPDP Act 2023.',
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
