import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()

export async function GET(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const ctx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })
  if (!ctx.limits.canViewInsights) {
    return NextResponse.json({ error: "UPGRADE_REQUIRED" }, { status: 403 })
  }

  const url = new URL(req.url)
  const taxYear = url.searchParams.get("taxYear") ? Number(url.searchParams.get("taxYear")) : new Date().getFullYear()

  const [taxSummary, monthlySpend] = await Promise.all([
    convex.query(api.insights.getTaxSummary, { userId: user._id, taxYear }),
    convex.query(api.insights.getMonthlySpend, { userId: user._id, taxYear }),
  ])

  return NextResponse.json({ taxSummary, monthlySpend })
}
