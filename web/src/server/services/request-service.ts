import { prisma } from '../db';
import { logAuditEvent } from '../audit/audit-service';
import { NotificationService } from '../notifications/email-service';

export async function createDataPrincipalRequest(data: {
  organizationId: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
  requestType: 'ACCESS' | 'CORRECTION' | 'ERASURE' | 'NOMINATION' | 'GRIEVANCE';
  priority?: string;
  channel?: string;
  notes?: string;
  actorId?: string;
  isMinor?: boolean;
  parentName?: string;
  parentContact?: string;
  parentRelationship?: string;
  verificationMethod?: string;
  nomineeName?: string;
  nomineeContact?: string;
  nomineeRelationship?: string;
  correctionFields?: Record<string, string>;
}) {
  const currentYear = new Date().getFullYear();
  const count = await prisma.dataPrincipalRequest.count({
    where: { organizationId: data.organizationId },
  });
  const seq = String(count + 1).padStart(4, '0');
  const referenceNumber = `DPR-${currentYear}-${seq}`;

  // Default due date: 30 days per statutory standard (or 15 for priority)
  const daysAllowed = data.priority === 'HIGH' ? 15 : 30;
  const dueAt = new Date(Date.now() + daysAllowed * 86400000);

  const meta: any = {};
  if (data.isMinor) {
    meta.isMinor = true;
    meta.parentName = data.parentName;
    meta.parentContact = data.parentContact;
    meta.parentRelationship = data.parentRelationship;
    meta.verificationMethod = data.verificationMethod || 'AADHAAR_OTP';
    meta.childProtectionFlags = {
      behavioralTrackingBlocked: true,
      targetedAdsBlocked: true,
      wellbeingAssessed: true,
    };
  }
  if (data.nomineeName) {
    meta.nominee = {
      nomineeName: data.nomineeName,
      nomineeContact: data.nomineeContact,
      nomineeRelationship: data.nomineeRelationship || 'SPOUSE',
      statutoryBasis: 'DPDP_ACT_SECTION_14',
      scope: 'INCAPACITY_AND_DEATH',
      registeredAt: new Date().toISOString(),
    };
  }
  if (data.correctionFields && typeof data.correctionFields === 'object') {
    const allowedKeys = ['full_name', 'phone_number', 'city', 'pan_number'];
    const requestedChanges: Record<string, string> = {};
    for (const key of allowedKeys) {
      const val = data.correctionFields[key];
      if (typeof val === 'string' && val.trim()) {
        requestedChanges[key] = val.trim();
      }
    }
    if (Object.keys(requestedChanges).length > 0) {
      meta.correction = {
        requestedChanges,
        statutoryBasis: 'DPDP_ACT_SECTION_12',
        submittedAt: new Date().toISOString(),
      };
    }
  }

  const resolutionNotes = Object.keys(meta).length > 0 ? JSON.stringify(meta) : null;

  const request = await prisma.dataPrincipalRequest.create({
    data: {
      organizationId: data.organizationId,
      referenceNumber,
      requesterName: data.requesterName,
      requesterEmail: data.requesterEmail,
      requesterPhone: data.requesterPhone,
      requestType: data.requestType,
      priority: data.priority || 'MEDIUM',
      status: 'INTAKE',
      identityVerificationStatus: data.isMinor ? 'PENDING_PARENTAL_VERIFICATION' : 'UNVERIFIED',
      resolutionNotes,
      dueAt,
    },
  });

  await prisma.requestStatusEvent.create({
    data: {
      requestId: request.id,
      fromStatus: 'NONE',
      toStatus: 'INTAKE',
      actorId: data.actorId || data.requesterEmail,
      reason: 'Request submitted via Data Principal intake portal',
    },
  });

  await prisma.requestCommunication.create({
    data: {
      requestId: request.id,
      channel: 'PORTAL',
      direction: 'OUTBOUND',
      sender: 'system',
      subject: `Acknowledgment of Request ${referenceNumber}`,
      message: `Your request (${data.requestType}) has been logged. Tracking reference: ${referenceNumber}. Please verify your identity if requested.`,
    },
  });

  if (data.notes && data.notes.trim()) {
    await prisma.requestCommunication.create({
      data: {
        requestId: request.id,
        channel: 'PORTAL',
        direction: 'INBOUND',
        sender: data.requesterEmail,
        subject: `Requester Notes (${data.requestType})`,
        message: data.notes.trim(),
      },
    });
  }

  await logAuditEvent({
    organizationId: data.organizationId,
    actorType: 'USER',
    actorId: data.actorId || data.requesterEmail,
    action: 'DATA_PRINCIPAL_REQUEST.CREATE',
    targetType: 'DATA_PRINCIPAL_REQUEST',
    targetId: request.id,
    outcome: 'SUCCESS',
    metadata: { referenceNumber, requestType: data.requestType },
  });

  // Automated Statutory Notification Dispatch (Email & SMS)
  try {
    const org = await prisma.organization.findUnique({
      where: { id: data.organizationId },
      select: { name: true, slug: true },
    });

    const membership = await prisma.organizationMembership.findFirst({
      where: {
        organizationId: data.organizationId,
        role: { in: ['DPO', 'ORG_ADMIN'] },
      },
      include: { user: true },
    });

    const orgName = org?.name || 'DPDP Data Fiduciary';
    const orgSlug = org?.slug || 'acme-tech';
    const dpoEmail = membership?.user?.email || 'dpo@acme.example.in';

    // 1. Citizen Acknowledgment Email
    await NotificationService.sendCitizenAcknowledgmentEmail({
      recipientEmail: data.requesterEmail,
      recipientName: data.requesterName,
      referenceNumber,
      requestType: data.requestType,
      organizationName: orgName,
      organizationSlug: orgSlug,
      slaDays: daysAllowed,
      organizationId: data.organizationId,
    });

    // 2. Citizen SMS Notification if phone provided
    if (data.requesterPhone && data.requesterPhone.trim()) {
      await NotificationService.sendSmsNotification({
        phoneNumber: data.requesterPhone,
        message: `Your DPDP statutory request (${data.requestType}) is registered with ${orgName}. Ref: ${referenceNumber}. Track status at /portal/${orgSlug}`,
        organizationId: data.organizationId,
        referenceNumber,
      });
    }

    // 3. Urgent DPO Alert Email
    await NotificationService.sendDpoUrgentAlertEmail({
      dpoEmail,
      orgName,
      requestType: data.requestType,
      referenceNumber,
      requesterName: data.requesterName,
      requesterEmail: data.requesterEmail,
      isMinor: !!data.isMinor,
      isNomination: !!data.nomineeName,
      organizationId: data.organizationId,
    });
  } catch (notifErr: any) {
    console.warn('[RequestService] Automated notification dispatch error:', notifErr.message);
  }

  return request;
}

