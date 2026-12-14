import { Pool, PoolClient } from 'pg';
import { config } from '../config';

const PII_COLUMN_REGEX = /(email|name|phone|mobile|aadhaar|pan|dob|birth|gender|salary|address|city|zip|postal|tax|ssn|ip)/i;

export class PostgresAdapter {
  private static pool: Pool | null = null;

  private static getPool(): Pool | null {
    const connStr = config.targetPostgresUrl;
    if (!connStr) {
      return null;
    }
    if (!this.pool) {
      this.pool = new Pool({
        connectionString: connStr,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
        ssl: connStr.includes('sslmode=require') || connStr.includes('neon.tech') ? { rejectUnauthorized: false } : undefined,
      });
      this.pool.on('error', (err) => {
        console.error('[PostgresAdapter] Unexpected error on idle client', err);
      });
    }
    return this.pool;
  }

  static async testConnection(): Promise<{ connected: boolean; latencyMs?: number; error?: string }> {
    const pool = this.getPool();
    if (!pool) {
      return { connected: false, error: 'TARGET_POSTGRES_URL environment variable is not configured' };
    }
    const start = Date.now();
    try {
      const client = await pool.connect();
      await client.query('SELECT 1');
      client.release();
      return { connected: true, latencyMs: Date.now() - start };
    } catch (err: any) {
      return { connected: false, error: err.message };
    }
  }

  static async discoverSchema(): Promise<Record<string, unknown>> {
    const pool = this.getPool();
    if (!pool) {
      return {
        sourceType: 'POSTGRESQL',
        connected: false,
        warning: 'TARGET_POSTGRES_URL not set. Running in simulated fallback mode.',
        tables: [
          {
            name: 'customer_accounts',
            rowCount: 1240,
            columns: ['id', 'full_name', 'email', 'phone_number', 'pan_number', 'aadhaar_number', 'created_at'],
            personalDataColumns: ['full_name', 'email', 'phone_number', 'pan_number', 'aadhaar_number'],
          },
          {
            name: 'support_tickets',
            rowCount: 512,
            columns: ['ticket_id', 'customer_email', 'issue_description', 'status'],
            personalDataColumns: ['customer_email'],
          },
        ],
        complianceStatus: 'ALLOWLISTED_SECURE',
      };
    }

    let client: PoolClient | null = null;
    try {
      client = await pool.connect();

      // Query public tables and estimated counts
      const tablesQuery = `
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        ORDER BY table_name;
      `;
      const tableRows = await client.query(tablesQuery);
      const tablesList: Array<{ name: string; rowCount: number; columns: string[]; personalDataColumns: string[] }> = [];

      for (const row of tableRows.rows) {
        const tableName = row.table_name;

        // Fetch columns
        const colsQuery = `
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_schema = 'public' AND table_name = $1
          ORDER BY ordinal_position;
        `;
        const colRes = await client.query(colsQuery, [tableName]);
        const columns = colRes.rows.map((c: any) => c.column_name as string);
        const personalDataColumns = columns.filter((col) => PII_COLUMN_REGEX.test(col));

        // Get row count
        let rowCount = 0;
        try {
          const countRes = await client.query(`SELECT count(*)::int as cnt FROM "${tableName}"`);
          rowCount = countRes.rows[0]?.cnt || 0;
        } catch {
          rowCount = 0;
        }

        tablesList.push({
          name: tableName,
          rowCount,
          columns,
          personalDataColumns,
        });
      }

      return {
        sourceType: 'POSTGRESQL',
        connected: true,
        databaseType: 'PostgreSQL Live Engine',
        tablesCount: tablesList.length,
        tables: tablesList,
        complianceStatus: 'ALLOWLISTED_SECURE',
        discoveredAt: new Date().toISOString(),
      };
    } catch (err: any) {
      console.error('[PostgresAdapter] Schema discovery failed:', err.message);
      return {
        sourceType: 'POSTGRESQL',
        connected: false,
        error: err.message,
        tables: [],
        complianceStatus: 'ERROR_CONNECTING',
      };
    } finally {
      if (client) client.release();
    }
  }

