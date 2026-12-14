const { PrismaClient } = require('../web/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const orgs = await prisma.organization.findMany({
    include: {
      memberships: {
        include: { user: true }
      }
    }
  });

  for (const org of orgs) {
    console.log(`\n=== Organization: ${org.name} (${org.slug}) ===`);
    console.log('Settings:', org.settings);
    console.log('Members:');
    for (const m of org.memberships) {
      console.log(`  - ${m.user.displayName} <${m.user.email}> [Role: ${m.role}]`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
