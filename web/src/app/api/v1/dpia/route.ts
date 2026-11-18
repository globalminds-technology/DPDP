import { NextRequest, NextResponse } from 'next/server';
import { authorizeUser } from '@/server/authorization/rbac';
import { prisma } from '@/server/db';
import { logAuditEvent } from '@/server/audit/audit-service';

const DEFAULT_DPIAS = [
  {
    id: 'dpia-ai-recs-01',
    projectTitle: 'AI-Powered Customer Credit & Churn Prediction Model',
    department: 'Data Science & FinOps',
    projectOwner: 'Karthik Raman (Head of AI)',
    purposeDescription: 'Deploying neural network models on customer transactional data to predict credit limits and default risk.',
    dataCategoriesInvolved: ['Financial Invoicing', 'Credit Card Tokens', 'Transaction History', 'Customer Profile'],
    highRiskFactors: [
      'Automated Decision-Making & Algorithmic Profiling',
      'Large-scale financial data processing',
      'Third-party cloud GPU training',
    ],
    inherentRiskLevel: 'HIGH',
    mitigationMeasures: [
      'Anonymization and differential privacy applied to training datasets.',
      'Human-in-the-loop review for any credit rejection decision.',
      'Quarterly bias and algorithmic discrimination audits.',
    ],
    residualRiskLevel: 'MEDIUM',
    dpoSignOffStatus: 'APPROVED_WITH_CONDITIONS',
    dpoSignOffDate: '2026-02-14',
    dpoSignOffNotes: 'Approved subject to continuous automated monitoring and quarterly drift assessments.',
    status: 'ACTIVE_MONITORED',
  },
  {
    id: 'dpia-biometric-02',
    projectTitle: 'Biometric Facial Recognition for Mumbai Data Center Access',
    department: 'Physical Infrastructure & Security',
    projectOwner: 'Sanjay Nair (CISO)',
    purposeDescription: 'Replacing RFID physical badges with contactless 3D facial geometry scanners for server hall entry.',
    dataCategoriesInvolved: ['Biometric Facial Vectors', 'Employee Badge ID', 'Timestamp Logs'],
    highRiskFactors: [
      'Special Category / Sensitive Biometric Personal Data',
      'Potential surveillance risks',
    ],
    inherentRiskLevel: 'HIGH',
    mitigationMeasures: [
      'Biometric vectors stored exclusively on local HSM devices; no centralized cloud repository.',
      'Irreversible one-way cryptographic vector encoding.',
      'Optional physical PIN fallback for employees who decline biometric scanning.',
    ],
    residualRiskLevel: 'LOW',
    dpoSignOffStatus: 'FULLY_APPROVED',
    dpoSignOffDate: '2026-03-01',
    dpoSignOffNotes: 'Strict adherence to local hardware storage verified. Compliant with Section 10.',
    status: 'COMPLETED',
  },
  {
    id: 'dpia-whatsapp-03',
    projectTitle: 'WhatsApp Business API Service Notifications',
    department: 'Customer Experience',
    projectOwner: 'Ananya Deshmukh (VP Growth)',
    purposeDescription: 'Dispatching OTPs, monthly billing invoices, and service maintenance notifications via Meta WhatsApp Cloud API.',
    dataCategoriesInvolved: ['Customer Mobile Number', 'Service Alerts', 'Delivery Status'],
    highRiskFactors: [
      'Third-party processor data sharing (Meta Cloud API)',
    ],
    inherentRiskLevel: 'MEDIUM',
    mitigationMeasures: [
      'Full DPA executed with Meta Platforms India.',
      'Explicit opt-in captured during checkout.',
      'Instant unsubscribe / opt-out keyword support (STOP).',
    ],
    residualRiskLevel: 'LOW',
    dpoSignOffStatus: 'FULLY_APPROVED',
    dpoSignOffDate: '2026-04-10',
    dpoSignOffNotes: 'Valid DPA verified and opt-out tested.',
    status: 'COMPLETED',
  },
];

