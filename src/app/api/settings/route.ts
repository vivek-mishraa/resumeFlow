import { NextResponse } from 'next/server';
import { requireTenant } from '@/lib/tenant';
import { prisma } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const { user, error } = await requireTenant(req);
    if (error) return error;

    const settings = await prisma.settings.findUnique({
      where: { userId: user!.id }
    });

    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { user, error } = await requireTenant(req);
    if (error) return error;

    const body = await req.json();

    const updated = await prisma.settings.upsert({
      where: { userId: user!.id },
      update: {
        emailSubject: body.emailSubject,
        emailBody: body.emailBody,
        dailyLimit: body.dailyLimit,
      },
      create: {
        userId: user!.id,
        emailSubject: body.emailSubject,
        emailBody: body.emailBody,
        dailyLimit: body.dailyLimit,
      }
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
