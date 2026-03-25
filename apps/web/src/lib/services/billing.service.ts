import Stripe from "stripe"
import { prisma } from "@pocketit/db/client"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" })

export async function getOrCreateStripeCustomer(userId: string, email: string) {
  let subscription = await prisma.subscription.findUnique({ where: { userId } })

  if (!subscription || subscription.stripeCustomerId.startsWith("pending_")) {
    const customer = await stripe.customers.create({ email, metadata: { userId } })
    subscription = await prisma.subscription.upsert({
      where: { userId },
      create: { userId, stripeCustomerId: customer.id },
      update: { stripeCustomerId: customer.id },
    })
  }

  return subscription.stripeCustomerId
}

export async function createCheckoutSession(params: {
  customerId: string
  priceId: string
  successUrl: string
  cancelUrl: string
}) {
  return stripe.checkout.sessions.create({
    customer: params.customerId,
    mode: "subscription",
    line_items: [{ price: params.priceId, quantity: 1 }],
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  })
}

export async function createPortalSession(customerId: string, returnUrl: string) {
  return stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  })
}

export { stripe }
