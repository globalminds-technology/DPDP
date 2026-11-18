import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { NotificationService } from '@/server/notifications/email-service';
import { prisma } from '@/server/db';

export async function GET() {
  const { session, errorResponse } = await authorizeUser('AUDIT_VIEW');
  if (errorResponse) return errorResponse;

  const outbox = NotificationService.getOutbox();
  const smtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER);

  return NextResponse.json({
    status: 'ACTIVE',
    smtpConfigured,
    smtpHost: process.env.SMTP_HOST || 'Simulated Outbox (Dev/Staging)',
    fromAddress: process.env.SMTP_FROM || 'dpo-notifications@dpdp.local',
    recentDispatches: outbox,
  });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('ORG_SETTINGS_MANAGE');
  if (errorResponse) return errorResponse;

  const { type, recipient, testMessage } = await req.json();

  if (!recipient) {
    return NextResponse.json({ error: 'Recipient email or phone number is required' }, { status: 400 });
  }

  const org = await prisma.organization.findUnique({
    where: { id: session.organizationId },
    select: { name: true, slug: true },
  });

  const orgName = org?.name || 'DPDP Enterprise';

  if (type === 'SMS') {
    const entry = await NotificationService.sendSmsNotification({
      phoneNumber: recipient,
      message: testMessage || `[DPDP Notice] Test SMS statutory verification alert from ${orgName}.`,
      organizationId: session.organizationId,
      referenceNumber: 'TEST-SMS-001',
    });
    return NextResponse.json({ success: true, entry });
  }

  // Otherwise Email
  const entry = await NotificationService.sendCitizenAcknowledgmentEmail({
    recipientEmail: recipient,
    recipientName: 'Test Recipient',
    referenceNumber: `TEST-REF-${Date.now().toString().slice(-4)}`,
    requestType: 'ACCESS',
    organizationName: orgName,
    organizationSlug: org?.slug || 'acme-tech',
    slaDays: 30,
    organizationId: session.organizationId,
  });

  return NextResponse.json({ success: true, entry });
}
