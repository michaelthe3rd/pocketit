import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
const convex = getConvexClient()
import { Polar } from "@polar-sh/sdk"

const polar = new Polar({ accessToken: process.env.POLAR_ACCESS_TOKEN! })

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await convex.query(api.users.getByClerkId, { clerkId })
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const planCtx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })
  if (!planCtx.polarCustomerId) return NextResponse.json({ error: "No billing account" }, { status: 404 })

  const { returnUrl } = await req.json()
  const session = await polar.customerSessions.create({ customerId: planCtx.polarCustomerId })
  const portalUrl = `https://polar.sh/checkout?customer_session_token=${session.token}&return_to=${encodeURIComponent(returnUrl)}`
  return NextResponse.json({ url: portalUrl })
}
