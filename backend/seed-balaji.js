require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function run() {
  const org = await prisma.organization.findFirst({
    where: { slug: 'balaji-care' }
  });
  if (!org) {
    console.error('Balaji care org not found!');
    process.exit(1);
  }
  console.log('Found org:', org.id, org.name);

  const passwordHash = await bcrypt.hash('Password@12345', 10);

  const usersToCreate = [
    { email: 'admin@balajicare.in', name: 'Balaji (Admin)', role: 'ORG_ADMIN' },
    { email: 'dpo@balajicare.in', name: 'Balaji Healthcare DPO', role: 'DPO' },
    { email: 'balajiesakkiappan2003@gmail.com', name: 'Balaji Esakkiappan', role: 'ORG_ADMIN' }
  ];

  for (const u of usersToCreate) {
    let existing = await prisma.userIdentity.findUnique({ where: { email: u.email } });
    let userId;
    if (!existing) {
      const created = await prisma.userIdentity.create({
        data: {
          email: u.email,
          displayName: u.name,
          passwordHash,
          status: 'ACTIVE'
        }
      });
      userId = created.id;
      console.log('Created user:', u.email);
    } else {
      userId = existing.id;
      console.log('User exists:', u.email);
    }

    // Upsert membership
    await prisma.organizationMembership.upsert({
      where: {
        organizationId_userIdentityId: {
          organizationId: org.id,
          userIdentityId: userId
        }
      },
      create: {
        organizationId: org.id,
        userIdentityId: userId,
        role: u.role,
        status: 'ACTIVE'
      },
      update: {
        role: u.role,
        status: 'ACTIVE'
      }
    });
    console.log('Linked membership for:', u.email);
  }

  // Also link Super Admin to Balaji Healthcare
  const superAdmin = await prisma.userIdentity.findUnique({ where: { email: 'admin@dpdp-platform.gov' } });
  if (superAdmin) {
    await prisma.organizationMembership.upsert({
      where: {
        organizationId_userIdentityId: {
          organizationId: org.id,
          userIdentityId: superAdmin.id
        }
      },
      create: {
        organizationId: org.id,
        userIdentityId: superAdmin.id,
        role: 'PLATFORM_ADMIN',
        status: 'ACTIVE'
      },
      update: {
        role: 'PLATFORM_ADMIN'
      }
    });
    console.log('Linked Super Admin to Balaji Healthcare');
  }

  // Seed sample data sources if none exist
  const existingDs = await prisma.dataSource.findFirst({ where: { organizationId: org.id } });
  if (!existingDs) {
    await prisma.dataSource.createMany({
      data: [
        {
          organizationId: org.id,
          name: 'Hospital Management System (Patient EHR)',
          sourceType: 'DATABASE',
          owner: 'admin@balajicare.in',
          status: 'ACTIVE',
          config: JSON.stringify({ host: 'his-db.internal', database: 'patient_records' })
        },
        {
          organizationId: org.id,
          name: 'Pharmacy Billing & Claims DB',
          sourceType: 'DATABASE',
          owner: 'finance@balajicare.in',
          status: 'ACTIVE',
          config: JSON.stringify({ host: 'billing-db.internal', database: 'pharmacy_billing' })
        }
      ]
    });
    console.log('Seeded data sources for Balaji Healthcare');
  }

  // Seed sample processing purposes
  const existingPurposes = await prisma.processingPurpose.findFirst({ where: { organizationId: org.id } });
  if (!existingPurposes) {
    await prisma.processingPurpose.createMany({
      data: [
        {
          organizationId: org.id,
          name: 'Medical Treatment & Inpatient Care',
          description: 'Processing patient vitals, diagnosis, and prescription under Section 4 consent.',
          lawfulBasis: 'CONSENT',
          owner: 'admin@balajicare.in',
          status: 'ACTIVE'
        },
        {
          organizationId: org.id,
          name: 'Statutory Medical Invoicing & Insurance',
          description: 'Statutory compliance under Clinical Establishments Act and GST.',
          lawfulBasis: 'STATUTORY_DUTY',
          owner: 'finance@balajicare.in',
          status: 'ACTIVE'
        }
      ]
    });
    console.log('Seeded processing purposes for Balaji Healthcare');
  }

  // Seed connector instance
  const existingConn = await prisma.connectorInstance.findFirst({ where: { organizationId: org.id } });
  if (!existingConn) {
    await prisma.connectorInstance.create({
      data: {
        organizationId: org.id,
        name: 'Balaji Care On-Premise HIS Connector Node-01',
        version: '1.2.0',
        status: 'ACTIVE',
        lastSeenAt: new Date(),
        machineTokenHash: 'dpdp-connector-token-balaji-01',
        capabilities: JSON.stringify(['DISCOVERY', 'READ_ONLY_SEARCH', 'DRY_RUN', 'APPROVAL_GATED_ERASURE'])
      }
    });
    console.log('Seeded connector for Balaji Healthcare');
  }

  console.log('SUCCESS: Balaji Healthcare fully set up with users and memberships!');
}

run().catch(console.error).finally(() => prisma.$disconnect());
