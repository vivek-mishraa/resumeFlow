import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions, prisma } from "@/lib/auth"
import nodemailer from "nodemailer"
import { google } from "googleapis"
import fs from "fs"

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

  try {
    const { emailAddress, companyName = "", website = "", location = "" } = await req.json()
    
    if (!emailAddress) {
      return new NextResponse("Email address is required", { status: 400 })
    }

    // Get Template
    const template = await prisma.template.findFirst({
      where: { userId: session.user.id, type: 'INITIAL_EMAIL' }
    })

    if (!template) return new NextResponse("Email template not configured", { status: 400 })

    // Get Settings for Resume
    const settings = await prisma.settings.findUnique({
      where: { userId: session.user.id }
    })

    // Get Account
    const account = await prisma.account.findFirst({
      where: { userId: session.user.id, provider: "google" }
    })

    if (!account || !account.access_token) {
      return new NextResponse("Google account not linked properly", { status: 400 })
    }

    // Prepare Email template
    const subject = template.subject
      .replace(/{company}/g, companyName)
      .replace(/{jobTitle}/g, "") // Quick send doesn't have job title by default
      .replace(/{email}/g, emailAddress)
      
    const body = template.body
      .replace(/{company}/g, companyName)
      .replace(/{jobTitle}/g, "")
      .replace(/{email}/g, emailAddress)

    // Setup Google OAuth2 Client
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    )
    oauth2Client.setCredentials({
      access_token: account.access_token,
      refresh_token: account.refresh_token,
    })

    const gmail = google.gmail({ version: "v1", auth: oauth2Client })

    const mailOptions: any = {
      from: session.user.email!,
      to: emailAddress,
      subject: subject,
      text: body,
    }

    if (settings?.resumeData) {
      mailOptions.attachments = [
        {
          filename: settings.resumeName || "Resume.pdf",
          content: settings.resumeData
        }
      ]
    }

    let sendResult
    let errorMessage = null
    try {
      // Use Nodemailer to compile the raw MIME message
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

      // Send via Gmail REST API
      const res = await gmail.users.messages.send({
        userId: "me",
        requestBody: {
          raw: rawMessage
        }
      })
      
      sendResult = res.data
    } catch (e: any) {
      console.error("Quick Email send failed:", e)
      errorMessage = e.message || "Unknown error"
    }

    const newStatus = errorMessage ? "Failed" : "Sent"

    // Create Application entry so it appears in history
    const application = await prisma.application.create({
      data: {
        userId: session.user.id,
        companyName: companyName || "Quick Send",
        emailAddress: emailAddress,
        website: website,
        location: location,
        status: newStatus,
        sentDate: newStatus === "Sent" ? new Date() : null,
        attempts: 1,
        errorMessage: errorMessage,
        messageId: sendResult?.id || null,
        threadId: sendResult?.threadId || null
      }
    })

    // Log the attempt
    await prisma.emailEvent.create({
      data: {
        applicationId: application.id,
        status: newStatus === 'Sent' ? 'SENT' : 'FAILED',
        metadata: errorMessage,
        messageId: sendResult?.id || null
      }
    })

    if (errorMessage) {
      return NextResponse.json({ status: "failed", application, error: errorMessage })
    }

    return NextResponse.json({ status: "success", application })
  } catch (error) {
    console.error(error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}
