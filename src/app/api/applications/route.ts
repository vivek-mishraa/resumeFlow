import { NextResponse } from 'next/server';
import { requireTenant } from '@/lib/tenant';
import { prisma } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const { user, error } = await requireTenant(req);
    if (error) return error;

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const skip = (page - 1) * limit;
    const status = searchParams.get('status');

    const where = {
      userId: user!.id,
      ...(status ? { status } : {})
    };

    const applications = await prisma.application.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { campaign: true, template: true }
    });

    const total = await prisma.application.count({ where });

    return NextResponse.json({
      success: true,
      data: applications,
      meta: { total, page, limit }
    });
  } catch (error) {
    console.error('Applications GET Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