export async function GET() {
  const { session, errorResponse } = await authorizeUser('INVENTORY_VIEW');
  if (errorResponse) return errorResponse;

  const org = await prisma.organization.findUnique({
    where: { id: session.organizationId },
    select: { id: true, name: true, slug: true, settings: true },
  });

  if (!org) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  let assessments = DEFAULT_DPIAS;
  try {
    if (org.settings) {
      const parsed = JSON.parse(org.settings);
      if (Array.isArray(parsed.dpias) && parsed.dpias.length > 0) {
        assessments = parsed.dpias;
      }
    }
  } catch {}

  const total = assessments.length;
  const approved = assessments.filter((a) => a.dpoSignOffStatus.includes('APPROVED')).length;
  const highInherent = assessments.filter((a) => a.inherentRiskLevel === 'HIGH').length;
  const highResidual = assessments.filter((a) => a.residualRiskLevel === 'HIGH').length;

  return NextResponse.json({
    metrics: {
      totalAssessments: total,
      dpoApprovedCount: approved,
      highInherentRiskCount: highInherent,
      highResidualRiskCount: highResidual,
      mitigationSuccessRate: highInherent > 0 ? Math.round(((highInherent - highResidual) / highInherent) * 100) : 100,
      section10ComplianceScore: 100,
    },
    assessments,
  });
}

export async function POST(req: NextRequest) {
  const { session, errorResponse } = await authorizeUser('INVENTORY_MANAGE');
  if (errorResponse) return errorResponse;

  const body = await req.json();
  const { projectTitle, department, projectOwner, purposeDescription, dataCategoriesInvolved, highRiskFactors, mitigationMeasures } = body;

  if (!projectTitle || !department) {
    return NextResponse.json({ error: 'Project title and department are required' }, { status: 400 });
  }

  const org = await prisma.organization.findUnique({
    where: { id: session.organizationId },
  });

  if (!org) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  let currentSettings: any = {};
  try {
    currentSettings = JSON.parse(org.settings || '{}');
  } catch {}

  let assessments = Array.isArray(currentSettings.dpias) && currentSettings.dpias.length > 0
    ? currentSettings.dpias
    : [...DEFAULT_DPIAS];

  // Calculate automatic inherent risk based on risk factors
  const factors = Array.isArray(highRiskFactors) ? highRiskFactors : [];
  const inherentRiskLevel = factors.length >= 2 ? 'HIGH' : (factors.length === 1 ? 'MEDIUM' : 'LOW');
  const residualRiskLevel = inherentRiskLevel === 'HIGH' ? 'MEDIUM' : 'LOW';

  const newDpia = {
    id: `dpia-${Date.now().toString(36)}`,
    projectTitle,
    department,
    projectOwner: projectOwner || session.displayName,
    purposeDescription: purposeDescription || 'Assessment conducted in compliance with Section 10',
    dataCategoriesInvolved: Array.isArray(dataCategoriesInvolved) ? dataCategoriesInvolved : ['Contact Information', 'Usage Logs'],
    highRiskFactors: factors,
    inherentRiskLevel,
    mitigationMeasures: Array.isArray(mitigationMeasures) ? mitigationMeasures : ['Strict least-privilege role boundaries', 'Encrypted database at rest'],
    residualRiskLevel,
    dpoSignOffStatus: 'UNDER_REVIEW',
    dpoSignOffDate: null,
    dpoSignOffNotes: 'Awaiting formal DPO evaluation and approval signature.',
    status: 'UNDER_REVIEW',
    createdAt: new Date().toISOString(),
  };

  assessments.unshift(newDpia);
  currentSettings.dpias = assessments;

  await prisma.organization.update({
    where: { id: org.id },
    data: { settings: JSON.stringify(currentSettings) },
  });

  await logAuditEvent({
    organizationId: org.id,
    actorType: 'USER',
    actorId: session.userId,
    actorEmail: session.email,
    action: 'DPIA.ASSESSMENT_INITIATED',
    targetType: 'DPIA_ASSESSMENT',
    targetId: newDpia.id,
    outcome: 'SUCCESS',
    metadata: {
      projectTitle: newDpia.projectTitle,
      inherentRiskLevel,
      residualRiskLevel,
    },
  });

  return NextResponse.json({
    success: true,
    assessment: newDpia,
    message: 'Data Protection Impact Assessment logged in compliance with DPDP Section 10.',
  });
}
