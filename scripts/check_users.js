const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const users = await prisma.user.findMany({
    select: { id: true, email: true },
  });
  console.log("Users in DB:", users);

  const apps = await prisma.application.findMany({
    select: { userId: true },
    distinct: ['userId'],
  });
  console.log("Unique userIds in Applications:", apps);

  const accounts = await prisma.account.findMany({
    select: { userId: true, providerAccountId: true }
  });
  console.log("Accounts:", accounts);
}

check().catch(console.error).finally(() => prisma.$disconnect());
