const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.userIdentity.findMany({
    include: { memberships: { include: { organization: true } } }
  });
  console.log('Users:', JSON.stringify(users.map(u => ({
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    memberships: u.memberships.map(m => ({ orgName: m.organization.name, orgId: m.organizationId, role: m.role }))
  })), null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
