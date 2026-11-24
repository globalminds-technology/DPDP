const { PrismaClient } = require('./web/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const orgs = await prisma.organization.findMany();
  console.log('Orgs:', orgs.map(o => ({ id: o.id, name: o.name, slug: o.slug })));
  
  const conns = await prisma.connectorInstance.findMany();
  console.log('Connectors:', conns.map(c => ({ id: c.id, name: c.name, orgId: c.organizationId, status: c.status })));
  
  const user = await prisma.userIdentity.findFirst({
    where: { email: 'vikram.mehta@acme.com' },
    include: { memberships: true }
  });
  console.log('Vikram:', user ? { id: user.id, email: user.email, memberships: user.memberships } : 'Not found');
}

main().catch(console.error).finally(() => prisma.$disconnect());
