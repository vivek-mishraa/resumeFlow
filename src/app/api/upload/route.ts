import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions, prisma } from "@/lib/auth"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

  try {
    const formData = await req.formData()
    const file = formData.get("resume") as File
    
    if (!file) return new NextResponse("No file uploaded", { status: 400 })

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const uploadsDir = path.join(process.cwd(), "uploads")
    try {
      await mkdir(uploadsDir, { recursive: true })
    } catch (e) {}

    // Save with a unique name
    const filename = `${session.user.id}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`
    const filepath = path.join(uploadsDir, filename)
    await writeFile(filepath, buffer)

    // Update settings
    await prisma.settings.upsert({
      where: { userId: session.user.id },
      update: { resumePath: filepath, resumeName: file.name },
      create: { userId: session.user.id, resumePath: filepath, resumeName: file.name }
    })

    return NextResponse.json({ success: true, filename: file.name })
  } catch (error) {
    console.error(error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}
