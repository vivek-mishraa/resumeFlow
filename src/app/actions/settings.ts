"use server"

import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function saveSettings(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error("Unauthorized")

  const emailSubject = formData.get("emailSubject") as string
  const emailBody = formData.get("emailBody") as string
  const dailyLimit = parseInt(formData.get("dailyLimit") as string) || 50
  const delaySeconds = parseInt(formData.get("delaySeconds") as string) || 5

  await prisma.settings.upsert({
    where: { userId: session.user.id },
    update: {
      emailSubject,
      emailBody,
      dailyLimit,
      delaySeconds
    },
    create: {
      userId: session.user.id,
      emailSubject,
      emailBody,
      dailyLimit,
      delaySeconds
    }
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}
