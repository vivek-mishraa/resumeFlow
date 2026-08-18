import { NextResponse } from 'next/server';
import { prisma } from '@/lib/auth';
import { processJob } from '@/lib/worker';

// This endpoint should be protected by a cron secret in production
const CRON_SECRET = process.env.CRON_SECRET || 'local_cron_secret';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || authHeader !== `Bearer ${CRON_SECRET}`) {
      // In local dev, we might bypass this, but it's good practice
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
    }

    // Find all pending jobs that are due
    const now = new Date();
    const pendingJobs = await prisma.scheduledJob.findMany({
      where: {
        status: 'PENDING',
        scheduledAt: { lte: now },
      },
      orderBy: { scheduledAt: 'asc' },
      take: 50 // process in batches
    });

    if (pendingJobs.length === 0) {
      return NextResponse.json({ success: true, processed: 0, message: 'No jobs due' });
    }

    const results = [];
    for (const job of pendingJobs) {
      // Optional: Set to processing to avoid double execution in parallel triggers
      await prisma.scheduledJob.update({
        where: { id: job.id },
        data: { status: 'PROCESSING' }
      });

      const result = await processJob(job);
      results.push({ id: job.id, ...result });
    }

    return NextResponse.json({ success: true, processed: pendingJobs.length, results });
  } catch (error: any) {
    console.error('Cron Process Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
