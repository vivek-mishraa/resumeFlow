import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/auth"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import ExcelJS from "exceljs"

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })
    const user = session.user

    const formData = await req.formData()
    const file = formData.get("file") as File
    
    if (!file) return new NextResponse("No file uploaded", { status: 400 })

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // In Serverless (Vercel), we don't save the Excel file to disk.
    // All data gets parsed and saved directly into the PostgreSQL Database.

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const worksheet = workbook.worksheets[0]

    const headers: Record<string, number> = {}
    const firstRow = worksheet.getRow(1)
    firstRow.eachCell((cell, colNumber) => {
      let val = cell.value
      if (val && typeof val === 'object') {
        if ('richText' in val) val = (val as any).richText.map((t: any) => t.text).join('')
        else if ('text' in val) val = (val as any).text
      }
      if (val) headers[val.toString().trim().toLowerCase()] = colNumber
    })

    const applications = []
    
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return 
      
      const getVal = (colName: string) => {
        const colNum = headers[colName]
        if (!colNum) return null
        const cell = row.getCell(colNum)
        let val = cell.value
        if (!val) return null
        
        if (typeof val === 'object') {
          if ('richText' in val) return (val as any).richText.map((t: any) => t.text).join('').trim()
          if ('text' in val) return (val as any).text.trim()
          if ('result' in val) return (val as any).result?.toString().trim() || null
        }
        return val.toString().trim()
      }

      const companyName = getVal("company name") || getVal("company")
      const emailAddress = getVal("email address") || getVal("email")
      
      if (!companyName || !emailAddress) return 

      applications.push({
        userId: user!.id,
        companyName,
        emailAddress,
        website: getVal("website"),
        linkedinUrl: getVal("linkedin url") || getVal("linkedin"),
        location: getVal("location"),
        jobTitle: getVal("job title") || getVal("position"),
        status: "Pending",
      })
    })

    if (applications.length > 0) {
      const now = Date.now();
      
      // The UI sorts by `createdAt: 'desc'`. We want the top row of the Excel sheet (index 0) 
      // to appear at the TOP of the UI. Therefore, index 0 needs the newest timestamp.
      // We explicitly assign createdAt, subtracting 1ms for each subsequent row.
      const applicationsWithTime = applications.map((app, index) => ({
        ...app,
        createdAt: new Date(now - index)
      }));

      await prisma.application.createMany({
        data: applicationsWithTime
      })
    }

    return NextResponse.json({ success: true, count: applications.length })
  } catch (error: any) {
    console.error("EXCEL IMPORT ERROR:", error)
    return NextResponse.json({ success: false, error: error.message || "Unknown error" }, { status: 500 })
  }
}
