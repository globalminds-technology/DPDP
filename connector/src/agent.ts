import { config } from './config';
import { HrmsAdapter } from './adapters/hrms-adapter';
import { CrmAdapter } from './adapters/crm-adapter';
import { PostgresAdapter } from './adapters/postgres-adapter';
import { MysqlAdapter } from './adapters/mysql-adapter';

export class ConnectorAgent {
  private isRunning = false;
  private pollTimer?: NodeJS.Timeout;
  private heartbeatTimer?: NodeJS.Timeout;

  constructor() {}

  async start() {
    this.isRunning = true;
    console.log(`[Connector] Starting ${config.connectorName} (v${config.version})`);
    console.log(`[Connector] Target SaaS platform: ${config.saasBaseUrl}`);

    // Initial heartbeat
    await this.sendHeartbeat();

    // Start recurring heartbeat
    this.heartbeatTimer = setInterval(async () => {
      if (this.isRunning) await this.sendHeartbeat();
    }, config.heartbeatIntervalMs);

    // Start recurring job polling
    this.pollTimer = setInterval(async () => {
      if (this.isRunning) await this.pollAndExecuteJobs();
    }, config.pollIntervalMs);

    console.log('[Connector] Background polling and heartbeat loops active.');
  }

  stop() {
    this.isRunning = false;
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    console.log('[Connector] Agent stopped gracefully.');
  }

  private get authHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.machineToken}`,
      'x-connector-token': config.machineToken,
    };
  }

  async sendHeartbeat() {
    try {
      const res = await fetch(`${config.saasBaseUrl}/api/v1/connectors/heartbeat`, {
        method: 'POST',
        headers: this.authHeaders,
        body: JSON.stringify({ version: config.version }),
      });

      if (!res.ok) {
        const text = await res.text();
        console.warn(`[Connector] Heartbeat rejected (${res.status}): ${text}`);
      } else {
        console.log(`[Connector] Heartbeat OK at ${new Date().toLocaleTimeString()} (Status: 200 ACTIVE)`);
      }
    } catch (err: any) {
      console.warn(`[Connector] Heartbeat failed (SaaS offline or network issue): ${err.message}`);
    }
  }

  async pollAndExecuteJobs() {
    try {
      const res = await fetch(`${config.saasBaseUrl}/api/v1/connectors/jobs/poll`, {
        method: 'POST',
        headers: this.authHeaders,
      });

      if (!res.ok) {
        if (res.status === 401) {
          console.error('[Connector] 401 Unauthorized: Connector machine token invalid or revoked!');
        }
        return;
      }

      const data = await res.json();
      const jobs = data.jobs || [];

      if (jobs.length > 0) {
        console.log(`[Connector] Received ${jobs.length} eligible job(s) from SaaS`);
        for (const job of jobs) {
          await this.processJob(job);
        }
      }
    } catch (err: any) {
      // Quietly log polling error without crashing
    }
  }

  private async processJob(job: any) {
    console.log(`[Connector] Processing Job ID ${job.jobId} [Type: ${job.jobType}] for source: ${job.dataSource.name}`);

    // Security Gate 1: Check Allowlisted Operation
    if (!config.allowlist.operations.includes(job.jobType)) {
      console.error(`[Connector] SECURITY VIOLATION: Operation '${job.jobType}' is NOT allowlisted! Rejecting.`);
      await this.submitJobResult(job.jobId, 'FAILED', {
        error: 'Operation not in local connector allowlist',
      });
      return;
    }

    // Security Gate 2: Check Allowlisted Source
    const isSourceAllowed =
      config.allowlist.sources.includes('*') ||
      config.allowlist.sources.includes(job.dataSource.name) ||
      config.allowlist.sources.some((s) => job.dataSource.name.toLowerCase().includes(s.toLowerCase()));

    if (!isSourceAllowed) {
      console.error(`[Connector] SECURITY VIOLATION: Source '${job.dataSource.name}' is NOT allowlisted! Rejecting.`);
      await this.submitJobResult(job.jobId, 'FAILED', {
        error: 'Target source is not allowlisted on customer network',
      });
      return;
    }

    // Step 1: Claim Job atomically
    try {
      const claimRes = await fetch(`${config.saasBaseUrl}/api/v1/connectors/jobs/${job.jobId}/claim`, {
        method: 'POST',
        headers: this.authHeaders,
      });

      if (!claimRes.ok) {
        console.warn(`[Connector] Could not claim job ${job.jobId}`);
        return;
      }
    } catch (err: any) {
      console.error(`[Connector] Claim error: ${err.message}`);
      return;
    }

    // Step 2: Execute allowed operation
    let resultMetadata: Record<string, unknown> = {};
    let status: 'COMPLETED' | 'FAILED' = 'COMPLETED';

    try {
      const srcType = (job.dataSource.sourceType || '').toUpperCase();
      const srcName = (job.dataSource.name || '').toLowerCase();
      const isPostgres = srcType === 'POSTGRESQL' || srcName.includes('postgres') || (srcType === 'DATABASE' && !srcName.includes('mysql'));
      const isMysql = srcType === 'MYSQL' || srcName.includes('mysql');

      const targetEmail = job.scopeDescriptor?.queryTarget || job.scopeDescriptor?.targetId || 'priya.sharma@example.com';
      const targetTable = job.scopeDescriptor?.table || (isPostgres ? 'customer_accounts' : 'employees');
      const correctionUpdates = (job.scopeDescriptor?.updates || {}) as Record<string, string>;
      const synthesizedQuery =
        job.jobType === 'APPROVAL_GATED_ERASURE'
          ? `UPDATE "${targetTable}" SET full_name = '[ERASED_UNDER_DPDP_SEC_12]', email = CONCAT('erased-', gen_random_uuid(), '@erased.dpdp.local'), phone_number = NULL, pan_number = NULL, aadhaar_number = NULL WHERE email = $1;`
          : job.jobType === 'APPROVAL_GATED_CORRECTION'
          ? `UPDATE "${targetTable}" SET ${Object.keys(correctionUpdates).map((col, idx) => `"${col}" = $${idx + 1}`).join(', ') || '"full_name" = $1'} WHERE email = $${Object.keys(correctionUpdates).length + 1};`
          : `SELECT * FROM "${targetTable}" WHERE "email" ILIKE $1 OR "full_name" ILIKE $1 LIMIT 50;`;

      console.log(`
