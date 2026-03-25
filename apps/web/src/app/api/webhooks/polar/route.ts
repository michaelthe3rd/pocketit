import { NextResponse } from "next/server"
import { validateEvent, WebhookVerificationError } from "@polar-sh/sdk/webhooks"
import { getConvexClient } from "@/lib/convex"
import { api } from "@/lib/convex-api"

const convex = getConvexClient()

const PRODUCT_TO_PLAN: Record<string, "PLUS" | "PRO" | "BUSINESS"> = {
  [process.env.POLAR_PLUS_PRODUCT_ID ?? ""]: "PLUS",
  [process.env.POLAR_PRO_PRODUCT_ID ?? ""]: "PRO",
  [process.env.POLAR_BUSINESS_PRODUCT_ID ?? ""]: "BUSINESS",
}

const STATUS_MAP: Record<string, "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" | "INCOMPLETE"> = {
  active: "ACTIVE",
  trialing: "TRIALING",
  past_due: "PAST_DUE",
  canceled: "CANCELED",
  incomplete: "INCOMPLETE",
}

export async function POST(req: Request) {
  const body = await req.text()
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET!

  let payload: ReturnType<typeof validateEvent>
  try {
    payload = validateEvent(body, Object.fromEntries(req.headers.entries()), webhookSecret)
  } catch (e) {
    if (e instanceof WebhookVerificationError) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
    }
    throw e
  }

  const { type, data } = payload as { type: string; data: Record<string, unknown> }

  if (type === "subscription.created" || type === "subscription.updated") {
    const plan = PRODUCT_TO_PLAN[data.product_id as string] ?? "FREE"
    await convex.mutation(api.subscriptions.upsertByPolarCustomerId, {
      polarCustomerId: data.customer_id as string,
      polarSubscriptionId: data.id as string,
      polarProductId: data.product_id as string,
      plan,
      status: STATUS_MAP[data.status as string] ?? "ACTIVE",
      currentPeriodStart: data.current_period_start ? new Date(data.current_period_start as string).getTime() : undefined,
      currentPeriodEnd: data.current_period_end ? new Date(data.current_period_end as string).getTime() : undefined,
      cancelAtPeriodEnd: (data.cancel_at_period_end as boolean) ?? false,
    })
  }

  if (type === "subscription.canceled" || type === "subscription.revoked") {
    await convex.mutation(api.subscriptions.upsertByPolarCustomerId, {
      polarCustomerId: data.customer_id as string,
      plan: "FREE",
      status: "CANCELED",
      cancelAtPeriodEnd: false,
    })
  }

  return NextResponse.json({ received: true })
}
