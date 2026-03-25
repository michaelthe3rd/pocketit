import { auth, currentUser } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { SettingsClient } from "./SettingsClient"

export default async function SettingsPage() {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const [clerkUser, user] = await Promise.all([
    currentUser(),
    convex.query(api.users.getByClerkId, { clerkId: clerkId! }),
  ])
  if (!user) return null

  const planCtx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })

  return (
    <SettingsClient
      profile={{
        name: clerkUser?.fullName ?? user.name ?? "",
        email: user.email,
        avatarUrl: clerkUser?.imageUrl ?? user.avatarUrl ?? "",
        referralCode: user.referralCode,
      }}
      billing={{
        plan: planCtx.plan,
        status: planCtx.subscriptionStatus ?? "ACTIVE",
        periodEnd: planCtx.currentPeriodEnd ? new Date(planCtx.currentPeriodEnd).toISOString() : null,
        cancelAtPeriodEnd: planCtx.cancelAtPeriodEnd,
      }}
      credits={planCtx.scanCreditsRemaining}
    />
  )
}
