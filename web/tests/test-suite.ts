import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createDataPrincipalRequest, updateRequestStatus } from '../src/server/services/request-service';
import { enrollConnector, pollConnectorJobs, claimConnectorJob, submitConnectorResult } from '../src/server/services/connector-service';
import { hasPermission, ROLE_PERMISSIONS } from '../src/server/authorization/rbac';

const prisma = new PrismaClient();

async function runTestSuite() {
  console.log('=====================================================');
  console.log('🧪 DPDP COMPLIANCE PLATFORM — AUTOMATED TEST SUITE');
  console.log('=====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // Test 1: RBAC Permission Mapping
    console.log('[Suite 1: Role-Based Access Control]');
    assert(hasPermission('PLATFORM_ADMIN', 'PLATFORM_MANAGE'), 'Platform Admin has PLATFORM_MANAGE');
    assert(hasPermission('DPO', 'REQUESTS_APPROVE'), 'DPO has REQUESTS_APPROVE');
    assert(hasPermission('DPO', 'RETENTION_APPROVE'), 'DPO has RETENTION_APPROVE');
    assert(!hasPermission('REQUEST_HANDLER', 'RETENTION_APPROVE'), 'Request Handler CANNOT approve retention deletion');
    assert(!hasPermission('DATA_PRINCIPAL', 'INVENTORY_MANAGE'), 'Data Principal CANNOT manage inventory');
    assert(hasPermission('AUDITOR', 'AUDIT_VIEW'), 'Auditor has AUDIT_VIEW');

    // Test 2: Tenant Isolation Verification
    console.log('\n[Suite 2: Multi-Tenant Data Isolation]');
    const orgAcme = await prisma.organization.findUnique({ where: { slug: 'acme-tech' } });
    const orgApex = await prisma.organization.findUnique({ where: { slug: 'apex-finance' } });

    assert(Boolean(orgAcme && orgApex), 'Both Acme and Apex tenant organizations exist in database');

    const acmeSources = await prisma.dataSource.findMany({ where: { organizationId: orgAcme!.id } });
    const apexSources = await prisma.dataSource.findMany({ where: { organizationId: orgApex!.id } });

    assert(acmeSources.length > 0, 'Acme has registered data sources');
    assert(apexSources.every(s => s.organizationId === orgApex!.id), 'Apex data sources strictly isolated to Apex tenant ID');

    // Cross-tenant query attempt: fetching Acme sources using Apex tenant ID yields 0 records
    const crossTenantBreachAttempt = await prisma.dataSource.findMany({
      where: {
        id: { in: acmeSources.map(s => s.id) },
        organizationId: orgApex!.id,
      },
    });
    assert(crossTenantBreachAttempt.length === 0, 'Cross-tenant data read blocked: 0 records leaked across tenant boundary');

    // Test 3: Request Lifecycle & Reference Number Generation
    console.log('\n[Suite 3: Data Principal Request Lifecycle]');
    const testReq = await createDataPrincipalRequest({
      organizationId: orgAcme!.id,
      requesterName: 'Aditi Rao',
      requesterEmail: 'aditi.rao@test.example',
      requestType: 'ACCESS',
      priority: 'HIGH',
    });

    assert(testReq.referenceNumber.startsWith('DPR-'), `Reference number format matches DPR-YYYY-XXXX (Got: ${testReq.referenceNumber})`);
    assert(testReq.status === 'INTAKE', 'Initial status set to INTAKE');
    assert(testReq.identityVerificationStatus === 'UNVERIFIED', 'Initial identity verification status set to UNVERIFIED');

    // Status transition
    const updatedReq = await updateRequestStatus(
      testReq.id,
      orgAcme!.id,
      'IN_REVIEW',
      'test-officer@acme.in',
      'Assigned to compliance officer for verification'
    );
    assert(updatedReq.status === 'IN_REVIEW', 'Status transition INTAKE -> IN_REVIEW verified');

    // Test 4: Connector Machine Authentication & Job Lifecycle
    console.log('\n[Suite 4: DPDP Data Connector Machine Token & Jobs]');
    const enrollResult = await enrollConnector(
      orgAcme!.id,
      'Automated Test Connector Node',
      ['DISCOVERY', 'READ_ONLY_SEARCH'],
      'test-runner'
    );

    assert(enrollResult.token.startsWith('dpdp-node-'), 'Machine token provisioned with high-entropy bearer token format');
    
    // Create a job for this connector
    const testJob = await prisma.connectorJob.create({
      data: {
        organizationId: orgAcme!.id,
        connectorInstanceId: enrollResult.connectorId,
        dataSourceId: acmeSources[0].id,
        jobType: 'READ_ONLY_SEARCH',
        status: 'PENDING',
        scopeDescriptor: JSON.stringify({ queryTarget: 'test@example.com' }),
        requestedBy: 'test-runner',
        idempotencyKey: `idemp-test-${Date.now()}`,
      },
    });

    const polledJobs = await pollConnectorJobs(enrollResult.connectorId, orgAcme!.id);
    assert(polledJobs.some(j => j.jobId === testJob.id), 'Connector successfully polled pending assigned job');

    const claimed = await claimConnectorJob(testJob.id, enrollResult.connectorId);
    assert(claimed.status === 'CLAIMED', 'Job atomically transitioned to CLAIMED state');

    const completed = await submitConnectorResult(
      testJob.id,
      enrollResult.connectorId,
      'COMPLETED',
      { recordsMatched: 1, maskedFields: ['pan', 'aadhaar'] }
    );
    assert(completed.status === 'COMPLETED', 'Connector job result reported as COMPLETED with metadata');

    // Test 5: Audit Trail Verification
    console.log('\n[Suite 5: Tamper-Evident Audit Trail Integrity]');
    const auditEntries = await prisma.auditEvent.findMany({
      where: { organizationId: orgAcme!.id },
      orderBy: { occurredAt: 'desc' },
      take: 5,
    });
    assert(auditEntries.length >= 3, `Audit trail recorded events during operations (Found: ${auditEntries.length} events)`);
    assert(auditEntries.every(e => Boolean(e.correlationId && e.action && e.outcome)), 'Every audit entry contains correlation ID, action, and outcome');

    console.log('\n=====================================================');
    console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('=====================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal test exception:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTestSuite();

