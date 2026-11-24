import test from 'node:test';
import assert from 'node:assert';
import { HrmsAdapter } from '../src/adapters/hrms-adapter';
import { CrmAdapter } from '../src/adapters/crm-adapter';
import { config } from '../src/config';

test('HRMS Adapter schema discovery returns allowlisted tables', async () => {
  const schema = await HrmsAdapter.discoverSchema();
  assert.strictEqual(schema.sourceType, 'HR_SYSTEM');
  assert.strictEqual(schema.complianceStatus, 'ALLOWLISTED_SECURE');
  assert.ok(schema.tables.length > 0);
  assert.ok(schema.tables[0].personalDataColumns.includes('panMasked'));
});

test('HRMS Adapter search returns masked attributes for Data Principal', async () => {
  const result = await HrmsAdapter.searchRecords('priya.sharma@example.com');
  assert.ok(result.matchCount >= 1);
  assert.strictEqual(result.records[0].dataCategory, 'EMPLOYMENT_AND_TAX');
  assert.ok(result.note.includes('Sensitive identity attributes masked'));
});

test('CRM Adapter discovers allowed tables and searches customer contact', async () => {
  const schema = await CrmAdapter.discoverSchema();
  assert.strictEqual(schema.sourceType, 'CRM');
  assert.ok(schema.tables.some((t) => t.name === 'Contact'));

  const search = await CrmAdapter.searchRecords('rahul.verma@example.com');
  assert.ok(search.matchCount >= 1);
});

test('Connector configuration enforces allowlist boundaries', () => {
  assert.ok(config.allowlist.operations.includes('READ_ONLY_SEARCH'));
  assert.ok(config.allowlist.operations.includes('DISCOVERY'));
  assert.ok(!config.allowlist.operations.includes('ARBITRARY_SQL'));
  assert.ok(!config.allowlist.operations.includes('SHELL_EXEC'));
});

