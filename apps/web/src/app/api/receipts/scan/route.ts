import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { getOcrProvider } from "@/lib/ocr"

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get("file") as File | null
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/gif", "application/pdf"]
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 })
  }

  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  const ocr = getOcrProvider()
  const result = await ocr.processImage(buffer, file.type)

  return NextResponse.json(result)
}
