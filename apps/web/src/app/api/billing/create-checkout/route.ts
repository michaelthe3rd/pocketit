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

  const body = await req.json()
  const PRODUCT_IDS: Record<string, string> = {
    plus: process.env.POLAR_PLUS_PRODUCT_ID!,
    pro: process.env.POLAR_PRO_PRODUCT_ID!,
    business: process.env.POLAR_BUSINESS_PRODUCT_ID!,
  }
  const productId = body.productId ?? (body.plan ? PRODUCT_IDS[body.plan] : null) ?? process.env.POLAR_PRO_PRODUCT_ID!
  const successUrl = body.successUrl ?? `${process.env.NEXT_PUBLIC_APP_URL}/settings`

  const planCtx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })
  let customerId = planCtx.polarCustomerId

  if (!customerId) {
    const customer = await polar.customers.create({ email: user.email })
    customerId = customer.id
    await convex.mutation(api.subscriptions.setPolarCustomerId, { userId: user._id, polarCustomerId: customerId })
  }

  const checkout = await polar.checkouts.create({ products: [productId], customerId, successUrl })
  return NextResponse.json({ url: checkout.url })
}
