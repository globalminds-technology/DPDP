const { Pool } = require('../connector/node_modules/pg');

const connectionString = "postgresql://neondb_owner:npg_e5JbUQDVkPu6@ep-super-band-biavel30-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";

async function main() {
  console.log("Connecting to user's Neon PostgreSQL database...");
  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  console.log("[+] Successfully connected to Neon PostgreSQL!");

  console.log("Creating customer_accounts table if not exists...");
  await client.query(`
    CREATE TABLE IF NOT EXISTS customer_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      phone_number VARCHAR(50),
      pan_number VARCHAR(20),
      aadhaar_number VARCHAR(20),
      city VARCHAR(100) DEFAULT 'Chennai',
      account_status VARCHAR(50) DEFAULT 'ACTIVE',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);

  console.log("Seeding citizen records into customer_accounts...");
  const customers = [
    { name: 'jebin', email: 'jebin.123@gmail.com', phone: '+91 98450 99887', pan: 'JBPNM1122K', aadhaar: '9876-5432-1098', city: 'Chennai' },
    { name: 'balaji', email: 'balajiesakkiappan2003@gmail.com', phone: '+91 97411 11223', pan: 'BLJPS3344J', aadhaar: '8765-4321-2109', city: 'Madurai' },
    { name: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '+91 98765 43210', pan: 'ABCDE1234F', aadhaar: '3456-7890-1234', city: 'Bengaluru' },
    { name: 'Ananya Iyer', email: 'ananya.iyer@example.com', phone: '+91 98765 43210', pan: 'ARQPI5544J', aadhaar: '5678-9012-3456', city: 'Chennai' }
  ];

  for (const c of customers) {
    await client.query(`
      INSERT INTO customer_accounts (full_name, email, phone_number, pan_number, aadhaar_number, city)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO UPDATE 
      SET full_name = EXCLUDED.full_name, phone_number = EXCLUDED.phone_number;
    `, [c.name, c.email, c.phone, c.pan, c.aadhaar, c.city]);
  }

  const res = await client.query('SELECT count(*)::int as count FROM customer_accounts;');
  console.log(`[+] SUCCESS! customer_accounts table ready in Neon with ${res.rows[0].count} citizen records!`);

  client.release();
  await pool.end();
}

main().catch(err => {
  console.error("[-] Error connecting to Neon:", err.message);
  process.exit(1);
});
