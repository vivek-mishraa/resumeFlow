require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { google } = require('googleapis');

const prisma = new PrismaClient();

async function backfill() {
  console.log("Starting backfill for missing threadIds...");
  
  const sentApps = await prisma.application.findMany({
    where: { 
      status: 'Sent',
      messageId: { not: null },
      threadId: null
    },
    include: {
      user: { include: { accounts: { where: { provider: 'google' } } } }
    }
  });

  console.log(`Found ${sentApps.length} applications missing threadId.`);

  for (const app of sentApps) {
    try {
      const account = app.user.accounts[0];
      if (!account || !account.access_token) {
        console.log(`Skipping ${app.id} - no oauth account`);
        continue;
      }

      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET
      );
      oauth2Client.setCredentials({
        access_token: account.access_token,
        refresh_token: account.refresh_token,
      });

      const gmail = google.gmail({ version: "v1", auth: oauth2Client });
      
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id: app.messageId
      });

      if (msg.data && msg.data.threadId) {
        await prisma.application.update({
          where: { id: app.id },
          data: { threadId: msg.data.threadId }
        });
        console.log(`Updated ${app.id} with threadId: ${msg.data.threadId}`);
      }
    } catch (e) {
      console.error(`Failed to backfill ${app.id}:`, e.message);
    }
  }
}

backfill()
  .catch(console.error)
  .finally(async () => await prisma.$disconnect());
