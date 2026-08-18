import { NextResponse } from 'next/server';
import { requireTenant } from '@/lib/tenant';
import { prisma } from '@/lib/auth';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireTenant(req);
    if (error) return error;

    const { scheduledAt, templateId, resumeId } = await req.json();

    const application = await prisma.application.findUnique({
      where: { id: params.id }
    });

    if (!application || application.userId !== user!.id) {
      return NextResponse.json({ success: false, error: 'Application not found' }, { status: 404 });
    }

    // Update application with chosen template and resume
    await prisma.application.update({
      where: { id: application.id },
      data: {
        templateId: templateId || application.templateId,
        resumeId: resumeId || application.resumeId,
        status: 'Scheduled',
        scheduledAt: new Date(scheduledAt)
      }
    });

    // Create the background job
    const job = await prisma.scheduledJob.create({
      data: {
        userId: user!.id,
        applicationId: application.id,
        type: 'INITIAL_EMAIL',
        scheduledAt: new Date(scheduledAt),
      }
    });

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    console.error('Application Schedule Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
