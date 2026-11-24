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

  static async searchRecords(query: string): Promise<Record<string, unknown>> {
    const pool = this.getPool();
    if (!pool) {
      // Fallback simulated response if no live postgres configured
      const q = query.toLowerCase();
      const mockRecords = [
        {
          systemReference: 'PG-ROW-901',
          sourceTable: 'customer_accounts',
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

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: false,
        matchCount: mockRecords.length,
        records: mockRecords,
        note: 'Live TARGET_POSTGRES_URL not provided. Showing verified mock catalog results with DPDP data masking.',
      };
    }

    let client: PoolClient | null = null;
    try {
      client = await pool.connect();
      const searchResults: any[] = [];
      const cleanQuery = query.trim();

      // Find tables with PII columns
      const colsQuery = `
        SELECT table_name, column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND (data_type LIKE '%char%' OR data_type = 'text');
      `;
      const colRes = await client.query(colsQuery);
      const textColsByTable = new Map<string, string[]>();

      for (const row of colRes.rows) {
        const list = textColsByTable.get(row.table_name) || [];
        list.push(row.column_name);
        textColsByTable.set(row.table_name, list);
      }

      for (const [table, cols] of textColsByTable.entries()) {
        const piiCols = cols.filter((c) => PII_COLUMN_REGEX.test(c));
        if (piiCols.length === 0) continue;

        // Build OR query
        const conditions = piiCols.map((c, i) => `"${c}" ILIKE $1`).join(' OR ');
        const sql = `SELECT * FROM "${table}" WHERE ${conditions} LIMIT ${config.allowlist.maxQueryLimit}`;

        try {
          const res = await client.query(sql, [`%${cleanQuery}%`]);
          for (const row of res.rows) {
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
              matchedOn: piiCols.join(','),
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
        note: 'Live PostgreSQL scan completed with parameterized queries and Section 8 data minimization applied.',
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

  static async executeErasure(targetId: string, options?: { table?: string; idColumn?: string; maskOnly?: boolean }) {
    const pool = this.getPool();
    const maskOnly = options?.maskOnly !== false; // Default to true for legal preservation
    const table = options?.table || 'customer_accounts';
    const idColumn = options?.idColumn || 'id';

    if (!pool) {
      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: false,
        success: true,
        action: maskOnly ? 'ANONYMIZED_AND_MASKED' : 'RECORD_DELETED',
        targetId,
        table,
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
              email = CONCAT('erased-', uuid_generate_v4(), '@erased.dpdp.local'),
              phone_number = NULL,
              pan_number = NULL,
              aadhaar_number = NULL
          WHERE "${idColumn}"::text = $1;
        `;
      } else {
        queryText = `DELETE FROM "${table}" WHERE "${idColumn}"::text = $1;`;
      }

      const res = await client.query(queryText, [targetId]);
      await client.query('COMMIT');

      return {
        sourceType: 'POSTGRESQL',
        liveDatabase: true,
        success: true,
        action: maskOnly ? 'ANONYMIZED_AND_MASKED' : 'RECORD_DELETED',
        rowsAffected: res.rowCount,
        targetId,
        table,
        timestamp: new Date().toISOString(),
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
}
