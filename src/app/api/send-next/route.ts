import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions, prisma } from "@/lib/auth"
import nodemailer from "nodemailer"
import { google } from "googleapis"
import fs from "fs"
import ExcelJS from "exceljs"
import path from "path"

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

  try {
    const { action } = await req.json()
    
    // Get Settings
    const settings = await prisma.settings.findUnique({
      where: { userId: session.user.id }
    })

    if (!settings) return new NextResponse("Settings not configured", { status: 400 })

    // Check daily limits
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    
    const sentToday = await prisma.application.count({
      where: {
        userId: session.user.id,
        status: "Sent",
        sentDate: { gte: startOfDay }
      }
    })

    if (sentToday >= settings.dailyLimit) {
      return NextResponse.json({ status: "limit_reached", message: "Daily limit reached" })
    }

    // Find next application
    const application = await prisma.application.findFirst({
      where: {
        userId: session.user.id,
        status: action === "retry" ? "Failed" : "Pending"
      },
      orderBy: { createdAt: "asc" }
    })

    if (!application) {
      return NextResponse.json({ status: "empty", message: "No more applications in queue" })
    }

    // Get Account
    const account = await prisma.account.findFirst({
      where: { userId: session.user.id, provider: "google" }
    })

    if (!account || !account.access_token || !account.refresh_token) {
      return new NextResponse("Google account not linked properly", { status: 400 })
    }

    // Prepare Email template
    const subject = settings.emailSubject
      .replace(/{company}/g, application.companyName)
      .replace(/{location}/g, application.location || "")
      .replace(/{website}/g, application.website || "")
      .replace(/{email}/g, application.emailAddress)
      
    const body = settings.emailBody
      .replace(/{company}/g, application.companyName)
      .replace(/{location}/g, application.location || "")
      .replace(/{website}/g, application.website || "")
      .replace(/{email}/g, application.emailAddress)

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
      to: application.emailAddress,
      subject: subject,
      text: body,
    }

    if (settings.resumePath && fs.existsSync(settings.resumePath)) {
      mailOptions.attachments = [
        {
          filename: settings.resumeName || "Resume.pdf",
          path: settings.resumePath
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
      console.error("Email send failed:", e)
      errorMessage = e.message || "Unknown error"
    }

    // Update Application DB Status
    const newStatus = errorMessage ? "Failed" : "Sent"
    
    await prisma.application.update({
      where: { id: application.id },
      data: {
        status: newStatus,
        sentDate: newStatus === "Sent" ? new Date() : null,
        attempts: { increment: 1 },
        errorMessage: errorMessage,
        messageId: sendResult?.id || null
      }
    })

    // Log the attempt
    await prisma.log.create({
      data: {
        userId: session.user.id,
        company: application.companyName,
        email: application.emailAddress,
        status: newStatus,
        attempts: application.attempts + 1,
        error: errorMessage,
        messageId: sendResult?.id || null
      }
    })

    // Update Excel File
    try {
      const filename = `${session.user.id}-data.xlsx`
      const filepath = path.join(process.cwd(), "uploads", filename)
      
      if (fs.existsSync(filepath)) {
        const workbook = new ExcelJS.Workbook()
        await workbook.xlsx.readFile(filepath)
        const worksheet = workbook.worksheets[0]
        
        let headers: any = {}
        const headerRow = worksheet.getRow(1)
        headerRow.eachCell((cell, colNum) => {
          if (cell.value) headers[cell.value.toString().trim().toLowerCase()] = colNum
        })
        
        // Find row to update
        let targetRowIndex = -1
        worksheet.eachRow((row, rowNumber) => {
          if (rowNumber === 1) return
          const emailCol = headers["email address"] || headers["email"]
          if (emailCol && row.getCell(emailCol).value?.toString() === application.emailAddress) {
            targetRowIndex = rowNumber
          }
        })
        
        if (targetRowIndex !== -1) {
          const row = worksheet.getRow(targetRowIndex)
          
          const updateCell = (colName: string, val: string | Date | number | null) => {
            let colNum = headers[colName.toLowerCase()]
            if (!colNum) {
              colNum = headerRow.cellCount + 1
              headerRow.getCell(colNum).value = colName
              headers[colName.toLowerCase()] = colNum
            }
            if (val) row.getCell(colNum).value = val
          }
          
          updateCell("Status", newStatus)
          if (newStatus === "Sent") {
            updateCell("Sent Date", new Date())
          }
          updateCell("Attempts", application.attempts + 1)
          if (errorMessage) updateCell("Error Message", errorMessage)
          if (sendResult?.id) updateCell("Message ID", sendResult.id)
          
          await workbook.xlsx.writeFile(filepath)
        }
      }
    } catch (excelError) {
      console.error("Failed to update Excel:", excelError)
    }

    if (errorMessage) {
      return NextResponse.json({ status: "failed", application, error: errorMessage })
    }

    return NextResponse.json({ status: "success", application })
  } catch (error) {
    console.error(error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}
