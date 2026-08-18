"use server"

import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function createCampaign(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error("Unauthorized")

  const name = formData.get("name") as string
  const status = formData.get("status") as string

  await prisma.campaign.create({
    data: {
      userId: session.user.id,
      name,
      status
    }
  })

  revalidatePath("/dashboard/campaigns")
  return { success: true }
}
