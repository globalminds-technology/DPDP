const { PrismaClient } = require('../web/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Setting up live customer_accounts database table...");

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS customer_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      phone_number VARCHAR(50),
      pan_number VARCHAR(20),
      aadhaar_number VARCHAR(20),
      city VARCHAR(100) DEFAULT 'Bengaluru',
      account_status VARCHAR(50) DEFAULT 'ACTIVE',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  console.log("Seeding customer records...");

  const customers = [
    { name: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '+91 98765 43210', pan: 'ABCDE1234F', aadhaar: '3456-7890-1234', city: 'Bengaluru' },
    { name: 'Rahul Sharma', email: 'rahul.sharma@gmail.com', phone: '+91 98450 11223', pan: 'BKGPS8899K', aadhaar: '4567-8901-2345', city: 'Mumbai' },
    { name: 'Ananya Iyer', email: 'ananya.iyer@gmail.com', phone: '+91 97411 99887', pan: 'ARQPI5544J', aadhaar: '5678-9012-3456', city: 'Chennai' },
    { name: 'Vikram Malhotra', email: 'vikram.m@outlook.com', phone: '+91 91234 56780', pan: 'CDXPM9911Z', aadhaar: '6789-0123-4567', city: 'Delhi' },
    { name: 'Sneha Patel', email: 'sneha.patel@yahoo.com', phone: '+91 98980 44556', pan: 'EFTPS7722M', aadhaar: '7890-1234-5678', city: 'Ahmedabad' }
  ];

  for (const c of customers) {
    await prisma.$executeRawUnsafe(`
      INSERT INTO customer_accounts (full_name, email, phone_number, pan_number, aadhaar_number, city)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO UPDATE 
      SET full_name = EXCLUDED.full_name, phone_number = EXCLUDED.phone_number;
    `, c.name, c.email, c.phone, c.pan, c.aadhaar, c.city);
  }

  const count = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int as count FROM customer_accounts`);
  console.log(`[+] customer_accounts ready with ${count[0].count} records!`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
