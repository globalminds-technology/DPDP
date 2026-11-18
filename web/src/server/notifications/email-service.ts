import nodemailer from 'nodemailer';
import { prisma } from '../db';
import { logAuditEvent } from '../audit/audit-service';

export interface NotificationLogEntry {
  id: string;
  type: 'EMAIL' | 'SMS';
  recipient: string;
  subject: string;
  status: 'DELIVERED' | 'SIMULATED' | 'FAILED';
  channel: string;
  previewText: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

// Global in-memory log buffer for instantaneous audit display across requests
const notificationOutbox: NotificationLogEntry[] = [];

/**
 * Configure Nodemailer transport.
 * If SMTP credentials exist in environment, uses real SMTP.
 * Otherwise, uses a safe simulated mock transport that outputs to logger.
 */
function getTransporter() {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    return nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  }

  // Simulated fallback transport
  return null;
}

export class NotificationService {
  private static fromAddress = process.env.SMTP_FROM || 'DPDP Compliance Engine <dpo-notifications@dpdp.local>';

  /**
   * Dispatches Citizen Request Intake Acknowledgment (DPDP Section 12)
   */
  static async sendCitizenAcknowledgmentEmail(params: {
    recipientEmail: string;
    recipientName: string;
    referenceNumber: string;
    requestType: string;
    organizationName: string;
    organizationSlug?: string;
    slaDays?: number;
    organizationId?: string;
  }) {
    const sla = params.slaDays || 30;
    const trackingUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/portal/${params.organizationSlug || 'acme-tech'}`;
    const subject = `[DPDP Notice] Acknowledgment of Request ${params.referenceNumber} — ${params.organizationName}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #0f172a; padding: 24px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: -0.5px;">DPDP Compliance Portal</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #94a3b8;">Digital Personal Data Protection Act, 2023</p>
        </div>
        <div style="padding: 24px; color: #334155; line-height: 1.6;">
          <p style="font-size: 15px; margin-top: 0;">Dear <strong>${params.recipientName}</strong>,</p>
          <p>We confirm receipt of your statutory request under the Digital Personal Data Protection Act, 2023 submitted to <strong>${params.organizationName}</strong>.</p>
          
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <div style="font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 4px;">Statutory Reference Number</div>
            <div style="font-size: 20px; font-family: monospace; font-weight: bold; color: #1e293b;">${params.referenceNumber}</div>
            <div style="margin-top: 10px; font-size: 13px; color: #475569;">
              <strong>Request Type:</strong> ${params.requestType}<br>
              <strong>Statutory SLA:</strong> ${sla} Calendar Days (Section 12)<br>
              <strong>Status:</strong> Under Identity & Scope Verification
            </div>
          </div>

          <p style="font-size: 14px;">You can track the live progress of your request or provide additional clarifying identity records using your reference code at our verified Data Principal portal:</p>
          
          <div style="text-align: center; margin: 28px 0;">
            <a href="${trackingUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">
              Track My Request Online &rarr;
            </a>
          </div>

          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
            Under Section 14 of the DPDP Act, you also hold the right to nominate an authorized representative in the event of death or incapacity. If you did not lodge this request, contact our Data Protection Officer immediately at <a href="mailto:dpo@dpdp.local" style="color: #2563eb;">dpo@dpdp.local</a>.
          </p>
        </div>
        <div style="background-color: #f1f5f9; padding: 12px 24px; text-align: center; font-size: 11px; color: #64748b;">
          &copy; ${new Date().getFullYear()} ${params.organizationName} &bull; Powered by Antigravity DPDP Compliance Architecture
        </div>
      </div>
    `;

    return this.dispatchEmail({
      to: params.recipientEmail,
      subject,
      html,
      previewText: `Acknowledged ${params.requestType} request ${params.referenceNumber} for ${params.recipientName}`,
      organizationId: params.organizationId,
      metadata: { referenceNumber: params.referenceNumber, type: 'CITIZEN_ACKNOWLEDGMENT' },
    });
  }

  /**
   * Dispatches Citizen Status Update (e.g. Completed, Rejected, Fulfilled)
   */
  static async sendCitizenStatusUpdateEmail(params: {
    recipientEmail: string;
    recipientName: string;
    referenceNumber: string;
    requestType: string;
    newStatus: string;
    organizationName: string;
    organizationSlug?: string;
    downloadUrl?: string;
    reason?: string;
    organizationId?: string;
  }) {
    const trackingUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/portal/${params.organizationSlug || 'acme-tech'}`;
    const subject = `[Status Update] Request ${params.referenceNumber} is now ${params.newStatus} — ${params.organizationName}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #0f172a; padding: 20px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 18px;">DPDP Compliance Portal Status Update</h2>
        </div>
        <div style="padding: 24px; color: #334155; line-height: 1.6;">
          <p>Dear <strong>${params.recipientName}</strong>,</p>
          <p>The status of your statutory request <strong>${params.referenceNumber}</strong> has been updated to:</p>
          
          <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 16px 0; text-align: center;">
            <span style="font-size: 18px; font-weight: bold; color: #166534; letter-spacing: 0.5px;">${params.newStatus}</span>
            ${params.reason ? `<div style="font-size: 13px; color: #374151; margin-top: 8px;"><strong>Reason/Notes:</strong> ${params.reason}</div>` : ''}
          </div>

          ${
            params.downloadUrl
              ? `
            <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
              <h4 style="margin: 0 0 8px; color: #1e40af;">Encrypted Personal Data Package Ready</h4>
              <p style="font-size: 13px; color: #1e3a8a; margin-bottom: 14px;">Pursuant to DPDP Section 11, your requested personal data export has been cryptographically sealed and is available for secure download.</p>
              <a href="${params.downloadUrl}" style="background-color: #2563eb; color: #ffffff; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 13px; display: inline-block;">
                Download Secure DSAR Package &rarr;
              </a>
            </div>
          `
              : ''
          }

          <div style="text-align: center; margin-top: 24px;">
            <a href="${trackingUrl}" style="color: #2563eb; text-decoration: underline; font-size: 14px;">
              View full request audit trail in Citizen Portal
            </a>
          </div>
        </div>
      </div>
    `;

    return this.dispatchEmail({
      to: params.recipientEmail,
      subject,
      html,
      previewText: `Status updated to ${params.newStatus} for ${params.referenceNumber}`,
      organizationId: params.organizationId,
      metadata: { referenceNumber: params.referenceNumber, newStatus: params.newStatus },
    });
  }

