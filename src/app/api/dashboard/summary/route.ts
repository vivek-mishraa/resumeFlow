import { NextResponse } from 'next/server';
import { requireTenant } from '@/lib/tenant';
import { prisma } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const { user, error } = await requireTenant(req);
    if (error) return error;

    const [
      totalApplications,
      sentApplications,
      repliedApplications,
      failedApplications,
      followUpsDue,
      scheduledJobs
    ] = await Promise.all([
      prisma.application.count({ where: { userId: user!.id } }),
      prisma.application.count({ where: { userId: user!.id, status: 'Sent' } }),
      prisma.application.count({ where: { userId: user!.id, status: 'Replied' } }),
      prisma.application.count({ where: { userId: user!.id, status: 'Failed' } }),
      prisma.application.count({ where: { userId: user!.id, nextFollowUpAt: { lte: new Date() }, status: 'Sent' } }),
      prisma.scheduledJob.count({ where: { userId: user!.id, status: 'PENDING' } })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        totalApplications,
        sentApplications,
        repliedApplications,
        failedApplications,
        followUpsDue,
        scheduledJobs
      }
    });
  } catch (error) {
    console.error('Dashboard Summary Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
