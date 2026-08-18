const {PrismaClient} = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const account = await prisma.account.findFirst({
    where: {user: {email: 'vivekmishra1322@gmail.com'}}
  });
  console.log("Account:", account);
  if (account) {
    console.log("Access Token exists?", !!account.access_token);
    console.log("Refresh Token exists?", !!account.refresh_token);
    console.log("Expires At:", account.expires_at ? new Date(account.expires_at * 1000) : null);
  }
}

check().finally(()=>prisma.$disconnect());
