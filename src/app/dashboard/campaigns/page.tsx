import { prisma } from "@/lib/auth"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { CampaignsClient } from "./client"

export const dynamic = "force-dynamic"

export default async function CampaignsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/")

  const campaigns = await prisma.campaign.findMany({
    where: { userId: session.user.id },
    include: {
      _count: {
        select: { applications: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return <CampaignsClient campaigns={campaigns} />
}
