"use server"

import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import nodemailer from "nodemailer"
import { google } from "googleapis"

export async function sendNow(applicationId: string) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error("Unauthorized")

  // Verify ownership
  const app = await prisma.application.findUnique({
    where: { id: applicationId }
  })

  if (!app || app.userId !== session.user.id) {
    throw new Error("Application not found")
  }

  // Update status to Queued and set scheduledAt to now
  await prisma.application.update({
    where: { id: applicationId },
    data: {
      status: "Queued",
      scheduledAt: new Date()
    }
  })

  revalidatePath("/dashboard/applications")
  return { success: true }
}

export async function clearApplications() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error("Unauthorized")

  await prisma.application.deleteMany({
    where: { userId: session.user.id }
  })

  revalidatePath("/dashboard/applications")
  return { success: true }
}

export async function sendFollowUpNow(applicationId: string) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error("Unauthorized")

  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      user: { include: { accounts: { where: { provider: 'google' } } } }
    }
  })

  if (!app || app.userId !== session.user.id) {
    throw new Error("Application not found")
  }

  if (app.status !== 'Sent' && app.status !== 'Replied') {
    throw new Error("Can only follow up on sent applications")
  }

  const template = await prisma.template.findFirst({
    where: { userId: app.userId, type: 'FOLLOW_UP' }
  })

  if (!template) {
    throw new Error("Follow-up template not configured")
  }

  const account = app.user.accounts[0]
  if (!account || !account.access_token) {
    throw new Error("Google OAuth account not found")
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  oauth2Client.setCredentials({
    access_token: account.access_token,
    refresh_token: account.refresh_token,
  })

  const gmail = google.gmail({ version: "v1", auth: oauth2Client })

  // Fetch original email subject and Message-ID to guarantee perfect threading
  let finalSubject = template.subject
    .replace(/{company}/g, app.companyName || '')
    .replace(/{jobTitle}/g, app.jobTitle || '')
    
  let rfcMessageId: string | undefined = undefined

  if (app.messageId) {
    try {
      const originalMsg = await gmail.users.messages.get({
        userId: 'me',
        id: app.messageId,
        format: 'metadata',
        metadataHeaders: ['Subject', 'Message-ID']
      })
      const headers = originalMsg.data.payload?.headers
      if (headers) {
        const origSubj = headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value
        if (origSubj) {
          finalSubject = origSubj.toLowerCase().startsWith('re:') ? origSubj : `Re: ${origSubj}`
        }
        
        const rfcMsgIdHeader = headers.find((h: any) => h.name.toLowerCase() === 'message-id')?.value
        if (rfcMsgIdHeader) {
          rfcMessageId = rfcMsgIdHeader
        }
      }
    } catch (e) {
      console.error("Could not fetch original headers for threading", e)
    }
  }

  const body = template.body
    .replace(/{company}/g, app.companyName || '')
    .replace(/{jobTitle}/g, app.jobTitle || '')

  const mailOptions = {
    from: app.user.email,
    to: app.emailAddress,
    subject: finalSubject,
    text: body,
    inReplyTo: rfcMessageId || undefined,
    references: rfcMessageId || undefined
  }

  const transporter = nodemailer.createTransport({
    streamTransport: true,
    buffer: true
  })
  
  const info = await transporter.sendMail(mailOptions)
  const rawMessage = (info.message as Buffer)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
  
  const res = await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw: rawMessage,
      threadId: app.threadId || undefined
    }
  })

  await prisma.application.update({
    where: { id: app.id },
    data: { 
      status: 'FollowUp', 
      attempts: { increment: 1 },
      lastFollowUpAt: new Date()
    }
  })

  await prisma.emailEvent.create({
    data: {
      applicationId: app.id,
      status: 'FOLLOW_UP',
      messageId: res.data.id
    }
  })

  revalidatePath("/dashboard/applications")
  return { success: true }
}
