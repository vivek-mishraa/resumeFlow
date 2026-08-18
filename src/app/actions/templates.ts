"use server"

import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function saveTemplatesAndSettings(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error("Unauthorized")

  const initialId = formData.get("initialId") as string
  const initialSubject = formData.get("initialSubject") as string
  const initialBody = formData.get("initialBody") as string

  const followupId = formData.get("followupId") as string
  const followupSubject = formData.get("followupSubject") as string
  const followupBody = formData.get("followupBody") as string

  const dailyLimit = parseInt(formData.get("dailyLimit") as string) || 100
  const delaySeconds = parseInt(formData.get("delaySeconds") as string) || 30

  // Update initial template
  if (initialId) {
    await prisma.template.update({
      where: { id: initialId, userId: session.user.id },
      data: { subject: initialSubject, body: initialBody }
    })
  }

  // Update follow-up template
  if (followupId) {
    await prisma.template.update({
      where: { id: followupId, userId: session.user.id },
      data: { subject: followupSubject, body: followupBody }
    })
  }

  // Update settings
  await prisma.settings.upsert({
    where: { userId: session.user.id },
    create: {
      userId: session.user.id,
      dailyLimit,
      delaySeconds
    },
    update: {
      dailyLimit,
      delaySeconds
    }
  })

  revalidatePath("/dashboard/templates")
  return { success: true }
}
