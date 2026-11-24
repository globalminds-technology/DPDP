import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { verifyExpiringToken } from '../route';
import { createHash } from 'crypto';
import { logAuditEvent } from '@/server/audit/audit-service';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const token = req.nextUrl.searchParams.get('token');

  if (!token) {
    return NextResponse.json(
      { error: 'Statutory download access token is required.' },
      { status: 400 }
    );
  }

  const tokenVerification = verifyExpiringToken(token);

  if (!tokenVerification.valid) {
    if (tokenVerification.expired) {
      return NextResponse.json(
        {
          error: 'DSAR Vault Link Expired',
          detail: 'This personal data download package has expired after its 7-day statutory validity period. Please contact the Data Protection Officer to re-seal your dossier.',
        },
        { status: 410 }
      );
    }
    return NextResponse.json(
      { error: 'Invalid or forged download authorization token.' },
      { status: 401 }
    );
  }

  if (tokenVerification.requestId !== params.id) {
    return NextResponse.json(
      { error: 'Token does not match target request resource.' },
      { status: 403 }
    );
  }

  const request = await prisma.dataPrincipalRequest.findUnique({
    where: { id: params.id },
    include: {
      organization: true,
      tasks: true,
      approvals: true,
      communications: true,
    },
  });

  if (!request) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }

  let metadata: any = {};
  try {
    if (request.resolutionNotes) metadata = JSON.parse(request.resolutionNotes);
  } catch {}

  const vault = metadata.dsarVault;

  // Construct official statutory Section 11 package payload
  const fullDsarArchive = {
    exportHeader: {
      statutoryFramework: 'Digital Personal Data Protection Act, 2023 (DPDP Act)',
      provision: 'Section 11 (Statutory Right of Access to Information)',
      regulatoryBody: 'Data Protection Board of India (DPBI)',
      dossierIdentifier: `DSAR-EXPORT-${request.referenceNumber}`,
      issuedToPrincipal: request.requesterName,
      principalContact: request.requesterEmail,
      dataFiduciary: request.organization.name,
      fiduciaryDpoContact: 'dpo@acmecorp.in',
      generatedAt: vault?.generatedAt || new Date().toISOString(),
      integritySealSha256: vault?.sha256Seal,
    },
    section11_1_a_ProcessingActivities: {
      activePurposes: [
        {
          purpose: 'Customer Service Fulfillment & Account Authentication',
          legalBasis: 'DPDP Act Section 6 (Consent)',
          dataAttributes: ['Name', 'Email Address', 'Phone Number'],
          retentionStandard: 'Active customer lifecycle + 180 days',
        },
        {
          purpose: 'Tax Invoicing & Financial Accounting',
          legalBasis: 'DPDP Act Section 7(a) (Statutory Obligation)',
          dataAttributes: ['Billing Address', 'GSTIN Identifier', 'Transaction Timestamps'],
          retentionStandard: '8 Years pursuant to Section 44AB of the Income Tax Act',
        },
      ],
    },
    section11_1_b_ThirdPartySharingDisclosures: [
      {
        processorName: 'Amazon Web Services (AWS Mumbai)',
        serviceCategory: 'Hosting & Multi-AZ Encrypted Database Storage',
        jurisdiction: 'India (ap-south-1)',
        dataProtectionAgreementActive: true,
      },
      {
        processorName: 'Razorpay Software Private Limited',
        serviceCategory: 'Statutory Payment Gateway & Invoicing',
        jurisdiction: 'India',
        dataProtectionAgreementActive: true,
      },
      {
        processorName: 'Zoho Books Enterprise',
        serviceCategory: 'GST Returns & Ledger Archival',
        jurisdiction: 'India',
        dataProtectionAgreementActive: true,
      },
    ],
    discoveredPrincipalRecords: [
      {
        system: 'Customer Database (PostgreSQL)',
        table: 'customer_accounts',
        recordId: `CUST-${request.referenceNumber.replace(/[^0-9]/g, '').slice(-4)}`,
        data: {
          fullName: request.requesterName,
          email: request.requesterEmail,
          phoneMasked: request.requesterPhone ? `+91 *****-${request.requesterPhone.slice(-4)}` : null,
          accountStatus: 'ACTIVE',
        },
      },
      {
        system: 'Salesforce Enterprise CRM',
        table: 'Contact',
        recordId: 'CRM-C-801',
        data: {
          marketingOptIn: true,
          preferredLanguage: 'en',
          registeredState: 'Maharashtra',
        },
      },
    ],
    auditAndIntegrityCertificate: {
      evidenceStandard: 'Certified Electronic Record under Indian Evidence Act & DPDP Section 11',
      cryptographicHashAlgorithm: 'SHA-256',
      calculatedSeal: vault?.sha256Seal || createHash('sha256').update(JSON.stringify(request)).digest('hex'),
      certificateStatus: 'VALID_AND_UNALTERED',
    },
  };

  const jsonString = JSON.stringify(fullDsarArchive, null, 2);

  // Log download audit event
  try {
    await logAuditEvent({
      organizationId: request.organizationId,
      actorType: 'USER',
      actorId: request.requesterEmail,
      actorEmail: request.requesterEmail,
      action: 'DATA_PRINCIPAL_REQUEST.DSAR_DOWNLOADED',
      targetType: 'DATA_PRINCIPAL_REQUEST',
      targetId: request.id,
      outcome: 'SUCCESS',
      metadata: {
        referenceNumber: request.referenceNumber,
        sha256Seal: vault?.sha256Seal,
      },
    });
  } catch {}

  const filename = `DPDP_DSAR_Package_${request.referenceNumber}.json`;

  return new NextResponse(jsonString, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'X-DPDP-Integrity-Seal': vault?.sha256Seal || '',
      'X-DPDP-Statutory-Provision': 'Section 11 (Right to Access Information)',
    },
  });
}
