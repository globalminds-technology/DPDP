const { PrismaClient } = require('../web/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const customers = [
    { name: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '+91 98765 43210', pan: 'ABCDE1234F', aadhaar: '3456-7890-1234', city: 'Bengaluru' },
    { name: 'jebin', email: 'jebin.123@gmail.com', phone: '+91 98450 99887', pan: 'JBPNM1122K', aadhaar: '9876-5432-1098', city: 'Chennai' },
    { name: 'balaji', email: 'balajiesakkiappan2003@gmail.com', phone: '+91 97411 11223', pan: 'BLJPS3344J', aadhaar: '8765-4321-2109', city: 'Madurai' },
    { name: 'shami', email: 'shami.123@gmail.com', phone: '+91 91234 44556', pan: 'SHMPS5566Z', aadhaar: '7654-3210-3210', city: 'Mumbai' },
    { name: 'Ananya Iyer', email: 'ananya.iyer@example.com', phone: '+91 98765 43210', pan: 'ARQPI5544J', aadhaar: '5678-9012-3456', city: 'Chennai' }
  ];

  for (const c of customers) {
    await prisma.$executeRawUnsafe(`
      INSERT INTO customer_accounts (full_name, email, phone_number, pan_number, aadhaar_number, city)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO UPDATE 
      SET full_name = EXCLUDED.full_name, phone_number = EXCLUDED.phone_number;
    `, c.name, c.email, c.phone, c.pan, c.aadhaar, c.city);
  }

  const count = await prisma.$queryRawUnsafe('SELECT COUNT(*)::int as count FROM customer_accounts;');
  console.log('[+] customer_accounts updated with total records:', count[0].count);
}

main().catch(console.error).finally(() => prisma.$disconnect());
