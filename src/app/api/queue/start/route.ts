import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/auth"

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

    const { mode, scheduledAt, applicationIds } = await req.json()
    const targetDate = mode === 'scheduled' ? new Date(scheduledAt) : new Date()

    const whereClause: any = { 
      userId: session.user.id,
      status: 'Pending'
    }

    if (applicationIds && Array.isArray(applicationIds) && applicationIds.length > 0) {
      whereClause.id = { in: applicationIds }
    }

    const result = await prisma.application.updateMany({
      where: whereClause,
      data: {
        scheduledAt: targetDate,
        status: 'Queued'
      }
    })

    return NextResponse.json({ success: true, count: result.count })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
