import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()
import { getOcrProvider } from "@/lib/ocr"

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

  const planCtx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })
  const isPro = planCtx.plan === "PRO" || planCtx.plan === "BUSINESS"

  // Credit check for FREE users
  if (!isPro) {
    if (planCtx.scanCreditsRemaining <= 0) {
      return NextResponse.json({ error: "SCAN_LIMIT_REACHED" }, { status: 403 })
    }
    try {
      await convex.mutation(api.scanCredits.debitOne, { userId: user._id })
    } catch {
      return NextResponse.json({ error: "SCAN_LIMIT_REACHED" }, { status: 403 })
    }
  }

  // Parse request body
  let buffer: Buffer
  let mimeType: string

  try {
    const body = await req.json()

    if (body.image) {
      // Mobile upload: base64-encoded image
      mimeType = body.mimeType ?? "image/jpeg"
      buffer = Buffer.from(body.image, "base64")
    } else if (body.objectKey) {
      // Legacy objectKey path
      const objectKey = body.objectKey as string
      if (!objectKey.startsWith(`receipts/${user._id}/`)) {
        return NextResponse.json({ error: "Invalid object key" }, { status: 400 })
      }
      const { getStorageProvider } = await import("@/lib/storage")
      const storage = getStorageProvider()
      buffer = await storage.downloadBuffer(objectKey)
      mimeType = objectKey.endsWith(".pdf") ? "application/pdf" : "image/jpeg"
    } else {
      return NextResponse.json({ error: "No image provided" }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  try {
    const ocr = getOcrProvider()
    const result = await ocr.processImage(buffer, mimeType)

    return NextResponse.json({
      merchant: result.merchant,
      amount: result.amount,
      currency: result.currency,
      date: result.date instanceof Date
        ? result.date.toISOString().slice(0, 10)
        : result.date,
      notes: result.notes ?? null,
      suggestedCategory: result.suggestedCategory ?? null,
      isDeductible: result.isDeductible ?? false,
    })
  } catch (e: any) {
    console.error("[OCR] processImage error:", e)
    return NextResponse.json({ error: e?.message ?? "OCR failed" }, { status: 500 })
  }
}