  /**
   * Dispatches Urgent Alert to Data Protection Officer (DPO)
   */
  static async sendDpoUrgentAlertEmail(params: {
    dpoEmail: string;
    orgName: string;
    requestType: string;
    referenceNumber: string;
    requesterName: string;
    requesterEmail: string;
    isMinor?: boolean;
    isNomination?: boolean;
    organizationId?: string;
  }) {
    const subject = `🚨 [URGENT DPO ACTION REQUIRED] New ${params.requestType} Lodged (${params.referenceNumber})`;
    const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/org/requests`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #fecaca; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #dc2626; padding: 20px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 18px;">🚨 URGENT DPDP STATUTORY ALERT</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #fecaca;">Action Required by Data Protection Officer (DPO)</p>
        </div>
        <div style="padding: 24px; color: #334155; line-height: 1.6;">
          <p>A new Data Principal Request requires your immediate oversight to fulfill statutory obligations:</p>
          
          <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <div style="font-size: 16px; font-weight: bold; color: #9f1239; margin-bottom: 8px;">Reference: ${params.referenceNumber}</div>
            <table style="width: 100%; font-size: 13px; color: #4c0519;">
              <tr><td style="padding: 3px 0;"><strong>Type:</strong></td><td>${params.requestType}</td></tr>
              <tr><td style="padding: 3px 0;"><strong>Data Principal:</strong></td><td>${params.requesterName} (${params.requesterEmail})</td></tr>
              ${params.isMinor ? `<tr><td style="padding: 3px 0; color: #b91c1c;"><strong>Section 9 Notice:</strong></td><td style="color: #b91c1c; font-weight: bold;">CHILD DATA (Verifiable Parental Consent Mandatory)</td></tr>` : ''}
              ${params.isNomination ? `<tr><td style="padding: 3px 0; color: #7c3aed;"><strong>Section 14 Notice:</strong></td><td style="color: #7c3aed; font-weight: bold;">RIGHT OF NOMINATION REGISTERED</td></tr>` : ''}
              <tr><td style="padding: 3px 0;"><strong>Statutory SLA:</strong></td><td>30 Calendar Days (Clock Active)</td></tr>
            </table>
          </div>

          <div style="text-align: center; margin: 24px 0;">
            <a href="${adminUrl}" style="background-color: #dc2626; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">
              Review in DPO Command Center &rarr;
            </a>
          </div>
        </div>
      </div>
    `;

    return this.dispatchEmail({
      to: params.dpoEmail,
      subject,
      html,
      previewText: `Alert DPO: ${params.requestType} ${params.referenceNumber} from ${params.requesterName}`,
      organizationId: params.organizationId,
      metadata: { referenceNumber: params.referenceNumber, targetRole: 'DPO' },
    });
  }

