const { PrismaClient } = require('../web/node_modules/@prisma/client');
const bcrypt = require('../web/node_modules/bcryptjs');
const prisma = new PrismaClient();

async function main() {
  const defaultPasswordHash = await bcrypt.hash('DemoPassword123!', 10);

  const rosters = [
    {
      slug: 'acme-tech',
      dpoName: 'Arjun Nambiar',
      dpoEmail: 'dpo@acmecorp.in',
      dpoPhone: '+91 (080) 4129-9000',
      dpoAddress: 'Level 4, Embassy Tech Village, Outer Ring Road, Bengaluru - 560103',
      members: [
        { name: 'Vikram Mehta', email: 'orgadmin@acmecorp.in', role: 'ORG_ADMIN' },
        { name: 'Arjun Nambiar', email: 'dpo@acmecorp.in', role: 'DPO' },
        { name: 'Neha Singhal', email: 'privacy@acmecorp.in', role: 'PRIVACY_OFFICER' },
        { name: 'Kavita Rao', email: 'handler@acmecorp.in', role: 'REQUEST_HANDLER' },
        { name: 'Rohan Deshmukh', email: 'security@acmecorp.in', role: 'INCIDENT_RESPONDER' },
        { name: 'Deepak Joshi', email: 'auditor@auditfirm.com', role: 'AUDITOR' },
      ],
    },
    {
      slug: 'apex-finance',
      dpoName: 'Priya Swaminathan',
      dpoEmail: 'dpo@apexfinance.in',
      dpoPhone: '+91 (022) 6789-4321',
      dpoAddress: 'Tower B, Bandra Kurla Complex (BKC), Mumbai, Maharashtra - 400051',
      members: [
        { name: 'Sunil Rao', email: 'admin@apexfinance.in', role: 'ORG_ADMIN' },
        { name: 'Priya Swaminathan', email: 'dpo@apexfinance.in', role: 'DPO' },
        { name: 'Rajesh Iyer', email: 'privacy@apexfinance.in', role: 'PRIVACY_OFFICER' },
        { name: 'Sneha Kulkarni', email: 'handler@apexfinance.in', role: 'REQUEST_HANDLER' },
        { name: 'Karthik Menon', email: 'security@apexfinance.in', role: 'INCIDENT_RESPONDER' },
        { name: 'Suresh Prabhu', email: 'auditor@kpmg-audit.in', role: 'AUDITOR' },
      ],
    },
    {
      slug: 'balaji-care',
      dpoName: 'Dr. K. Venkatraman',
      dpoEmail: 'dpo@balajicare.in',
      dpoPhone: '+91 (044) 2836-1200',
      dpoAddress: 'Balaji Healthcare Towers, Anna Salai, Chennai, Tamil Nadu - 600002',
      members: [
        { name: 'Balaji Esakkiappan', email: 'admin@balajicare.in', role: 'ORG_ADMIN' },
        { name: 'Dr. K. Venkatraman', email: 'dpo@balajicare.in', role: 'DPO' },
        { name: 'Meenakshi Sundaram', email: 'privacy@balajicare.in', role: 'PRIVACY_OFFICER' },
        { name: 'Dinesh Kumar', email: 'handler@balajicare.in', role: 'REQUEST_HANDLER' },
        { name: 'Vigneshwaran S', email: 'security@balajicare.in', role: 'INCIDENT_RESPONDER' },
        { name: 'Lakshmi Narayanan', email: 'auditor@deloitte.in', role: 'AUDITOR' },
      ],
    },
    {
      slug: 'tata-health',
      dpoName: 'Dr. Farokh Udwadia',
      dpoEmail: 'dpo@tatahealth.in',
      dpoPhone: '+91 (022) 6665-8282',
      dpoAddress: 'Bombay House, 24 Homi Mody Street, Fort, Mumbai, Maharashtra - 400001',
      members: [
        { name: 'Ratan Tata', email: 'admin@tatahealth.in', role: 'ORG_ADMIN' },
        { name: 'Dr. Farokh Udwadia', email: 'dpo@tatahealth.in', role: 'DPO' },
        { name: 'Ananya Sen', email: 'privacy@tatahealth.in', role: 'PRIVACY_OFFICER' },
        { name: 'Pooja Hegde', email: 'handler@tatahealth.in', role: 'REQUEST_HANDLER' },
        { name: 'Cyrus Bharucha', email: 'security@tatahealth.in', role: 'INCIDENT_RESPONDER' },
      ],
    },
    {
      slug: 'ashok',
      dpoName: 'S. Krishnamurthy',
      dpoEmail: 'dpo@ashokhealth.in',
      dpoPhone: '+91 (044) 4390-5000',
      dpoAddress: '12 Sardar Patel Road, Guindy, Chennai, Tamil Nadu - 600032',
      members: [
        { name: 'Ashok Ravishankar', email: 'admin@orgmail.com', role: 'ORG_ADMIN' },
        { name: 'S. Krishnamurthy', email: 'dpo@ashokhealth.in', role: 'DPO' },
        { name: 'Radhika Nair', email: 'privacy@ashokhealth.in', role: 'PRIVACY_OFFICER' },
        { name: 'Manoj Varma', email: 'handler@ashokhealth.in', role: 'REQUEST_HANDLER' },
      ],
    },
  ];

  for (const orgData of rosters) {
    const org = await prisma.organization.findUnique({
      where: { slug: orgData.slug },
    });
    if (!org) continue;

    // Update settings with specific DPO info
    let currentSettings = {};
    try {
      currentSettings = JSON.parse(org.settings || '{}');
    } catch {}

    const updatedSettings = {
      ...currentSettings,
      dpoName: orgData.dpoName,
      dpoEmail: orgData.dpoEmail,
      dpoContact: orgData.dpoEmail,
      dpoPhone: orgData.dpoPhone,
      dpoAddress: orgData.dpoAddress,
      timezone: 'Asia/Kolkata',
      retentionAlertDays: 30,
      enforceDualApprovalForDeletion: true,
    };

    await prisma.organization.update({
      where: { id: org.id },
      data: { settings: JSON.stringify(updatedSettings) },
    });

    // Create or update each team member
    for (const member of orgData.members) {
      let user = await prisma.userIdentity.findUnique({
        where: { email: member.email },
      });

      if (!user) {
        user = await prisma.userIdentity.create({
          data: {
            email: member.email,
            displayName: member.name,
            passwordHash: defaultPasswordHash,
            status: 'ACTIVE',
          },
        });
      } else if (user.displayName !== member.name) {
        await prisma.userIdentity.update({
          where: { id: user.id },
          data: { displayName: member.name },
        });
      }

      // Upsert membership
      const existingMembership = await prisma.organizationMembership.findFirst({
        where: {
          organizationId: org.id,
          userIdentityId: user.id,
        },
      });

      if (existingMembership) {
        await prisma.organizationMembership.update({
          where: { id: existingMembership.id },
          data: { role: member.role, status: 'ACTIVE' },
        });
      } else {
        await prisma.organizationMembership.create({
          data: {
            organizationId: org.id,
            userIdentityId: user.id,
            role: member.role,
            status: 'ACTIVE',
          },
        });
      }
    }

    console.log(`Updated organization roster for: ${org.name} (${org.slug}) -> DPO: ${orgData.dpoName}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
