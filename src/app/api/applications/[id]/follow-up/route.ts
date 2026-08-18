import { NextResponse } from 'next/server';
import { requireTenant } from '@/lib/tenant';
import { prisma } from '@/lib/auth';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireTenant(req);
    if (error) return error;

    const { scheduledAt, templateId } = await req.json();

    const application = await prisma.application.findUnique({
      where: { id: params.id }
    });

    if (!application || application.userId !== user!.id) {
      return NextResponse.json({ success: false, error: 'Application not found' }, { status: 404 });
    }

    if (application.status === 'Replied' || application.status === 'Bounced') {
      return NextResponse.json({ success: false, error: 'Cannot follow up on replied or bounced applications' }, { status: 400 });
    }

    // Update application next follow up
    await prisma.application.update({
      where: { id: application.id },
      data: {
        nextFollowUpAt: new Date(scheduledAt)
      }
    });

    // Create the background job for follow up
    const job = await prisma.scheduledJob.create({
      data: {
        userId: user!.id,
        applicationId: application.id,
        type: 'FOLLOW_UP',
        scheduledAt: new Date(scheduledAt),
      }
    });

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    console.error('Application Follow-up Schedule Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