  /**
   * Dispatches Section 8(6) Critical Data Breach Alert
   */
  static async sendDpoBreachAlertEmail(params: {
    dpoEmail: string;
    orgName: string;
    incidentTitle: string;
    severity: string;
    referenceNumber: string;
    organizationId?: string;
  }) {
    const subject = `🚨 [DPDP SECTION 8(6) BREACH ALERT] ${params.incidentTitle} (${params.referenceNumber})`;
    const adminUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/org/incidents`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 2px solid #ef4444; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #991b1b; padding: 20px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">CRITICAL PERSONAL DATA BREACH DETECTED</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #fca5a5;">Mandatory Section 8(6) & CERT-In 72-Hour Regulatory Clock</p>
        </div>
        <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
          <p><strong>Incident Reference:</strong> <span style="font-family: monospace; font-size: 16px; font-weight: bold;">${params.referenceNumber}</span></p>
          <p><strong>Incident Title:</strong> ${params.incidentTitle}</p>
          <p><strong>Severity:</strong> <span style="background: #fee2e2; color: #991b1b; padding: 2px 8px; border-radius: 4px; font-weight: bold;">${params.severity}</span></p>
          <p style="color: #b91c1c; font-size: 14px; font-weight: bold;">
            Under Section 8(6) of the DPDP Act 2023, the Data Fiduciary must give notice of personal data breach to the Data Protection Board of India (DPBI) and affected Data Principals without undue delay.
          </p>
          <div style="text-align: center; margin: 24px 0;">
            <a href="${adminUrl}" style="background-color: #991b1b; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">
              Open Incident Management & DPBI Escalation &rarr;
            </a>
          </div>
        </div>
      </div>
    `;

    return this.dispatchEmail({
      to: params.dpoEmail,
      subject,
      html,
      previewText: `Critical Breach Alert: ${params.incidentTitle} [${params.severity}]`,
      organizationId: params.organizationId,
      metadata: { referenceNumber: params.referenceNumber, targetRole: 'DPO', severity: params.severity },
    });
  }

  /**
   * Dispatches SMS Notification (simulated / transactional webhook)
   */
  static async sendSmsNotification(params: {
    phoneNumber: string;
    message: string;
    organizationId?: string;
    referenceNumber?: string;
  }) {
    const entry: NotificationLogEntry = {
      id: `sms-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type: 'SMS',
      recipient: params.phoneNumber,
      subject: 'DPDP Statutory SMS Alert',
      status: 'SIMULATED',
      channel: 'SMS_GATEWAY (TRAI DLT Template Registered)',
      previewText: params.message,
      timestamp: new Date().toISOString(),
      metadata: { referenceNumber: params.referenceNumber },
    };

    notificationOutbox.unshift(entry);
    if (notificationOutbox.length > 50) notificationOutbox.pop();

    console.log(`[SMS Gateway] Dispatched SMS to ${params.phoneNumber}: "${params.message}"`);
    return entry;
  }

  /**
   * Core dispatcher that handles SMTP transport or simulation
   */
  private static async dispatchEmail(params: {
    to: string;
    subject: string;
    html: string;
    previewText: string;
    organizationId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<NotificationLogEntry> {
    const transporter = getTransporter();
    let status: 'DELIVERED' | 'SIMULATED' | 'FAILED' = 'SIMULATED';

    if (transporter) {
      try {
        await transporter.sendMail({
          from: this.fromAddress,
          to: params.to,
          subject: params.subject,
          html: params.html,
        });
        status = 'DELIVERED';
      } catch (err: any) {
        console.error('[NotificationService] SMTP delivery failed, falling back to simulated log:', err.message);
        status = 'FAILED';
      }
    } else {
      console.log(`[NotificationService: SIMULATED EMAIL] To: ${params.to} | Subject: "${params.subject}"`);
    }

    const logEntry: NotificationLogEntry = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type: 'EMAIL',
      recipient: params.to,
      subject: params.subject,
      status,
      channel: transporter ? 'SMTP_LIVE' : 'SIMULATED_TRANSACTIONAL_OUTBOX',
      previewText: params.previewText,
      timestamp: new Date().toISOString(),
      metadata: params.metadata,
    };

    notificationOutbox.unshift(logEntry);
    if (notificationOutbox.length > 50) notificationOutbox.pop();

    if (params.organizationId) {
      try {
        await logAuditEvent({
          organizationId: params.organizationId,
          actorType: 'SYSTEM',
          actorId: 'notification-service',
          action: 'NOTIFICATION.DISPATCH',
          targetType: 'NOTIFICATION',
          targetId: logEntry.id,
          outcome: status === 'FAILED' ? 'FAILURE' : 'SUCCESS',
          metadata: {
            recipient: params.to,
            subject: params.subject,
            type: logEntry.type,
            status,
            channel: logEntry.channel,
          },
        });
      } catch {
        // Continue even if audit fails
      }
    }

    return logEntry;
  }

  /**
   * Returns recent outbox notifications
   */
  static getOutbox(): NotificationLogEntry[] {
    return [...notificationOutbox];
  }
}
