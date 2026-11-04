import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Seed ---');

  // Clean existing
  await prisma.auditEvent.deleteMany();
  await prisma.incidentEvidence.deleteMany();
  await prisma.incidentEvent.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.consentEvent.deleteMany();
  await prisma.noticePublication.deleteMany();
  await prisma.privacyNotice.deleteMany();
  await prisma.deletionVerification.deleteMany();
  await prisma.retentionException.deleteMany();
  await prisma.retentionReview.deleteMany();
  await prisma.retentionPolicy.deleteMany();
  await prisma.requestStatusEvent.deleteMany();
  await prisma.requestCommunication.deleteMany();
  await prisma.requestApproval.deleteMany();
  await prisma.requestTask.deleteMany();
  await prisma.dataPrincipalRequest.deleteMany();
  await prisma.connectorJobEvent.deleteMany();
  await prisma.connectorJob.deleteMany();
  await prisma.connectorInstance.deleteMany();
  await prisma.dataInventoryItem.deleteMany();
  await prisma.processingPurpose.deleteMany();
  await prisma.dataSource.deleteMany();
  await prisma.organizationMembership.deleteMany();
  await prisma.userIdentity.deleteMany();
  await prisma.organization.deleteMany();

  const defaultPasswordHash = await bcrypt.hash('Password@12345', 10);

  // 1. Organizations
  const orgAcme = await prisma.organization.create({
    data: {
      name: 'Acme Technologies India Pvt Ltd',
      slug: 'acme-tech',
      status: 'ACTIVE',
      settings: JSON.stringify({
        industry: 'Technology & Enterprise SaaS',
        dpoContact: 'dpo@acmecorp.in',
        timezone: 'Asia/Kolkata',
        retentionAlertDays: 30,
        enforceDualApprovalForDeletion: true,
      }),
    },
  });

  const orgApex = await prisma.organization.create({
    data: {
      name: 'Apex Financial Services Ltd',
      slug: 'apex-finance',
      status: 'ACTIVE',
      settings: JSON.stringify({
        industry: 'Banking & Financial Services',
        dpoContact: 'dpo@apexfinance.in',
        timezone: 'Asia/Kolkata',
        retentionAlertDays: 14,
        enforceDualApprovalForDeletion: true,
      }),
    },
  });

  // 2. Users with diverse roles
  const users = [
    {
      email: 'admin@dpdp-platform.gov',
      displayName: 'Super Admin (Platform)',
      role: 'PLATFORM_ADMIN',
      orgId: orgAcme.id,
    },
    {
      email: 'orgadmin@acmecorp.in',
      displayName: 'Vikram Mehta (Org Admin)',
      role: 'ORG_ADMIN',
      orgId: orgAcme.id,
    },
    {
      email: 'privacy@acmecorp.in',
      displayName: 'Neha Singhal (Privacy Officer)',
      role: 'PRIVACY_OFFICER',
      orgId: orgAcme.id,
    },
    {
      email: 'dpo@acmecorp.in',
      displayName: 'Arjun Nambiar (Data Protection Officer)',
      role: 'DPO',
      orgId: orgAcme.id,
    },
    {
      email: 'handler@acmecorp.in',
      displayName: 'Kavita Rao (Request Handler)',
      role: 'REQUEST_HANDLER',
      orgId: orgAcme.id,
    },
    {
      email: 'auditor@auditfirm.com',
      displayName: 'Deepak Joshi (External Auditor)',
      role: 'AUDITOR',
      orgId: orgAcme.id,
    },
    {
      email: 'security@acmecorp.in',
      displayName: 'Rohan Deshmukh (Incident Responder)',
      role: 'INCIDENT_RESPONDER',
      orgId: orgAcme.id,
    },
    {
      email: 'priya.sharma@example.com',
      displayName: 'Priya Sharma (Data Principal)',
      role: 'DATA_PRINCIPAL',
      orgId: orgAcme.id,
    },
  ];

  for (const u of users) {
    const user = await prisma.userIdentity.create({
      data: {
        email: u.email,
        displayName: u.displayName,
        passwordHash: defaultPasswordHash,
        status: 'ACTIVE',
      },
    });

    await prisma.organizationMembership.create({
      data: {
        organizationId: u.orgId,
        userIdentityId: user.id,
        role: u.role,
        status: 'ACTIVE',
      },
    });
  }

  // Also add org admin to Apex to demonstrate multi-tenant isolation
  const apexAdmin = await prisma.userIdentity.create({
    data: {
      email: 'admin@apexfinance.in',
      displayName: 'Sunil Rao (Apex Org Admin)',
      passwordHash: defaultPasswordHash,
      status: 'ACTIVE',
    },
  });
  await prisma.organizationMembership.create({
    data: {
      organizationId: orgApex.id,
      userIdentityId: apexAdmin.id,
      role: 'ORG_ADMIN',
      status: 'ACTIVE',
    },
  });

  // 3. Data Sources for Acme
  const srcHrms = await prisma.dataSource.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Workday HRMS Data Store',
      sourceType: 'HR_SYSTEM',
      owner: 'hr-tech@acmecorp.in',
      status: 'ACTIVE',
      config: JSON.stringify({
        host: 'hrms-internal.corp.local',
        port: 5432,
        database: 'hrms_prod',
        allowedTables: ['employees', 'emergency_contacts', 'bank_accounts'],
        readOnly: true,
      }),
    },
  });

  const srcCrm = await prisma.dataSource.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Salesforce Customer CRM',
      sourceType: 'CRM',
      owner: 'crm-admin@acmecorp.in',
      status: 'ACTIVE',
      config: JSON.stringify({
        endpoint: 'https://acme.my.salesforce.internal',
        allowedObjects: ['Contact', 'Lead', 'ConsentPreference'],
        readOnly: true,
      }),
    },
  });

  const srcBilling = await prisma.dataSource.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Core Invoicing & Billing DB',
      sourceType: 'DATABASE',
      owner: 'fin-ops@acmecorp.in',
      status: 'ACTIVE',
      config: JSON.stringify({
        host: 'billing-db.corp.local',
        allowedTables: ['invoices', 'gstin_records', 'payment_logs'],
        readOnly: true,
      }),
    },
  });

  // 4. Processing Purposes
  const purposePayroll = await prisma.processingPurpose.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Employee Payroll & Statutory Deductions',
      description: 'Disbursement of monthly compensation, provident fund, and income tax deductions per IT Act 1961.',
      lawfulBasis: 'EMPLOYMENT',
      owner: 'Payroll Lead',
      status: 'ACTIVE',
    },
  });

  const purposeKyc = await prisma.processingPurpose.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Customer Onboarding & Verification',
      description: 'Verification of identity and business details prior to software subscription issuance.',
      lawfulBasis: 'STATUTORY_DUTY',
      owner: 'Compliance Lead',
      status: 'ACTIVE',
    },
  });

  const purposeMarketing = await prisma.processingPurpose.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Product Updates & Direct Marketing',
      description: 'Sending feature updates, webinars, and promotional newsletters via email.',
      lawfulBasis: 'CONSENT',
      owner: 'Growth Marketing Lead',
      status: 'ACTIVE',
    },
  });

  // 5. Data Inventory Items
  await prisma.dataInventoryItem.create({
    data: {
      organizationId: orgAcme.id,
      dataSourceId: srcHrms.id,
      purposeId: purposePayroll.id,
      name: 'Employee Aadhaar & PAN Card Numbers',
      dataCategory: 'IDENTIFIERS',
      storageLocation: 'hrms_prod.employees.tax_identifiers',
      retentionPeriod: '7 years after separation',
      status: 'ACTIVE',
      reviewDate: new Date('2026-12-31'),
    },
  });

  await prisma.dataInventoryItem.create({
    data: {
      organizationId: orgAcme.id,
      dataSourceId: srcHrms.id,
      purposeId: purposePayroll.id,
      name: 'Employee Salary & Bank Account Details',
      dataCategory: 'FINANCIAL',
      storageLocation: 'hrms_prod.bank_accounts',
      retentionPeriod: '7 years after separation',
      status: 'ACTIVE',
      reviewDate: new Date('2026-12-31'),
    },
  });

  await prisma.dataInventoryItem.create({
    data: {
      organizationId: orgAcme.id,
      dataSourceId: srcCrm.id,
      purposeId: purposeKyc.id,
      name: 'Customer Representative Contact & ID Details',
      dataCategory: 'IDENTIFIERS',
      storageLocation: 'Salesforce.Contact',
      retentionPeriod: '5 years after contract termination',
      status: 'ACTIVE',
      reviewDate: new Date('2027-03-31'),
    },
  });

  await prisma.dataInventoryItem.create({
    data: {
      organizationId: orgAcme.id,
      dataSourceId: srcCrm.id,
      purposeId: purposeMarketing.id,
      name: 'Newsletter Email Subscriptions & Consent Logs',
      dataCategory: 'CONTACT',
      storageLocation: 'Salesforce.ConsentPreference',
      retentionPeriod: 'Until consent withdrawn or 2 years inactivity',
      status: 'ACTIVE',
      reviewDate: new Date('2026-09-30'),
    },
  });

  // 6. DPDP Data Connector Instance
  // Known machine token for testing: "dpdp-connector-token-demo-mumbai-01"
  const machineTokenRaw = 'dpdp-connector-token-demo-mumbai-01';
  const machineTokenHash = await bcrypt.hash(machineTokenRaw, 10);

  const connectorInstance = await prisma.connectorInstance.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Acme Mumbai On-Premise Connector Node-01',
      machineTokenHash: machineTokenHash,
      version: '1.2.0',
      status: 'ACTIVE',
      capabilities: JSON.stringify([
        'DISCOVERY',
        'READ_ONLY_SEARCH',
        'APPROVAL_GATED_ERASURE',
        'DRY_RUN',
      ]),
      lastSeenAt: new Date(),
    },
  });

  // Pre-seed a completed Discovery Job
  const initialJob = await prisma.connectorJob.create({
    data: {
      organizationId: orgAcme.id,
      connectorInstanceId: connectorInstance.id,
      dataSourceId: srcHrms.id,
      jobType: 'DISCOVERY',
      status: 'COMPLETED',
      scopeDescriptor: JSON.stringify({
        schema: 'hrms_prod',
        inspectTables: ['employees', 'bank_accounts'],
      }),
      requestedBy: 'orgadmin@acmecorp.in',
      idempotencyKey: 'idemp-init-discovery-001',
      resultMetadata: JSON.stringify({
        tablesFound: 3,
        columnsAudited: 42,
        personalDataFieldsIdentified: ['aadhaar_no', 'pan_no', 'bank_account_no', 'personal_email'],
        verificationStatus: 'SUCCESS',
      }),
      startedAt: new Date(Date.now() - 3600000),
      completedAt: new Date(),
    },
  });

  await prisma.connectorJobEvent.create({
    data: {
      jobId: initialJob.id,
      eventType: 'RESULT_SUBMITTED',
      details: 'Schema discovery completed safely across allowlisted tables.',
      occurredAt: new Date(),
    },
  });

  // 7. Data Principal Requests
  const req1 = await prisma.dataPrincipalRequest.create({
    data: {
      organizationId: orgAcme.id,
      referenceNumber: 'DPR-2026-0001',
      requesterName: 'Priya Sharma',
      requesterEmail: 'priya.sharma@example.com',
      requesterPhone: '+91 98765 43210',
      identityVerificationStatus: 'VERIFIED',
      requestType: 'ACCESS',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      assignedTo: 'handler@acmecorp.in',
      dueAt: new Date(Date.now() + 15 * 86400000),
      resolutionNotes: 'Identity confirmed via verified OTP and official email lookup.',
    },
  });

  await prisma.requestTask.create({
    data: {
      requestId: req1.id,
      title: 'Query customer records in Salesforce CRM',
      description: 'Retrieve registered profile metadata for Priya Sharma without downloading confidential credentials.',
      assignedTo: 'handler@acmecorp.in',
      status: 'COMPLETED',
      completedAt: new Date(),
    },
  });

  await prisma.requestCommunication.create({
    data: {
      requestId: req1.id,
      channel: 'PORTAL',
      direction: 'OUTBOUND',
      sender: 'handler@acmecorp.in',
      subject: 'Request DPR-2026-0001 is being processed',
      message: 'Dear Priya Sharma, your identity has been verified. We are assembling your personal data summary.',
    },
  });

  const req2 = await prisma.dataPrincipalRequest.create({
    data: {
      organizationId: orgAcme.id,
      referenceNumber: 'DPR-2026-0002',
      requesterName: 'Rahul Verma',
      requesterEmail: 'rahul.verma@example.com',
      requesterPhone: '+91 91234 56789',
      identityVerificationStatus: 'VERIFIED',
      requestType: 'ERASURE',
      status: 'PENDING_APPROVAL',
      priority: 'HIGH',
      assignedTo: 'privacy@acmecorp.in',
      dueAt: new Date(Date.now() + 10 * 86400000),
      resolutionNotes: 'Requester unsubscribed from all services; checking statutory retention overlaps before erasure approval.',
    },
  });

  await prisma.requestApproval.create({
    data: {
      organizationId: orgAcme.id,
      requestId: req2.id,
      targetType: 'DATA_PRINCIPAL_REQUEST',
      targetId: req2.id,
      requestedBy: 'privacy@acmecorp.in',
      decision: 'PENDING',
      reason: 'Dual approval required by DPO before triggering connector deletion on marketing datastore.',
    },
  });

  const req3 = await prisma.dataPrincipalRequest.create({
    data: {
      organizationId: orgAcme.id,
      referenceNumber: 'DPR-2026-0003',
      requesterName: 'Amit Patel',
      requesterEmail: 'amit.patel@sample.com',
      identityVerificationStatus: 'PENDING_REVIEW',
      requestType: 'CORRECTION',
      status: 'INTAKE',
      priority: 'MEDIUM',
      dueAt: new Date(Date.now() + 20 * 86400000),
    },
  });

  // 8. Retention Policies
  const retPolicy1 = await prisma.retentionPolicy.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Statutory Payroll & Separation Retention Policy',
      scope: 'hrms_prod.employees',
      retentionDays: 2555, // 7 years
      reviewInterval: 'ANNUAL',
      owner: 'dpo@acmecorp.in',
      status: 'ACTIVE',
    },
  });

  const retPolicy2 = await prisma.retentionPolicy.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Unconverted Marketing Inquiries Policy',
      scope: 'Salesforce.Lead',
      retentionDays: 365, // 1 year
      reviewInterval: 'QUARTERLY',
      owner: 'privacy@acmecorp.in',
      status: 'ACTIVE',
    },
  });

  // Pre-seed a Dry-Run Review
  await prisma.retentionReview.create({
    data: {
      policyId: retPolicy2.id,
      status: 'IN_DRY_RUN',
      candidateCount: 148,
      candidateDetails: JSON.stringify([
        { leadId: 'LD-9021', created: '2025-01-15', status: 'Inactive > 365 days', lawfulHold: false },
        { leadId: 'LD-9022', created: '2025-02-01', status: 'Inactive > 365 days', lawfulHold: false },
        { leadId: 'LD-9045', created: '2024-11-20', status: 'Inactive > 365 days', lawfulHold: true, holdReason: 'Court inquiry notice' },
      ]),
      reviewedBy: 'privacy@acmecorp.in',
    },
  });

  // Retention Exception (Legal Hold)
  await prisma.retentionException.create({
    data: {
      organizationId: orgAcme.id,
      policyId: retPolicy1.id,
      reason: 'Legal Hold: Ongoing Labour Court Matter Case No. LC-2025-881',
      status: 'ACTIVE',
      legalHoldReason: 'Records of separated batch 2024 preserved until judicial disposal.',
      approvedBy: 'dpo@acmecorp.in',
      expiresAt: new Date('2027-12-31'),
    },
  });

  // 9. Privacy Notices
  const noticeEn = await prisma.privacyNotice.create({
    data: {
      organizationId: orgAcme.id,
      name: 'Acme General Privacy Notice (English)',
      language: 'en',
      status: 'PUBLISHED',
    },
  });

  const pub1 = await prisma.noticePublication.create({
    data: {
      noticeId: noticeEn.id,
      version: '1.0',
      title: 'Digital Personal Data Privacy Notice - Acme Technologies',
      content: 'Under the Digital Personal Data Protection Act, 2023 (DPDP), this notice outlines how Acme collects, uses, protects, and disposes of personal data for specified lawful purposes...',
      contentHash: 'sha256-4b8a9cf29e0186...',
      publishedAt: new Date('2026-01-01'),
    },
  });

  // 10. Consent Events
  await prisma.consentEvent.create({
    data: {
      organizationId: orgAcme.id,
      subjectReference: 'SUBJ-9042-PRIYA-S',
      purposeId: purposeMarketing.id,
      noticePublicationId: pub1.id,
      eventType: 'GRANTED',
      channel: 'WEB_PORTAL',
      occurredAt: new Date('2026-02-15'),
    },
  });

  await prisma.consentEvent.create({
    data: {
      organizationId: orgAcme.id,
      subjectReference: 'SUBJ-8812-RAHUL-V',
      purposeId: purposeMarketing.id,
      noticePublicationId: pub1.id,
      eventType: 'WITHDRAWN',
      channel: 'WEB_PORTAL',
      occurredAt: new Date('2026-03-01'),
    },
  });

  // 11. Security Incident
  const inc1 = await prisma.incident.create({
    data: {
      organizationId: orgAcme.id,
      referenceNumber: 'INC-2026-0001',
      title: 'Anomalous Export Volume Flagged on CRM Data Connector',
      description: 'Automated monitoring detected 5 repeated read-only search jobs within 2 minutes matching regex pattern against inactive contact tables.',
      severity: 'HIGH',
      status: 'TRIAGING',
      discoveredAt: new Date(Date.now() - 7200000),
      ownerId: 'security@acmecorp.in',
    },
  });

  await prisma.incidentEvent.create({
    data: {
      incidentId: inc1.id,
      actorId: 'security@acmecorp.in',
      eventType: 'TRIAGE',
      description: 'Connector token temporarily rate-limited; IP logged from approved internal subnet 10.14.2.0/24.',
      occurredAt: new Date(),
    },
  });

  await prisma.incidentEvidence.create({
    data: {
      incidentId: inc1.id,
      storageReference: 's3://evidence-vault/acme/inc-2026-0001/audit_chunk_99.enc',
      contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      classification: 'CONFIDENTIAL',
    },
  });

  // 12. Audit Events
  await prisma.auditEvent.create({
    data: {
      organizationId: orgAcme.id,
      actorType: 'USER',
      actorId: 'orgadmin@acmecorp.in',
      actorEmail: 'orgadmin@acmecorp.in',
      action: 'CONNECTOR.ENROLL',
      targetType: 'CONNECTOR_INSTANCE',
      targetId: connectorInstance.id,
      outcome: 'SUCCESS',
      correlationId: 'corr-seed-001',
      metadata: JSON.stringify({ connectorName: connectorInstance.name, version: '1.2.0' }),
    },
  });

  await prisma.auditEvent.create({
    data: {
      organizationId: orgAcme.id,
      actorType: 'USER',
      actorId: 'priya.sharma@example.com',
      actorEmail: 'priya.sharma@example.com',
      action: 'DATA_PRINCIPAL_REQUEST.SUBMIT',
      targetType: 'DATA_PRINCIPAL_REQUEST',
      targetId: req1.id,
      outcome: 'SUCCESS',
      correlationId: 'corr-seed-002',
      metadata: JSON.stringify({ referenceNumber: 'DPR-2026-0001', requestType: 'ACCESS' }),
    },
  });

  console.log('--- Seed Completed Successfully! ---');
  console.log('Credentials: any user password is "Password@12345"');
  console.log('Connector machine token: "dpdp-connector-token-demo-mumbai-01"');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

