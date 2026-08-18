import { prisma } from "@/lib/auth"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ApplicationsClient } from "./client"

export const dynamic = "force-dynamic"

export default async function ApplicationsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/")

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' }
  })

  return <ApplicationsClient applications={applications} />
}
