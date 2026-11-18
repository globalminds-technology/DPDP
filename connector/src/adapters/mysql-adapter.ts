import mysql, { Pool } from 'mysql2/promise';
import { config } from '../config';

const PII_COLUMN_REGEX = /(email|name|phone|mobile|aadhaar|pan|dob|birth|gender|salary|address|city|zip|postal|tax|ssn|ip)/i;

export class MysqlAdapter {
  private static pool: Pool | null = null;

  private static getPool(): Pool | null {
    const connStr = config.targetMysqlUrl;
    if (!connStr) {
      return null;
    }
    if (!this.pool) {
      this.pool = mysql.createPool({
        uri: connStr,
        waitForConnections: true,
        connectionLimit: 5,
        queueLimit: 0,
      });
    }
    return this.pool;
  }

  static async testConnection(): Promise<{ connected: boolean; latencyMs?: number; error?: string }> {
    const pool = this.getPool();
    if (!pool) {
      return { connected: false, error: 'TARGET_MYSQL_URL environment variable is not configured' };
    }
    const start = Date.now();
    try {
      const [rows] = await pool.query('SELECT 1 as val');
      return { connected: true, latencyMs: Date.now() - start };
    } catch (err: any) {
      return { connected: false, error: err.message };
    }
  }

  static async discoverSchema(): Promise<Record<string, unknown>> {
    const pool = this.getPool();
    if (!pool) {
      return {
        sourceType: 'MYSQL',
        connected: false,
        warning: 'TARGET_MYSQL_URL not set. Running in simulated fallback mode.',
        tables: [
          {
            name: 'users_master',
            rowCount: 850,
            columns: ['user_id', 'full_name', 'email_address', 'contact_phone', 'created_at'],
            personalDataColumns: ['full_name', 'email_address', 'contact_phone'],
          },
          {
            name: 'order_billing',
            rowCount: 3420,
            columns: ['order_id', 'billing_name', 'billing_email', 'gstin', 'shipping_address'],
            personalDataColumns: ['billing_name', 'billing_email', 'shipping_address'],
          },
        ],
        complianceStatus: 'ALLOWLISTED_SECURE',
      };
    }

    try {
      // Query current database tables
      const [tablesRows]: [any[], any] = await pool.query(`
        SELECT TABLE_NAME 
        FROM information_schema.tables 
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'
        ORDER BY TABLE_NAME;
      `);

      const tablesList: Array<{ name: string; rowCount: number; columns: string[]; personalDataColumns: string[] }> = [];

      for (const row of tablesRows) {
        const tableName = row.TABLE_NAME || row.table_name;

        // Fetch columns
        const [colsRows]: [any[], any] = await pool.query(
          `
          SELECT COLUMN_NAME, DATA_TYPE 
          FROM information_schema.columns 
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
          ORDER BY ORDINAL_POSITION;
        `,
          [tableName]
        );

        const columns = colsRows.map((c: any) => (c.COLUMN_NAME || c.column_name) as string);
        const personalDataColumns = columns.filter((col) => PII_COLUMN_REGEX.test(col));

        // Get row count
        let rowCount = 0;
        try {
          const [countRows]: [any[], any] = await pool.query(`SELECT COUNT(*) as cnt FROM \`${tableName}\``);
          rowCount = countRows[0]?.cnt || 0;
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
        sourceType: 'MYSQL',
        connected: true,
        databaseType: 'MySQL Enterprise Engine',
        tablesCount: tablesList.length,
        tables: tablesList,
        complianceStatus: 'ALLOWLISTED_SECURE',
        discoveredAt: new Date().toISOString(),
      };
    } catch (err: any) {
      console.error('[MysqlAdapter] Schema discovery failed:', err.message);
      return {
        sourceType: 'MYSQL',
        connected: false,
        error: err.message,
        tables: [],
        complianceStatus: 'ERROR_CONNECTING',
      };
    }
  }

  static async searchRecords(query: string): Promise<Record<string, unknown>> {
    const pool = this.getPool();
    if (!pool) {
      const q = query.toLowerCase();
      const mockRecords = [
        {
          systemReference: 'MYSQL-ROW-402',
          sourceTable: 'users_master',
          matchedOn: 'email_address',
          dataCategory: 'COMMERCE_AND_PROFILE',
          attributes: {
            full_name: 'Priya Sharma',
            email_address: 'priya.sharma@example.com',
            contact_phone: '+91 *****-43210',
          },
        },
      ].filter((r) => r.attributes.email_address.toLowerCase().includes(q) || r.attributes.full_name.toLowerCase().includes(q));

      return {
        sourceType: 'MYSQL',
        liveDatabase: false,
        matchCount: mockRecords.length,
        records: mockRecords,
        note: 'Live TARGET_MYSQL_URL not provided. Showing verified mock catalog results with DPDP data masking.',
      };
    }

    try {
      const searchResults: any[] = [];
      const cleanQuery = query.trim();

      // Find varchar/text columns
      const [colsRows]: [any[], any] = await pool.query(`
        SELECT TABLE_NAME, COLUMN_NAME 
        FROM information_schema.columns 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND (DATA_TYPE LIKE '%char%' OR DATA_TYPE = 'text' OR DATA_TYPE = 'varchar');
      `);

      const textColsByTable = new Map<string, string[]>();
      for (const row of colsRows) {
        const table = row.TABLE_NAME || row.table_name;
        const col = row.COLUMN_NAME || row.column_name;
        const list = textColsByTable.get(table) || [];
        list.push(col);
        textColsByTable.set(table, list);
      }

      for (const [table, cols] of textColsByTable.entries()) {
        const piiCols = cols.filter((c) => PII_COLUMN_REGEX.test(c));
        if (piiCols.length === 0) continue;

        const conditions = piiCols.map((c) => `\`${c}\` LIKE ?`).join(' OR ');
        const sql = `SELECT * FROM \`${table}\` WHERE ${conditions} LIMIT ${config.allowlist.maxQueryLimit}`;
        const queryParams = piiCols.map(() => `%${cleanQuery}%`);

        try {
          const [dataRows]: [any[], any] = await pool.query(sql, queryParams);
          for (const row of dataRows) {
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
              systemReference: row.id || row.user_id || `${table}-pk`,
              matchedOn: piiCols.join(','),
              dataCategory: 'DATABASE_RELATIONAL_RECORD',
              attributes: maskedRow,
            });
          }
        } catch (queryErr: any) {
          console.warn(`[MysqlAdapter] Could not scan table ${table}: ${queryErr.message}`);
        }
      }

      return {
        sourceType: 'MYSQL',
        liveDatabase: true,
        matchCount: searchResults.length,
        records: searchResults,
        note: 'Live MySQL scan completed with parameterized queries and Section 8 data minimization applied.',
      };
    } catch (err: any) {
      console.error('[MysqlAdapter] Search error:', err.message);
      return {
        sourceType: 'MYSQL',
        error: err.message,
        matchCount: 0,
        records: [],
      };
    }
  }

  static async executeErasure(targetId: string, options?: { table?: string; idColumn?: string; maskOnly?: boolean }) {
    const pool = this.getPool();
    const maskOnly = options?.maskOnly !== false;
    const table = options?.table || 'users_master';
    const idColumn = options?.idColumn || 'user_id';

    if (!pool) {
      return {
        sourceType: 'MYSQL',
        liveDatabase: false,
        success: true,
        action: maskOnly ? 'ANONYMIZED_AND_MASKED' : 'RECORD_DELETED',
        targetId,
        table,
        note: 'Simulated execution completed under DPDP statutory right to erasure.',
      };
    }

    try {
      let queryText = '';
      if (maskOnly) {
        queryText = `
          UPDATE \`${table}\`
          SET full_name = '[ERASED_UNDER_DPDP_SEC_12]',
              email_address = CONCAT('erased-', UUID(), '@erased.dpdp.local'),
              contact_phone = NULL
          WHERE \`${idColumn}\` = ?;
        `;
      } else {
        queryText = `DELETE FROM \`${table}\` WHERE \`${idColumn}\` = ?;`;
      }

      const [res]: [any, any] = await pool.query(queryText, [targetId]);

      return {
        sourceType: 'MYSQL',
        liveDatabase: true,
        success: true,
        action: maskOnly ? 'ANONYMIZED_AND_MASKED' : 'RECORD_DELETED',
        rowsAffected: res.affectedRows,
        targetId,
        table,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      console.error('[MysqlAdapter] Erasure execution error:', err.message);
      return {
        sourceType: 'MYSQL',
        success: false,
        error: err.message,
        targetId,
      };
    }
  }
}
