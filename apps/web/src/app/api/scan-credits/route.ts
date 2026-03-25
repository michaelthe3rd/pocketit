import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"

const convex = getConvexClient()

export async function GET() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const planCtx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })

  // For Pro/Business: no reset needed. For Plus: use subscription period end. For Free: 1st of next month.
  let resetAt: number | null = null
  if (planCtx.plan === "FREE" || planCtx.plan === "PLUS") {
    if (planCtx.currentPeriodEnd) {
      resetAt = planCtx.currentPeriodEnd
    } else {
      const now = new Date()
      resetAt = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0).getTime()
    }
  }

  return NextResponse.json({
    balance: planCtx.scanCreditsRemaining,
    plan: planCtx.plan,
    limits: planCtx.limits,
    resetAt,
  })
}
