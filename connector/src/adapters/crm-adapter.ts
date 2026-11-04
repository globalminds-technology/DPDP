export interface CrmContact {
  contactId: string;
  name: string;
  email: string;
  phoneMasked: string;
  optedIntoMarketing: boolean;
  lastActive: string;
}

const mockCrmDatabase: CrmContact[] = [
  {
    contactId: 'CRM-C-801',
    name: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    phoneMasked: '+91 *****-43210',
    optedIntoMarketing: true,
    lastActive: '2026-10-25',
  },
  {
    contactId: 'CRM-C-802',
    name: 'Rahul Verma',
    email: 'rahul.verma@example.com',
    phoneMasked: '+91 *****-56789',
    optedIntoMarketing: false,
    lastActive: '2024-05-12',
  },
];

export class CrmAdapter {
  static async discoverSchema() {
    return {
      sourceType: 'CRM',
      tables: [
        {
          name: 'Contact',
          rowCount: mockCrmDatabase.length,
          columns: ['contactId', 'name', 'email', 'phoneMasked', 'optedIntoMarketing', 'lastActive'],
          personalDataColumns: ['name', 'email', 'phoneMasked'],
        },
      ],
      complianceStatus: 'ALLOWLISTED_SECURE',
    };
  }

  static async searchRecords(query: string) {
    const q = query.toLowerCase();
    const matches = mockCrmDatabase.filter((c) => c.email.toLowerCase().includes(q));

    return {
      matchCount: matches.length,
      records: matches.map((m) => ({
        systemReference: m.contactId,
        matchedOn: 'email',
        dataCategory: 'CUSTOMER_PROFILE_AND_MARKETING',
        optedIntoMarketing: m.optedIntoMarketing,
      })),
      note: 'Minimization rules applied; phone number masked',
    };
  }

  static async executeErasure(contactId: string) {
    const index = mockCrmDatabase.findIndex((c) => c.contactId === contactId);
    if (index === -1) {
      return { success: false, reason: 'Record not found' };
    }

    mockCrmDatabase.splice(index, 1);
    return {
      success: true,
      erasedReference: contactId,
      limitationNotice: 'Cold archive backups are retained for 30 days pursuant to Disaster Recovery Policy DR-04.',
    };
  }
}

