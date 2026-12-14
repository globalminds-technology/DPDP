const { PrismaClient } = require('../web/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const connectors = await prisma.connectorInstance.findMany({
    include: {
      organization: { select: { name: true, slug: true } },
      jobs: { orderBy: { createdAt: 'desc' }, take: 5 }
    }
  });

  console.log(`Found ${connectors.length} connector instance(s):`);
  for (const c of connectors) {
    console.log(`- [${c.organization.name}] "${c.name}" (v${c.version}) | Status: ${c.status} | Last seen: ${c.lastSeenAt}`);
    console.log(`  Machine Token: ${c.tokenSecret ? c.tokenSecret.slice(0, 15) + '...' : 'none'}`);
    console.log(`  Jobs: ${c.jobs.length} recent`);
    for (const j of c.jobs) {
      console.log(`    * Job ${j.id.slice(0, 8)} [${j.jobType}]: ${j.status} (by ${j.requestedBy})`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
