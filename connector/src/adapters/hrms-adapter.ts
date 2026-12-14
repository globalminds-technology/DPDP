export interface HrmsEmployee {
  employeeId: string;
  name: string;
  email: string;
  department: string;
  panMasked: string;
  aadhaarMasked: string;
  status: 'ACTIVE' | 'SEPARATED';
  separationDate?: string;
}

// Sample on-premise customer data source
const mockEmployeeDatabase: HrmsEmployee[] = [
  {
    employeeId: 'EMP-1001',
    name: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    department: 'Engineering',
    panMasked: 'ABCDE****F',
    aadhaarMasked: '****-****-4321',
    status: 'ACTIVE',
  },
  {
    employeeId: 'EMP-1042',
    name: 'Rahul Verma',
    email: 'rahul.verma@example.com',
    department: 'Marketing',
    panMasked: 'BKLPZ****M',
    aadhaarMasked: '****-****-9876',
    status: 'SEPARATED',
    separationDate: '2023-04-10',
  },
  {
    employeeId: 'EMP-1088',
    name: 'Amit Patel',
    email: 'amit.patel@sample.com',
    department: 'Customer Success',
    panMasked: 'XTRWE****K',
    aadhaarMasked: '****-****-1122',
    status: 'ACTIVE',
  },
];

export class HrmsAdapter {
  static async discoverSchema() {
    return {
      sourceType: 'HR_SYSTEM',
      tables: [
        {
          name: 'employees',
          rowCount: mockEmployeeDatabase.length,
          columns: ['employeeId', 'name', 'email', 'department', 'panMasked', 'aadhaarMasked', 'status'],
          personalDataColumns: ['name', 'email', 'panMasked', 'aadhaarMasked'],
        },
      ],
      complianceStatus: 'ALLOWLISTED_SECURE',
    };
  }

  static async searchRecords(query: string) {
    const q = query.toLowerCase();
    const matches = mockEmployeeDatabase.filter(
      (e) => e.email.toLowerCase().includes(q) || e.name.toLowerCase().includes(q)
    );

    const sql = `SELECT * FROM "employees" WHERE "email" ILIKE $1 OR "name" ILIKE $1 LIMIT 50;`;
    return {
      matchCount: matches.length,
      records: matches.map((m) => ({
        systemReference: m.employeeId,
        matchedOn: 'email_or_name',
        dataCategory: 'EMPLOYMENT_AND_TAX',
        status: m.status,
      })),
      executedSql: sql,
      parameters: [`%${query}%`],
      queryEngine: 'DPDP In-VPC HRMS Adapter',
      note: 'Sensitive identity attributes masked at local connector boundary',
    };
  }
}

