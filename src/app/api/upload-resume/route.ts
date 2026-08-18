import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions, prisma } from "@/lib/auth"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })
    
    const formData = await req.formData()
    const file = formData.get("file") as File
    
    if (!file) return new NextResponse("No file uploaded", { status: 400 })

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Save to settings directly in DB to support Serverless deployment
    await prisma.settings.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        resumeName: file.name,
        resumeData: buffer,
        resumePath: null // Deprecated
      },
      update: {
        resumeName: file.name,
        resumeData: buffer,
        resumePath: null // Deprecated
      }
    })

    return NextResponse.json({ success: true, filename: file.name })
  } catch (error: any) {
    console.error("RESUME UPLOAD ERROR:", error)
    return NextResponse.json({ success: false, error: "Upload failed" }, { status: 500 })
  }
}
