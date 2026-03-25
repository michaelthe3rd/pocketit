import { auth, clerkClient } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
const convex = getConvexClient()

export async function GET() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  // No onboarding steps tracked in DB — return empty list
  return NextResponse.json([])
}

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await convex.query(api.users.getByClerkId, { clerkId })
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await req.json()
  const { step } = body

  // Mark onboarding complete in Clerk metadata when user sets their type
  if (step === "SELECT_USER_TYPE") {
    const client = await clerkClient()
    await client.users.updateUserMetadata(clerkId, {
      publicMetadata: { onboardingComplete: true },
    })
  }

  return NextResponse.json({ step, completedAt: new Date().toISOString() })
}
