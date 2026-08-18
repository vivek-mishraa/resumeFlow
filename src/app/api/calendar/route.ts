import { NextResponse } from 'next/server';
import { requireTenant } from '@/lib/tenant';
import { prisma } from '@/lib/auth';
import { google } from 'googleapis';

export async function POST(req: Request) {
  try {
    const { user, error } = await requireTenant(req);
    if (error) return error;

    const { applicationId, scheduledAt } = await req.json();

    const dbUser = await prisma.user.findUnique({
      where: { id: user!.id },
      include: { accounts: { where: { provider: 'google' } } }
    });

    const account = dbUser?.accounts[0];
    if (!account || !account.access_token) {
      return NextResponse.json({ success: false, error: 'Google Calendar not linked' }, { status: 400 });
    }

    const application = await prisma.application.findUnique({ where: { id: applicationId } });
    if (!application) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
    oauth2Client.setCredentials({ access_token: account.access_token, refresh_token: account.refresh_token });
    
    const calendar = google.calendar({ version: "v3", auth: oauth2Client });
    
    const startTime = new Date(scheduledAt);
    const endTime = new Date(startTime.getTime() + 30 * 60000); // 30 min duration

    const event = {
      summary: `Job Application: ${application.companyName}`,
      description: `Sending application for ${application.jobTitle || 'position'} to ${application.emailAddress}`,
      start: { dateTime: startTime.toISOString() },
      end: { dateTime: endTime.toISOString() },
    };

    const res = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
    });

    return NextResponse.json({ success: true, eventId: res.data.id });
  } catch (error) {
    console.error('Calendar Sync Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
