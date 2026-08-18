import { prisma } from "@/lib/auth"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { TemplatesClient } from "./client"

export const dynamic = "force-dynamic"

export default async function TemplatesPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/")

  // Ensure settings exist
  let settings = await prisma.settings.findUnique({
    where: { userId: session.user.id }
  })
  if (!settings) {
    settings = await prisma.settings.create({
      data: { userId: session.user.id }
    })
  }

  let templates = await prisma.template.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' }
  })

  // Auto-generate default templates if none exist
  if (templates.length === 0) {
    await prisma.template.createMany({
      data: [
        {
          userId: session.user.id,
          name: "Initial Outreach (Default)",
          type: "INITIAL_EMAIL",
          subject: "Application for {jobTitle} - {company}",
          body: "Hi Team,\n\nI am writing to express my interest in the {jobTitle} position at {company}.\n\nPlease find my resume attached for your review. I look forward to hearing from you.\n\nBest regards,"
        },
        {
          userId: session.user.id,
          name: "Polite Follow-up (Default)",
          type: "FOLLOW_UP",
          subject: "Re: Application for {jobTitle} - {company}",
          body: "Hi Team,\n\nI am following up on my previous email regarding the {jobTitle} position at {company}.\n\nPlease let me know if you need any additional information from my side.\n\nBest regards,"
        }
      ]
    })
    
    templates = await prisma.template.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    })
  }

  return <TemplatesClient templates={templates} settings={settings} />
}