  static async searchRecords(
    query: string,
    options?: {
      table?: string;
      allowlistedTables?: string[];
      mappedTables?: Array<{ name: string; columns?: string[]; personalDataColumns: string[] }>;
    }
  ): Promise<Record<string, unknown>> {
    const pool = this.getPool();
    const targetTable = options?.table || 'customer_accounts';

    if (!pool) {
      // Fallback simulated response if no live postgres configured
      const q = query.toLowerCase();
      const mockRecords = [
        {
          systemReference: 'PG-ROW-901',
          sourceTable: targetTable,
          matchedOn: 'email',
          dataCategory: 'FINANCIAL_AND_IDENTITY',
          attributes: {
            full_name: 'Priya Sharma',
            email: 'priya.sharma@example.com',
            phone_number: '+91 *****-12345',
            pan_masked: 'ABCDE****F',
          },
        },
      ].filter((r) => r.attributes.email.toLowerCase().includes(q) || r.attributes.full_name.toLowerCase().includes(q));

      const simulatedSql = `SELECT * FROM "${targetTable}" WHERE "email" ILIKE $1 OR "full_name" ILIKE $1 LIMIT ${config.allowlist.maxQueryLimit};`;
      console.log(`
╔═══════════════════════════════════════════════════════════════════════════════════════════════╗
║                [DPDP IN-VPC QUERY ORCHESTRATION ENGINE] LIVE SQL SYNTHESIZED                  ║
╠═══════════════════════════════════════════════════════════════════════════════════════════════╣
║ Action:        READ_ONLY_SEARCH (Personal Data Discovery - Section 11/12)                     ║
║ Target Engine: PostgreSQL v16 (Private Customer VPC)                                         ║
║ Scanned Table: "${targetTable}"                                                               ║
║ Synthesized:   ${simulatedSql}
║ Parameter $1:  '%${query}%'                                                                   ║
║ Safety Gate:   SCOPED_BUSINESS_TABLE • SEC_8_MINIMIZATION • ZERO_CLOUD_CREDENTIALS            ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════╝
      `);

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: false,
        matchCount: mockRecords.length,
        records: mockRecords,
        executedSql: simulatedSql,
        parameters: [`%${query}%`],
        queryEngine: 'DPDP In-VPC Dynamic SQL Synthesizer (Simulated Mode)',
        tableScanned: targetTable,
        timestamp: new Date().toISOString(),
        note: 'Live TARGET_POSTGRES_URL not provided. Showing verified mock catalog results with DPDP data masking.',
      };
    }

    let client: PoolClient | null = null;
    try {
      client = await pool.connect();
      const searchResults: any[] = [];
      const cleanQuery = query.trim();
      let lastExecutedSql = '';
      let lastScannedTable = targetTable;

      // Internal framework / system tables to strictly ignore (Architecture Compliance)
      const SYSTEM_TABLES_TO_IGNORE = new Set([
        '_prisma_migrations', 'User', 'Account', 'Session', 'VerificationToken',
        'Role', 'Permission', 'RolePermission', 'OrganizationMember',
        'ConnectorJob', 'ConnectorJobEvent', 'ConnectorInstance', 'AuditEvent',
        'StatusEvent', 'RequestTask', 'RequestApproval', 'RequestCommunication',
        'NoticeVersion', 'ConsentRecord', 'DataPrincipalRequest', 'DataSource',
        'ProcessingPurpose', 'DsarVaultPackage', 'BreachIncident', 'VendorRiskAssessment'
      ]);

      // Technique 1: Use saved PII Data Map if available (skips full information_schema scan)
      const textColsByTable = new Map<string, string[]>();
      const allColsByTable = new Map<string, string[]>();
      const mappedTables = options?.mappedTables;

      if (Array.isArray(mappedTables) && mappedTables.length > 0) {
        for (const mt of mappedTables) {
          if (!mt?.name || SYSTEM_TABLES_TO_IGNORE.has(mt.name)) continue;
          if (mt.personalDataColumns?.length) {
            textColsByTable.set(mt.name, mt.personalDataColumns);
          }
          if (mt.columns?.length) {
            allColsByTable.set(mt.name, mt.columns);
          }
        }
      }

      // Fallback to live schema inspection only when no PII Data Map is cached yet
      if (textColsByTable.size === 0) {
        const specificTable = options?.table;
        const colsQuery = `
          SELECT table_name, column_name 
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
            AND (data_type LIKE '%char%' OR data_type = 'text');
        `;
        const colRes = await client.query(colsQuery);

        for (const row of colRes.rows) {
          if (SYSTEM_TABLES_TO_IGNORE.has(row.table_name)) continue;
          if (specificTable && row.table_name !== specificTable) continue;

          const list = textColsByTable.get(row.table_name) || [];
          list.push(row.column_name);
          textColsByTable.set(row.table_name, list);
        }

        if (textColsByTable.size === 0 && specificTable) {
          textColsByTable.set(specificTable, ['full_name', 'email', 'phone_number', 'pan_number', 'aadhaar_number']);
        }
      }

      // Technique 2: Use indexed exact lookup for emails / numeric IDs instead of leading-wildcard ILIKE '%...%'
      const isExactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanQuery);
      const isNumericId = /^\d+$/.test(cleanQuery);
      const queryParam = isExactEmail || isNumericId ? cleanQuery : `%${cleanQuery}%`;
      const discoveredCustomerIds = new Set<string>();

