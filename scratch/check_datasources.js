const { PrismaClient } = require('../web/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const orgs = await prisma.organization.findMany({
    include: {
      dataSources: true,
      connectorInstances: true,
      inventoryItems: true
    }
  });

  console.log(`=== Organizations and their Data Sources ===`);
  for (const o of orgs) {
    console.log(`\n[${o.name} (${o.slug})]`);
    console.log(`- Data Sources (${o.dataSources.length}):`);
    for (const ds of o.dataSources) {
      console.log(`   * ${ds.name} [Type: ${ds.sourceType}] (Hosting: ${ds.hostingEnvironment})`);
    }
    console.log(`- Connectors (${o.connectorInstances.length}):`);
    for (const c of o.connectorInstances) {
      console.log(`   * ${c.name} [Status: ${c.status}] (Last Seen: ${c.lastSeenAt})`);
    }
    console.log(`- Inventory Items: ${o.inventoryItems.length}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
