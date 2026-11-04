import dotenv from 'dotenv';
dotenv.config();

export interface ConnectorConfig {
  saasBaseUrl: string;
  machineToken: string;
  connectorName: string;
  version: string;
  pollIntervalMs: number;
  heartbeatIntervalMs: number;
  allowlist: {
    sources: string[];
    operations: string[];
    maxQueryLimit: number;
  };
}

export const config: ConnectorConfig = {
  saasBaseUrl: process.env.SAAS_BASE_URL || 'http://localhost:3000',
  // Pre-configured with the seeded demo token
  machineToken: process.env.MACHINE_TOKEN || 'dpdp-connector-token-demo-mumbai-01',
  connectorName: process.env.CONNECTOR_NAME || 'Acme Mumbai On-Premise Connector Node-01',
  version: '1.2.0',
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS) || 5000,
  heartbeatIntervalMs: Number(process.env.HEARTBEAT_INTERVAL_MS) || 15000,
  allowlist: {
    sources: ['Workday HRMS Data Store', 'Salesforce Customer CRM', 'Core Invoicing & Billing DB'],
    operations: ['DISCOVERY', 'READ_ONLY_SEARCH', 'DRY_RUN', 'APPROVAL_GATED_ERASURE'],
    maxQueryLimit: 50,
  },
};