export async function updateRequestStatus(
  requestId: string,
  organizationId: string,
  toStatus: string,
  actorId: string,
  reason?: string
) {
  const existing = await prisma.dataPrincipalRequest.findUnique({
    where: { id: requestId, organizationId },
  });
  if (!existing) throw new Error('Request not found');

  const updated = await prisma.dataPrincipalRequest.update({
    where: { id: requestId },
    data: {
      status: toStatus,
      closedAt: toStatus === 'COMPLETED' || toStatus === 'REJECTED' ? new Date() : undefined,
    },
  });

  await prisma.requestStatusEvent.create({
    data: {
      requestId,
      fromStatus: existing.status,
      toStatus,
      actorId,
      reason: reason || `Status changed from ${existing.status} to ${toStatus}`,
    },
  });

  await logAuditEvent({
    organizationId,
    actorType: 'USER',
    actorId,
    action: 'DATA_PRINCIPAL_REQUEST.STATUS_CHANGE',
    targetType: 'DATA_PRINCIPAL_REQUEST',
    targetId: requestId,
    outcome: 'SUCCESS',
    metadata: { from: existing.status, to: toStatus, reason },
  });

  // Notify citizen on status resolution
  if (['COMPLETED', 'REJECTED', 'FULFILLED', 'IN_PROGRESS'].includes(toStatus)) {
    try {
      const org = await prisma.organization.findUnique({
        where: { id: organizationId },
        select: { name: true, slug: true },
      });
      await NotificationService.sendCitizenStatusUpdateEmail({
        recipientEmail: existing.requesterEmail,
        recipientName: existing.requesterName,
        referenceNumber: existing.referenceNumber,
        requestType: existing.requestType,
        newStatus: toStatus,
        organizationName: org?.name || 'DPDP Data Fiduciary',
        organizationSlug: org?.slug || 'acme-tech',
        reason,
        organizationId,
      });
    } catch (notifErr: any) {
      console.warn('[RequestService] Status notification error:', notifErr.message);
    }
  }

  return updated;
}

export async function updateVerificationStatus(
  requestId: string,
  organizationId: string,
  verificationStatus: 'UNVERIFIED' | 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED',
  actorId: string,
  notes?: string
) {
  const updated = await prisma.dataPrincipalRequest.update({
    where: { id: requestId, organizationId },
    data: {
      identityVerificationStatus: verificationStatus,
      resolutionNotes: notes,
    },
  });

  await logAuditEvent({
    organizationId,
    actorType: 'USER',
    actorId,
    action: 'DATA_PRINCIPAL_REQUEST.VERIFICATION_UPDATE',
    targetType: 'DATA_PRINCIPAL_REQUEST',
    targetId: requestId,
    outcome: 'SUCCESS',
    metadata: { verificationStatus, notes },
  });

  return updated;
}

