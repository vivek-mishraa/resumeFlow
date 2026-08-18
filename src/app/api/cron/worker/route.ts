import { NextResponse } from "next/server"
import { prisma } from "@/lib/auth"
import nodemailer from "nodemailer"
import { google } from "googleapis"

export const maxDuration = 60 // Max duration for Vercel Hobby plan
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    // SECURITY: We could add a secret query parameter here to prevent unauthorized triggering, 
    // but since this route just processes the database queue, it's generally safe to be public.
    console.log("🚀 Cron Worker Triggered")

    let emailsProcessed = 0
    let repliesDetected = 0

    // 1. PROCESS QUEUED EMAILS (Batch of 5 to respect Vercel timeouts)
    const pendingApps = await prisma.application.findMany({
      where: { 
        status: 'Queued',
        scheduledAt: { lte: new Date() }
      },
      take: 5
    })

    for (const app of pendingApps) {
      console.log(`[CRON] Processing application ${app.id} for ${app.companyName}`)
      
      try {
        const settings = await prisma.settings.findUnique({ where: { userId: app.userId } })
        const template = await prisma.template.findFirst({ where: { userId: app.userId, type: 'INITIAL_EMAIL' } })
        const account = await prisma.account.findFirst({ where: { userId: app.userId, provider: 'google' }, include: { user: true } })

        if (!account || !account.access_token) throw new Error("Google OAuth account or access token not found.")
        if (!template) throw new Error("Initial Email Template not found.")
        if (!settings) throw new Error("Settings not found.")

        const subject = template.subject
          .replace(/{company}/g, app.companyName || '')
          .replace(/{jobTitle}/g, app.jobTitle || '')
          
        const body = template.body
          .replace(/{company}/g, app.companyName || '')
          .replace(/{jobTitle}/g, app.jobTitle || '')

        const mailOptions: any = {
          from: account.user.email,
          to: app.emailAddress,
          subject: subject,
          text: body,
        }

        if (settings.resumeData) {
          mailOptions.attachments = [
            {
              filename: settings.resumeName || 'Resume.pdf',
              content: settings.resumeData
            }
          ]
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

        const oauth2Client = new google.auth.OAuth2(
          process.env.GOOGLE_CLIENT_ID,
          process.env.GOOGLE_CLIENT_SECRET
        )
        oauth2Client.setCredentials({
          access_token: account.access_token,
          refresh_token: account.refresh_token,
        })

        const gmail = google.gmail({ version: "v1", auth: oauth2Client })
        
        const res = await gmail.users.messages.send({
          userId: "me",
          requestBody: { raw: rawMessage }
        })

        await prisma.application.update({
          where: { id: app.id },
          data: { 
            status: 'Sent', 
            sentDate: new Date(),
            messageId: res.data.id,
            threadId: res.data.threadId
          }
        })
        
        await prisma.emailEvent.create({
          data: {
            applicationId: app.id,
            status: 'SENT',
            messageId: res.data.id
          }
        })

        emailsProcessed++
      } catch (innerError: any) {
        console.error(`[CRON] Failed to send to ${app.emailAddress}:`, innerError.message)
        await prisma.application.update({
          where: { id: app.id },
          data: { status: 'Failed', errorMessage: innerError.message }
        })
      }
    }

    // 2. SCAN FOR REPLIES
    const pendingReplies = await prisma.application.findMany({
      where: {
        status: { in: ['Sent', 'FollowUp'] },
        threadId: { not: null }
      },
      include: {
        user: { include: { accounts: { where: { provider: 'google' } } } }
      },
      take: 20 // Only scan 20 threads per cron tick to save time
    })

    for (const app of pendingReplies) {
      const account = app.user.accounts[0]
      if (!account || !account.access_token) continue

      const oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET)
      oauth2Client.setCredentials({ access_token: account.access_token, refresh_token: account.refresh_token })
      const gmail = google.gmail({ version: "v1", auth: oauth2Client })

      try {
        const thread = await gmail.users.threads.get({ userId: 'me', id: app.threadId! })
        const messages = thread.data.messages

        if (messages && messages.length > 1) {
          let isBounced = false;
          let isReplied = false;

          for (const msg of messages) {
            const headers = msg.payload?.headers
            const fromHeader = headers?.find(h => h.name?.toLowerCase() === 'from')?.value || ''
            
            // Ignore our own emails
            if (fromHeader.includes(app.user.email!)) continue;

            // Check if it's a bounce/mailer-daemon
            if (fromHeader.toLowerCase().includes('mailer-daemon') || fromHeader.toLowerCase().includes('postmaster')) {
              isBounced = true;
              break;
            } else if (fromHeader) {
              isReplied = true;
              break;
            }
          }

          if (isBounced) {
            console.log(`[CRON] 🚫 Bounce detected for application ${app.id}!`)
            await prisma.application.update({
              where: { id: app.id },
              data: { status: 'Bounced', nextFollowUpAt: null }
            })
            await prisma.emailEvent.create({
              data: { applicationId: app.id, status: 'BOUNCED' }
            })
          } else if (isReplied) {
            console.log(`[CRON] 🔔 Reply detected for application ${app.id}!`)
            await prisma.application.update({
              where: { id: app.id },
              data: { status: 'Replied', repliedAt: new Date(), nextFollowUpAt: null }
            })
            await prisma.emailEvent.create({
              data: { applicationId: app.id, status: 'REPLIED' }
            })
            repliesDetected++
          }
        }
      } catch (e: any) {
        if (!e.message?.includes('insufficient authentication scopes')) {
          console.error(`[CRON] Failed to scan thread ${app.threadId}:`, e.message)
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      emailsProcessed, 
      repliesDetected,
      message: "Cron executed successfully"
    })

  } catch (error: any) {
    console.error("[CRON] Global Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
