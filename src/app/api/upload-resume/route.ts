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

    const uploadsDir = path.join(process.cwd(), "uploads")
    try {
      await mkdir(uploadsDir, { recursive: true })
    } catch (e) {}

    const fileExtension = path.extname(file.name) || '.pdf'
    const uniqueFilename = `resume-${session.user.id}${fileExtension}`
    const filepath = path.join(uploadsDir, uniqueFilename)
    
    await writeFile(filepath, buffer)

    // Save to settings
    await prisma.settings.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        resumePath: filepath,
        resumeName: file.name
      },
      update: {
        resumePath: filepath,
        resumeName: file.name
      }
    })

    return NextResponse.json({ success: true, filename: file.name })
  } catch (error: any) {
    console.error("RESUME UPLOAD ERROR:", error)
    return NextResponse.json({ success: false, error: "Upload failed" }, { status: 500 })
  }
}
