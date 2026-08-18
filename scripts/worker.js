require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const nodemailer = require('nodemailer');
const { google } = require('googleapis');
const fs = require('fs');

const prisma = new PrismaClient();

async function runWorker() {
  console.log("🚀 Starting JobFlow Live Email Worker (Gmail REST API)...");
  
  while (true) {
    try {
      const pendingApps = await prisma.application.findMany({
        where: { 
          status: 'Queued',
          scheduledAt: { lte: new Date() }
        },
        take: 1
      });

      for (const app of pendingApps) {
        console.log(`\n[WORKER] Processing application ${app.id} for ${app.companyName}`);
        
        try {
          const settings = await prisma.settings.findUnique({ where: { userId: app.userId } });
          const template = await prisma.template.findFirst({ where: { userId: app.userId, type: 'INITIAL_EMAIL' } });
          const account = await prisma.account.findFirst({ where: { userId: app.userId, provider: 'google' }, include: { user: true } });

          if (!account || !account.access_token) throw new Error("Google OAuth account or access token not found.");
          if (!template) throw new Error("Initial Email Template not found.");
          if (!settings) throw new Error("Settings not found.");

          const subject = template.subject
            .replace(/{company}/g, app.companyName || '')
            .replace(/{jobTitle}/g, app.jobTitle || '');
            
          const body = template.body
            .replace(/{company}/g, app.companyName || '')
            .replace(/{jobTitle}/g, app.jobTitle || '');

          const mailOptions = {
            from: account.user.email,
            to: app.emailAddress,
            subject: subject,
            text: body,
          };

          if (settings.resumePath && fs.existsSync(settings.resumePath)) {
            mailOptions.attachments = [
              {
                filename: settings.resumeName || 'Resume.pdf',
                path: settings.resumePath
              }
            ];
          }

          // Use Nodemailer purely to compile the MIME message
          const transporter = nodemailer.createTransport({
            streamTransport: true,
            buffer: true
          });
          
          const info = await transporter.sendMail(mailOptions);
          const rawMessage = info.message
            .toString("base64")
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/, "");

          // Send via Google REST API
          const oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET
          );
          oauth2Client.setCredentials({
            access_token: account.access_token,
            refresh_token: account.refresh_token,
          });

          const gmail = google.gmail({ version: "v1", auth: oauth2Client });
          
          console.log(`[WORKER] Sending live email via Gmail REST API to ${app.emailAddress}...`);
          const res = await gmail.users.messages.send({
            userId: "me",
            requestBody: {
              raw: rawMessage
            }
          });
          
          console.log(`[WORKER] Success! Message ID: ${res.data.id}`);

          await prisma.application.update({
            where: { id: app.id },
            data: { 
              status: 'Sent', 
              sentDate: new Date(),
              messageId: res.data.id,
              threadId: res.data.threadId
            }
          });
          
          await prisma.emailEvent.create({
            data: {
              applicationId: app.id,
              status: 'SENT',
              messageId: res.data.id
            }
          });

          const delay = (settings.delaySeconds || 30) * 1000;
          console.log(`[WORKER] Waiting ${delay/1000} seconds before next email...`);
          await new Promise(resolve => setTimeout(resolve, delay));

        } catch (innerError) {
          console.error(`[WORKER] Failed to send to ${app.emailAddress}:`, innerError.message);
          await prisma.application.update({
            where: { id: app.id },
            data: { 
              status: 'Failed', 
              errorMessage: innerError.message 
            }
          });
        }
      }

    } catch (e) {
      console.error("[WORKER] Global Error:", e);
    }

    // Run reply scanner every loop (it only scans if there are pending replies)
    try {
      await scanReplies();
    } catch (scanErr) {
      console.error("[WORKER] Reply Scanner Error:", scanErr);
    }

    // Short tick if idle
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
}

async function scanReplies() {
  const pendingReplies = await prisma.application.findMany({
    where: {
      status: { in: ['Sent', 'FollowUp'] },
      threadId: { not: null }
    },
    include: {
      user: { include: { accounts: { where: { provider: 'google' } } } }
    }
  });

  if (pendingReplies.length === 0) return;

  for (const app of pendingReplies) {
    const account = app.user.accounts[0];
    if (!account || !account.access_token) continue;

    const oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
    oauth2Client.setCredentials({ access_token: account.access_token, refresh_token: account.refresh_token });
    const gmail = google.gmail({ version: "v1", auth: oauth2Client });

    try {
      const thread = await gmail.users.threads.get({ userId: 'me', id: app.threadId });
      const messages = thread.data.messages;

      if (messages && messages.length > 1) {
        const hasReply = messages.some(msg => {
          const headers = msg.payload?.headers;
          const fromHeader = headers?.find(h => h.name?.toLowerCase() === 'from');
          return fromHeader && !fromHeader.value?.includes(app.user.email);
        });

        if (hasReply) {
          console.log(`[WORKER] 🔔 Reply detected for application ${app.id} (${app.companyName})!`);
          await prisma.application.update({
            where: { id: app.id },
            data: {
              status: 'Replied',
              repliedAt: new Date(),
              nextFollowUpAt: null 
            }
          });

          await prisma.emailEvent.create({
            data: { applicationId: app.id, status: 'REPLIED' }
          });
        }
      }
    } catch (e) {
      if (e.message.includes('insufficient authentication scopes')) {
        // Silently skip if user hasn't granted readonly scope yet
      } else {
        console.error(`[WORKER] Failed to scan thread ${app.threadId}:`, e.message);
      }
    }
  }
}

runWorker()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