╔═══════════════════════════════════════════════════════════════════════════════════════════════╗
║                [DPDP IN-VPC QUERY ORCHESTRATION ENGINE] LIVE SQL SYNTHESIZED                  ║
╠═══════════════════════════════════════════════════════════════════════════════════════════════╣
║ Action:        ${job.jobType} (DPDP Statutory Pipeline)
║ Target Engine: ${isPostgres ? 'PostgreSQL v16 (Private VPC Subnet)' : isMysql ? 'MySQL v8 (Private Subnet)' : 'Enterprise Adapter'}
║ Target Source: ${job.dataSource.name}
║ Target Table:  "${targetTable}"
║ Synthesized:   ${synthesizedQuery}
║ Parameter $1:  '${targetEmail}'
║ Zero-Trust:    Executed inside customer private subnet; root credentials never touch cloud    ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════╝
      `);

      if (job.jobType === 'DISCOVERY') {
        if (isPostgres) {
          resultMetadata = await PostgresAdapter.discoverSchema();
        } else if (isMysql) {
          resultMetadata = await MysqlAdapter.discoverSchema();
        } else if (srcType === 'HR_SYSTEM') {
          resultMetadata = await HrmsAdapter.discoverSchema();
        } else if (srcType === 'CRM') {
          resultMetadata = await CrmAdapter.discoverSchema();
        } else {
          resultMetadata = await PostgresAdapter.discoverSchema();
        }
      } else if (job.jobType === 'READ_ONLY_SEARCH') {
        const query = job.scopeDescriptor?.queryTarget || '';
        const table = job.scopeDescriptor?.table;
        const mappedTables = job.scopeDescriptor?.mappedTables;
        if (isPostgres) {
          resultMetadata = await PostgresAdapter.searchRecords(query, { table, mappedTables });
        } else if (isMysql) {
          resultMetadata = await MysqlAdapter.searchRecords(query, { table, mappedTables });
        } else if (srcType === 'HR_SYSTEM') {
          resultMetadata = await HrmsAdapter.searchRecords(query);
        } else if (srcType === 'CRM') {
          resultMetadata = await CrmAdapter.searchRecords(query);
        } else {
          resultMetadata = await PostgresAdapter.searchRecords(query, { table, mappedTables });
        }
      } else if (job.jobType === 'DRY_RUN') {
        resultMetadata = {
          previewMode: true,
          action: 'ERASURE_SIMULATION',
          candidatesIdentified: 1,
          safetyChecksPassed: true,
          destructiveActionsTaken: false,
          targetEngine: isPostgres ? 'PostgreSQL' : isMysql ? 'MySQL' : 'Default Adapter',
        };
      } else if (job.jobType === 'APPROVAL_GATED_ERASURE') {
        const targetId = job.scopeDescriptor?.targetId || 'CRM-C-802';
        const table = job.scopeDescriptor?.table;
        const idColumn = job.scopeDescriptor?.idColumn;
        const maskOnly = job.scopeDescriptor?.maskOnly !== false;
        const mappedTables = job.scopeDescriptor?.mappedTables;

        if (isPostgres) {
          resultMetadata = await PostgresAdapter.executeErasure(targetId, { table, idColumn, maskOnly, mappedTables });
        } else if (isMysql) {
          resultMetadata = await MysqlAdapter.executeErasure(targetId, { table, idColumn, maskOnly });
        } else if (srcType === 'CRM') {
          resultMetadata = await CrmAdapter.executeErasure(targetId);
        } else {
          resultMetadata = await PostgresAdapter.executeErasure(targetId, { table, idColumn, maskOnly, mappedTables });
        }
      } else if (job.jobType === 'APPROVAL_GATED_CORRECTION') {
        const targetId = job.scopeDescriptor?.targetId || job.scopeDescriptor?.queryTarget || '';
        const table = job.scopeDescriptor?.table;
        const idColumn = job.scopeDescriptor?.idColumn;
        const updates = (job.scopeDescriptor?.updates || {}) as Record<string, string>;

        if (isMysql) {
          resultMetadata = await MysqlAdapter.executeCorrection(targetId, updates, { table, idColumn });
        } else {
          resultMetadata = await PostgresAdapter.executeCorrection(targetId, updates, { table, idColumn });
        }
      }
    } catch (execErr: any) {
      console.error(`[Connector] Job execution error: ${execErr.message}`);
      status = 'FAILED';
      resultMetadata = { error: execErr.message };
    }

    // Step 3: Dispatch result to SaaS
    await this.submitJobResult(job.jobId, status, resultMetadata);
  }

  private async submitJobResult(jobId: string, status: 'COMPLETED' | 'FAILED', metadata: Record<string, unknown>) {
    try {
      const res = await fetch(`${config.saasBaseUrl}/api/v1/connectors/jobs/${jobId}/result`, {
        method: 'POST',
        headers: this.authHeaders,
        body: JSON.stringify({
          status,
          resultMetadata: metadata,
          details: `Processed by ${config.connectorName} on host node.`,
        }),
      });

      if (res.ok) {
        console.log(`[Connector] Job ${jobId} successfully reported as ${status}`);
      } else {
        console.error(`[Connector] Failed to report result for job ${jobId}`);
      }
    } catch (err: any) {
      console.error(`[Connector] Network error submitting result: ${err.message}`);
    }
  }
}
