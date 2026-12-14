const { PrismaClient } = require('../web/node_modules/@prisma/client');
const bcrypt = require('../web/node_modules/bcryptjs');
const prisma = new PrismaClient();

async function main() {
  const token = 'dpdp-connector-token-demo-mumbai-01';
  const tokenHash = await bcrypt.hash(token, 10);

  // 1. Tata Health Services
  const tata = await prisma.organization.findUnique({ where: { slug: 'tata-health' } });
  if (tata) {
    // Upsert Data Sources
    let ds1 = await prisma.dataSource.findFirst({ where: { organizationId: tata.id, name: 'Tata 1mg Diagnostics & Lab Results DB' } });
    if (!ds1) {
      ds1 = await prisma.dataSource.create({
        data: {
          organizationId: tata.id,
          name: 'Tata 1mg Diagnostics & Lab Results DB',
          sourceType: 'DATABASE',
          owner: 'Dr. Farokh Udwadia (DPO)',
          status: 'ACTIVE',
          config: JSON.stringify({ host: '10.0.1.20', port: 5432, database: 'tata_diagnostics', tables: ['patient_lab_tests', 'blood_work_records'] }),
        }
      });
    }

    let ds2 = await prisma.dataSource.findFirst({ where: { organizationId: tata.id, name: 'Tata Health Tele-Consultation EHR' } });
    if (!ds2) {
      ds2 = await prisma.dataSource.create({
        data: {
          organizationId: tata.id,
          name: 'Tata Health Tele-Consultation EHR',
          sourceType: 'DATABASE',
          owner: 'Ananya Sen (Privacy Officer)',
          status: 'ACTIVE',
          config: JSON.stringify({ host: '10.0.1.21', port: 5432, database: 'telemed_ehr', tables: ['consultation_logs', 'prescriptions'] }),
        }
      });
    }

    // Update Connector to ACTIVE with lastSeenAt = now
    await prisma.connectorInstance.updateMany({
      where: { organizationId: tata.id },
      data: {
        status: 'ACTIVE',
        lastSeenAt: new Date(),
        version: '1.3.0',
        capabilities: JSON.stringify(['DISCOVERY', 'READ_ONLY_SEARCH', 'APPROVAL_GATED_ERASURE', 'DRY_RUN']),
        machineTokenHash: await bcrypt.hash(`token-tata-${Date.now()}`, 10),
      }
    });

    console.log(`[+] Seeded Tata Health Services data sources & active connector.`);
  }

  // 2. Ashok Healthcare
  const ashok = await prisma.organization.findUnique({ where: { slug: 'ashok' } });
  if (ashok) {
    let ds1 = await prisma.dataSource.findFirst({ where: { organizationId: ashok.id, name: 'Ashok Hospital Inpatient Management System' } });
    if (!ds1) {
      ds1 = await prisma.dataSource.create({
        data: {
          organizationId: ashok.id,
          name: 'Ashok Hospital Inpatient Management System',
          sourceType: 'DATABASE',
          owner: 'S. Krishnamurthy (DPO)',
          status: 'ACTIVE',
          config: JSON.stringify({ host: '10.0.2.15', port: 5432, database: 'ashok_hospital_db', tables: ['patients', 'admissions', 'billing'] }),
        }
      });
    }

    // Update Connector to ACTIVE
    await prisma.connectorInstance.updateMany({
      where: { organizationId: ashok.id },
      data: {
        status: 'ACTIVE',
        lastSeenAt: new Date(),
        version: '1.3.0',
        capabilities: JSON.stringify(['DISCOVERY', 'READ_ONLY_SEARCH', 'APPROVAL_GATED_ERASURE', 'DRY_RUN']),
        machineTokenHash: await bcrypt.hash(`token-ashok-${Date.now()}`, 10),
      }
    });

    console.log(`[+] Seeded Ashok Healthcare data sources & active connector.`);
  }

  // 3. Apex Financial Services
  const apex = await prisma.organization.findUnique({ where: { slug: 'apex-finance' } });
  if (apex) {
    let ds1 = await prisma.dataSource.findFirst({ where: { organizationId: apex.id, name: 'Core Banking Customer Accounts Ledger' } });
    if (!ds1) {
      ds1 = await prisma.dataSource.create({
        data: {
          organizationId: apex.id,
          name: 'Core Banking Customer Accounts Ledger',
          sourceType: 'DATABASE',
          owner: 'Priya Swaminathan (DPO)',
          status: 'ACTIVE',
          config: JSON.stringify({ host: '10.0.3.10', port: 5432, database: 'apex_core_banking', tables: ['customer_accounts', 'kyc_pan_records', 'savings_ledger'] }),
        }
      });
    }

    // Check connector
    let apexConn = await prisma.connectorInstance.findFirst({ where: { organizationId: apex.id } });
    if (!apexConn) {
      apexConn = await prisma.connectorInstance.create({
        data: {
          organizationId: apex.id,
          name: 'Apex Financial Services In-VPC Connector Node-01',
          version: '1.3.0',
          status: 'ACTIVE',
          lastSeenAt: new Date(),
          capabilities: JSON.stringify(['DISCOVERY', 'READ_ONLY_SEARCH', 'APPROVAL_GATED_ERASURE', 'DRY_RUN']),
          machineTokenHash: await bcrypt.hash(`token-apex-${Date.now()}`, 10),
        }
      });
    } else {
      await prisma.connectorInstance.update({
        where: { id: apexConn.id },
        data: { status: 'ACTIVE', lastSeenAt: new Date() }
      });
    }

    console.log(`[+] Seeded Apex Financial Services data sources & active connector.`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
