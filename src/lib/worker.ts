import { prisma } from '@/lib/auth';
import { google } from 'googleapis';
import nodemailer from 'nodemailer';

export async function processJob(job: any) {
  try {
    // 1. Idempotency Check
    const currentJob = await prisma.scheduledJob.findUnique({ where: { id: job.id } });
    if (!currentJob || currentJob.status !== 'PENDING') {
      return { success: false, reason: 'Job already processed or not pending' };
    }

    // 2. Fetch User & Application
    const user = await prisma.user.findUnique({
      where: { id: job.userId },
      include: { settings: true, accounts: { where: { provider: 'google' } } }
    });
    const application = await prisma.application.findUnique({
      where: { id: job.applicationId },
      include: { contact: true, template: true, campaign: true }
    });

    if (!user || !application || !user.settings || user.accounts.length === 0) {
      await markJobFailed(job.id, 'Missing user, application, or Google account');
      return { success: false, reason: 'Prerequisites missing' };
    }

    const account = user.accounts[0];
    if (!account.access_token || !account.refresh_token) {
      await markJobFailed(job.id, 'Google account not linked properly');
      return { success: false, reason: 'Google auth missing' };
    }

    // 3. Check Daily Limits
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const sentToday = await prisma.emailEvent.count({
      where: {
        application: { userId: user.id },
        status: 'SENT',
        createdAt: { gte: startOfDay }
      }
    });

    if (sentToday >= user.settings.dailyLimit) {
      // Reschedule for next day? For now, we'll just skip and it will be picked up tomorrow
      // Or we can update the scheduledAt to tomorrow
      const tomorrow = new Date();
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      tomorrow.setUTCHours(8, 0, 0, 0); // 8 AM next day
      
      await prisma.scheduledJob.update({
        where: { id: job.id },
        data: { scheduledAt: tomorrow, errorMessage: 'Daily limit reached, rescheduled' }
      });
      return { success: false, reason: 'Daily limit reached' };
    }

    // 4. Determine Email Content
    let subject = "Application Update";
    let bodyText = "Please see my application.";
    let bodyHtml = "<p>Please see my application.</p>";
    let templateName = "Default";

    if (application.templateId) {
      const tpl = await prisma.template.findUnique({ where: { id: application.templateId } });
      if (tpl) {
        subject = tpl.subject;
        bodyText = tpl.body;
        bodyHtml = tpl.body; // In a real scenario, use a markdown/HTML parser
        templateName = tpl.name;
      }
    } else {
      subject = user.settings.emailSubject;
      bodyText = user.settings.emailBody;
      bodyHtml = user.settings.emailBody;
    }

    // Template replacement
    const replacements = {
      "{company}": application.companyName,
      "{location}": application.location || "",
      "{website}": application.website || "",
      "{email}": application.emailAddress,
      "{name}": application.recipientName || "Hiring Manager",
      "{jobTitle}": application.jobTitle || "the position"
    };

    for (const [key, val] of Object.entries(replacements)) {
      subject = subject.split(key).join(val);
      bodyText = bodyText.split(key).join(val);
      bodyHtml = bodyHtml.split(key).join(val);
    }

    // 5. Build Email
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    oauth2Client.setCredentials({
      access_token: account.access_token,
      refresh_token: account.refresh_token,
    });

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });
    
    const mailOptions: any = {
      from: user.email!,
      to: application.emailAddress,
      subject: subject,
      text: bodyText,
      html: bodyHtml,
    };

    // Attach resume if applicable
    if (application.resumeId) {
      const resume = await prisma.resume.findUnique({ where: { id: application.resumeId } });
      if (resume && resume.storagePath) {
         // Logic to download from storage (or read from local for now)
         mailOptions.attachments = [
          {
            filename: resume.fileName,
            path: resume.storagePath // Assumes local path for now due to local dev
          }
        ];
      }
    }

    // 6. Send Email
    let sendResult;
    let errorMessage = null;
    try {
      const transporter = nodemailer.createTransport({
        streamTransport: true,
        buffer: true
      });
      
      const info = await transporter.sendMail(mailOptions);
      const rawMessage = (info.message as Buffer)
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      const res = await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw: rawMessage }
      });
      
      sendResult = res.data;
    } catch (e: any) {
      errorMessage = e.message || "Unknown error";
    }

    if (errorMessage) {
      await markJobFailed(job.id, errorMessage);
      return { success: false, reason: errorMessage };
    }

    // 7. Success state updates
    await prisma.scheduledJob.update({
      where: { id: job.id },
      data: {
        status: 'COMPLETED',
        executedAt: new Date(),
        attempts: { increment: 1 }
      }
    });

    await prisma.application.update({
      where: { id: application.id },
      data: {
        status: job.type === 'FOLLOW_UP' ? 'FollowUp' : 'Sent',
        sentDate: new Date(),
        messageId: sendResult?.id,
        threadId: sendResult?.threadId
      }
    });

    await prisma.emailEvent.create({
      data: {
        applicationId: application.id,
        status: 'SENT',
        messageId: sendResult?.id,
        metadata: JSON.stringify({ template: templateName, type: job.type })
      }
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'EMAIL_SENT',
        metadata: JSON.stringify({ applicationId: application.id, type: job.type, messageId: sendResult?.id })
      }
    });

    return { success: true, messageId: sendResult?.id };

  } catch (error: any) {
    console.error(`Worker error for job ${job.id}:`, error);
    await markJobFailed(job.id, error.message || 'Internal Error');
    return { success: false, reason: 'Internal Error' };
  }
}

async function markJobFailed(jobId: string, errorMsg: string) {
  const job = await prisma.scheduledJob.findUnique({ where: { id: jobId } });
  if (!job) return;

  const newAttempts = job.attempts + 1;
  const status = newAttempts >= job.maxAttempts ? 'FAILED' : 'PENDING';
  
  await prisma.scheduledJob.update({
    where: { id: jobId },
    data: {
      status,
      attempts: newAttempts,
      errorMessage: errorMsg
    }
  });

  if (status === 'FAILED') {
    await prisma.application.update({
      where: { id: job.applicationId },
      data: { status: 'Failed', errorMessage: errorMsg }
    });
  }
}
