import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()
import { getStorageProvider } from "@/lib/storage"
import { randomUUID } from "crypto"

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

  const { mimeType } = await req.json()
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"]
  if (!allowedTypes.includes(mimeType)) {
    return NextResponse.json({ error: "Invalid file type" }, { status: 400 })
  }

  const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg"
  const objectKey = `receipts/${user._id}/${randomUUID()}.${ext}`

  const storage = getStorageProvider()
  const [uploadUrl, imageUrl] = await Promise.all([
    storage.getPresignedUploadUrl(objectKey, mimeType),
    Promise.resolve(storage.getPublicUrl(objectKey)),
  ])

  return NextResponse.json({ uploadUrl, objectKey, imageUrl })
}
