const { PrismaClient } = require('../web/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const res = await prisma.$queryRawUnsafe(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);
    console.log("Existing tables in PostgreSQL:", res.map(r => r.table_name));
  } catch (err) {
    console.error("Error checking tables:", err);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