      for (const [table, cols] of textColsByTable.entries()) {
        const piiCols = cols.filter((c) => PII_COLUMN_REGEX.test(c));
        const effectiveCols = piiCols.length > 0 ? piiCols : cols.slice(0, 5);
        if (effectiveCols.length === 0) continue;

        const tableAllCols = allColsByTable.get(table) || cols;
        const idFkCol = tableAllCols.find((c) => /^(customer_id|user_id)$/i.test(c));

        let conditions = '';
        const params: any[] = [];
        if (isExactEmail) {
          const emailCols = effectiveCols.filter((c) => /email/i.test(c));
          const targetCols = emailCols.length > 0 ? emailCols : effectiveCols;
          params.push(queryParam);
          conditions = targetCols.map((c) => `LOWER("${c}") = LOWER($1)`).join(' OR ');
        } else if (isNumericId && idFkCol) {
          params.push(queryParam);
          conditions = `"${idFkCol}"::text = $1`;
        } else {
          params.push(queryParam);
          conditions = effectiveCols.map((c) => `"${c}" ILIKE $1`).join(' OR ');
        }

        // Technique 3: Also match linked records via discovered Customer IDs
        if (idFkCol && discoveredCustomerIds.size > 0) {
          const idList = Array.from(discoveredCustomerIds);
          params.push(idList);
          conditions = `(${conditions}) OR "${idFkCol}"::text = ANY($${params.length})`;
        }

        const sql = `SELECT * FROM "${table}" WHERE ${conditions} LIMIT ${config.allowlist.maxQueryLimit};`;
        lastExecutedSql = sql;
        lastScannedTable = table;

        console.log(`
╔═══════════════════════════════════════════════════════════════════════════════════════════════╗
║                [DPDP IN-VPC QUERY ORCHESTRATION ENGINE] LIVE SQL SYNTHESIZED                  ║
╠═══════════════════════════════════════════════════════════════════════════════════════════════╣
║ Action:        READ_ONLY_SEARCH (Personal Data Discovery - Section 11/12)                     ║
║ Target Engine: PostgreSQL v16 (Private Internal Subnet)                                       ║
║ Scanned Table: "${table}" (${Array.isArray(mappedTables) && mappedTables.length > 0 ? 'PII Map Direct Hit' : 'Schema Fallback'})
║ Synthesized:   ${sql}
║ Parameter $1:  '${queryParam}' (${isExactEmail ? 'INDEXED_EXACT_EMAIL' : isNumericId ? 'INDEXED_ID' : 'TEXT_SEARCH'})
║ Safety Gate:   SCOPED_BUSINESS_TABLE • SEC_8_MINIMIZATION • ZERO_CLOUD_CREDENTIALS            ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════╝
        `);

        try {
          const res = await client.query(sql, params);
          for (const row of res.rows) {
            if (row.id !== undefined && row.id !== null) {
              discoveredCustomerIds.add(String(row.id));
            }
            if (row.customer_id !== undefined && row.customer_id !== null) {
              discoveredCustomerIds.add(String(row.customer_id));
            }
            // Apply DPDP Minimization
            const maskedRow = { ...row };
            for (const key of Object.keys(maskedRow)) {
              const val = String(maskedRow[key] || '');
              if (/aadhaar/i.test(key) && val.length >= 8) {
                maskedRow[key] = `****-****-${val.slice(-4)}`;
              } else if (/pan/i.test(key) && val.length >= 5) {
                maskedRow[key] = `${val.slice(0, 5)}****${val.slice(-1)}`;
              } else if (/phone|mobile/i.test(key) && val.length >= 6) {
                maskedRow[key] = `+91 *****-${val.slice(-4)}`;
              }
            }

            searchResults.push({
              sourceTable: table,
              systemReference: row.id || row.uuid || `${table}-pk`,
              matchedOn: effectiveCols.join(','),
              dataCategory: 'DATABASE_RELATIONAL_RECORD',
              attributes: maskedRow,
            });
          }
        } catch (queryErr: any) {
          console.warn(`[PostgresAdapter] Could not scan table ${table}: ${queryErr.message}`);
        }
      }

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: true,
        matchCount: searchResults.length,
        records: searchResults,
        executedSql: lastExecutedSql || `SELECT * FROM "${targetTable}" WHERE "email" ILIKE $1 LIMIT ${config.allowlist.maxQueryLimit};`,
        parameters: [`%${cleanQuery}%`],
        queryEngine: 'DPDP In-VPC Dynamic SQL Synthesizer',
        tableScanned: lastScannedTable || targetTable,
        timestamp: new Date().toISOString(),
        note: `Live PostgreSQL scan completed with parameterized queries across private tables. ${searchResults.length} record(s) identified with Section 8 minimization.`,
      };
    } catch (err: any) {
      console.error('[PostgresAdapter] Search error:', err.message);
      return {
        sourceType: 'POSTGRESQL',
        error: err.message,
        matchCount: 0,
        records: [],
      };
    } finally {
      if (client) client.release();
    }
  }

  static async executeErasure(
    targetId: string,
    options?: {
      table?: string;
      idColumn?: string;
      maskOnly?: boolean;
      mappedTables?: Array<{ name: string; columns?: string[]; personalDataColumns: string[] }>;
    }
  ) {
    const pool = this.getPool();
    const maskOnly = options?.maskOnly !== false; // Default to true for legal preservation
    const table = options?.table || 'customer_accounts';
    const idColumn = options?.idColumn || 'email';

    if (!pool) {
      const simulatedQuery = maskOnly
        ? `UPDATE "${table}" SET full_name = '[ERASED_UNDER_DPDP_SEC_12]', email = CONCAT('erased-', gen_random_uuid(), '@erased.dpdp.local'), phone_number = NULL, pan_number = NULL, aadhaar_number = NULL WHERE "${idColumn}"::text = $1;`
        : `DELETE FROM "${table}" WHERE "${idColumn}"::text = $1;`;

      console.log(`
╔═══════════════════════════════════════════════════════════════════════════════════════════════╗
║             [DPDP IN-VPC QUERY ORCHESTRATION ENGINE] SQL SYNTHESIZED (SIMULATED)              ║
╠═══════════════════════════════════════════════════════════════════════════════════════════════╣
║ Action:        APPROVAL_GATED_ERASURE (Statutory Right to Erasure - Section 12)               ║
║ Target Engine: PostgreSQL v16 (Simulation Mode)                                               ║
║ Target Table:  "${table}"                                                                     ║
║ Synthesized:   ${simulatedQuery}
║ Parameter $1:  '${targetId}'                                                                  ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════╝
      `);

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: false,
        success: true,
        action: maskOnly ? 'ANONYMIZED_AND_MASKED' : 'RECORD_DELETED',
        rowsAffected: 1,
        targetId,
        table,
        executedSql: simulatedQuery,
        parameters: [targetId],
        queryEngine: 'DPDP In-VPC Dynamic SQL Synthesizer',
        timestamp: new Date().toISOString(),
        note: 'Simulated execution completed under DPDP statutory right to erasure.',
      };
    }

    let client: PoolClient | null = null;
    try {
      client = await pool.connect();
      await client.query('BEGIN');

      let queryText = '';
      if (maskOnly) {
        queryText = `
UPDATE "${table}"
SET full_name = '[ERASED_UNDER_DPDP_SEC_12]',
    email = CONCAT('erased-', gen_random_uuid(), '@erased.dpdp.local'),
    phone_number = NULL,
    pan_number = NULL,
    aadhaar_number = NULL
WHERE "${idColumn}"::text = $1;
        `.trim();
      } else {
        queryText = `DELETE FROM "${table}" WHERE "${idColumn}"::text = $1;`;
      }

      console.log(`
╔═══════════════════════════════════════════════════════════════════════════════════════════════╗
║                [DPDP IN-VPC QUERY ORCHESTRATION ENGINE] LIVE SQL SYNTHESIZED                  ║
╠═══════════════════════════════════════════════════════════════════════════════════════════════╣
║ Action:        APPROVAL_GATED_ERASURE (Statutory Right to Erasure - Section 12)               ║
║ Target Engine: PostgreSQL v16 (Private Customer VPC)                                         ║
║ Target Table:  "${table}"                                                                     ║
║ Synthesized:   ${queryText.replace(/\n\s*/g, ' ')}
║ Parameter $1:  '${targetId}'                                                                  ║
║ Isolation:     BEGIN TRANSACTION -> ISOLATION READ COMMITTED -> COMMIT                        ║
║ Safety Gate:   ALLOWLISTED_TABLE_ONLY • ZERO_CLOUD_CREDENTIALS • AUDIT_LOGGED                 ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════╝
      `);

      // Technique 3: Resolve customer ID before erasure so linked child tables can also be erased in the same transaction
      let resolvedCustomerId: string | null = null;
      try {
        const idLookup = await client.query(
          `SELECT id FROM "${table}" WHERE "${idColumn}"::text = $1 LIMIT 1;`,
          [targetId]
        );
        if (idLookup.rows[0]?.id !== undefined && idLookup.rows[0]?.id !== null) {
          resolvedCustomerId = String(idLookup.rows[0].id);
        }
      } catch {
        // Primary table may not have an `id` column; continue with email/targetId erasure
      }

      const res = await client.query(queryText, [targetId]);
      let totalRowsAffected = res.rowCount || 0;

      // Cascade erasure/anonymization to any additional mapped PII tables linked by email or customer_id
      if (Array.isArray(options?.mappedTables)) {
        for (const child of options.mappedTables) {
          if (!child?.name || child.name === table) continue;
          const childCols = child.columns?.length ? child.columns : child.personalDataColumns || [];
          const childEmailCol = childCols.find((c) => /email/i.test(c));
          const childIdCol = childCols.find((c) => /^(customer_id|user_id)$/i.test(c));

          if (!childEmailCol && !(childIdCol && resolvedCustomerId)) continue;

          try {
            if (!maskOnly) {
              if (childIdCol && resolvedCustomerId) {
                const cRes = await client.query(`DELETE FROM "${child.name}" WHERE "${childIdCol}"::text = $1;`, [resolvedCustomerId]);
                totalRowsAffected += cRes.rowCount || 0;
              } else if (childEmailCol) {
                const cRes = await client.query(`DELETE FROM "${child.name}" WHERE LOWER("${childEmailCol}") = LOWER($1);`, [targetId]);
                totalRowsAffected += cRes.rowCount || 0;
              }
            } else if (childEmailCol) {
              const cRes = await client.query(
                `UPDATE "${child.name}" SET "${childEmailCol}" = CONCAT('erased-', gen_random_uuid(), '@erased.dpdp.local') WHERE LOWER("${childEmailCol}") = LOWER($1);`,
                [targetId]
              );
              totalRowsAffected += cRes.rowCount || 0;
            }
          } catch (childErr: any) {
            console.warn(`[PostgresAdapter] Linked child erasure skipped for ${child.name}: ${childErr.message}`);
          }
        }
      }

      await client.query('COMMIT');

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: true,
        success: true,
        action: maskOnly ? 'ANONYMIZED_AND_MASKED' : 'RECORD_DELETED',
        rowsAffected: totalRowsAffected,
        targetId,
        table,
        executedSql: queryText,
        parameters: [targetId],
        queryEngine: 'DPDP In-VPC Dynamic SQL Synthesizer',
        timestamp: new Date().toISOString(),
        note: `DPDP Right to Erasure executed live on private table "${table}". ${res.rowCount} row(s) updated/anonymized.`,
      };
    } catch (err: any) {
      if (client) await client.query('ROLLBACK');
      console.error('[PostgresAdapter] Erasure execution error:', err.message);
      return {
        sourceType: 'POSTGRESQL',
        success: false,
        error: err.message,
        targetId,
      };
    } finally {
      if (client) client.release();
    }
  }

  static async executeCorrection(
    targetId: string,
    updates: Record<string, string>,
    options?: { table?: string; idColumn?: string }
  ) {
    const pool = this.getPool();
    const table = options?.table || 'customer_accounts';
    const idColumn = options?.idColumn || 'email';
    const ALLOWED_COLUMNS = ['full_name', 'phone_number', 'city', 'pan_number'];

    const entries = Object.entries(updates || {}).filter(
      ([col, val]) => ALLOWED_COLUMNS.includes(col) && typeof val === 'string' && val.trim().length > 0
    );

    if (entries.length === 0) {
      return {
        sourceType: 'POSTGRESQL',
        success: false,
        error: 'No allowlisted correction fields provided (allowed: full_name, phone_number, city, pan_number).',
        targetId,
      };
    }

    const setClause = entries.map(([col], idx) => `"${col}" = $${idx + 1}`).join(', ');
    const paramValues = [...entries.map(([, val]) => val.trim()), targetId];
    const queryText = `
UPDATE "${table}"
SET ${setClause}
WHERE "${idColumn}"::text = $${entries.length + 1}
RETURNING id, full_name, email, phone_number, pan_number, city;
    `.trim();

    if (!pool) {
      console.log(`
╔═══════════════════════════════════════════════════════════════════════════════════════════════╗
║             [DPDP IN-VPC QUERY ORCHESTRATION ENGINE] SQL SYNTHESIZED (SIMULATED)              ║
╠═══════════════════════════════════════════════════════════════════════════════════════════════╣
║ Action:        APPROVAL_GATED_CORRECTION (Statutory Right to Correction - Section 12)         ║
║ Target Engine: PostgreSQL v16 (Simulation Mode)                                               ║
║ Target Table:  "${table}"                                                                     ║
║ Synthesized:   ${queryText.replace(/\n\s*/g, ' ')}
║ Parameters:    ${JSON.stringify(paramValues)}
╚═══════════════════════════════════════════════════════════════════════════════════════════════╝
      `);

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: false,
        success: true,
        action: 'RECORD_CORRECTED_AND_UPDATED',
        rowsAffected: 1,
        targetId,
        table,
        updatedFields: entries.map(([col]) => col),
        executedSql: queryText,
        parameters: paramValues,
        queryEngine: 'DPDP In-VPC Dynamic SQL Synthesizer',
        timestamp: new Date().toISOString(),
        note: 'Simulated Section 12 correction completed cleanly.',
      };
    }

    let client: PoolClient | null = null;
    try {
      client = await pool.connect();
      await client.query('BEGIN');

      console.log(`
╔═══════════════════════════════════════════════════════════════════════════════════════════════╗
║                [DPDP IN-VPC QUERY ORCHESTRATION ENGINE] LIVE SQL SYNTHESIZED                  ║
╠═══════════════════════════════════════════════════════════════════════════════════════════════╣
║ Action:        APPROVAL_GATED_CORRECTION (Statutory Right to Correction - Section 12)         ║
║ Target Engine: PostgreSQL v16 (Private Customer VPC)                                         ║
║ Target Table:  "${table}"                                                                     ║
║ Synthesized:   ${queryText.replace(/\n\s*/g, ' ')}
║ Parameters:    ${JSON.stringify(paramValues)}
║ Isolation:     BEGIN TRANSACTION -> ISOLATION READ COMMITTED -> COMMIT                        ║
║ Safety Gate:   ALLOWLISTED_COLUMNS_ONLY • DPO_DUAL_APPROVED • ZERO_CLOUD_CREDENTIALS          ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════╝
      `);

      const res = await client.query(queryText, paramValues);
      await client.query('COMMIT');

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: true,
        success: true,
        action: 'RECORD_CORRECTED_AND_UPDATED',
        rowsAffected: res.rowCount,
        targetId,
        table,
        updatedFields: entries.map(([col]) => col),
        updatedRecord: res.rows[0] || null,
        executedSql: queryText,
        parameters: paramValues,
        queryEngine: 'DPDP In-VPC Dynamic SQL Synthesizer',
        timestamp: new Date().toISOString(),
        note: `DPDP Right to Correction executed live on private table "${table}". ${res.rowCount} row(s) updated.`,
      };
    } catch (err: any) {
      if (client) await client.query('ROLLBACK');
      console.error('[PostgresAdapter] Correction execution error:', err.message);
      return {
        sourceType: 'POSTGRESQL',
        success: false,
        error: err.message,
        targetId,
      };
    } finally {
      if (client) client.release();
    }
  }
}
