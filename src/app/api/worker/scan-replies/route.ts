import { NextResponse } from 'next/server';
import { prisma } from '@/lib/auth';
import { google } from 'googleapis';

const CRON_SECRET = process.env.CRON_SECRET || 'local_cron_secret';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || authHeader !== `Bearer ${CRON_SECRET}`) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
    }

    // Find applications that were sent but not yet replied or bounced
    const pendingReplies = await prisma.application.findMany({
      where: {
        status: { in: ['Sent', 'FollowUp'] },
        threadId: { not: null }
      },
      include: {
        user: { include: { accounts: { where: { provider: 'google' } } } }
      }
    });

    let detectedCount = 0;

    for (const app of pendingReplies) {
      const account = app.user.accounts[0];
      if (!account || !account.access_token) continue;

      const oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
      oauth2Client.setCredentials({ access_token: account.access_token, refresh_token: account.refresh_token });
      const gmail = google.gmail({ version: "v1", auth: oauth2Client });

      try {
        // Fetch the thread
        const thread = await gmail.users.threads.get({ userId: 'me', id: app.threadId! });
        const messages = thread.data.messages;

        if (messages && messages.length > 1) {
          // Check if any message is NOT from the user
          const hasReply = messages.some(msg => {
            const headers = msg.payload?.headers;
            const fromHeader = headers?.find(h => h.name?.toLowerCase() === 'from');
            // If the sender is not the user's email, it's a reply
            return fromHeader && !fromHeader.value?.includes(app.user.email!);
          });

          if (hasReply) {
            await prisma.application.update({
              where: { id: app.id },
              data: {
                status: 'Replied',
                repliedAt: new Date(),
                nextFollowUpAt: null // Cancel follow ups
              }
            });

            // Cancel scheduled follow-up jobs
            await prisma.scheduledJob.updateMany({
              where: { applicationId: app.id, type: 'FOLLOW_UP', status: 'PENDING' },
              data: { status: 'COMPLETED', errorMessage: 'Cancelled due to reply' }
            });

            await prisma.emailEvent.create({
              data: { applicationId: app.id, status: 'REPLIED' }
            });

            detectedCount++;
          }
        }
      } catch (e) {
        console.error(`Failed to scan thread ${app.threadId}:`, e);
      }
    }

    return NextResponse.json({ success: true, detected: detectedCount });
  } catch (error) {
    console.error('Scan Replies Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
