import { Plan, PLAN_LIMITS } from "@pocketit/types"
import { prisma } from "@pocketit/db/client"

export async function getUserPlanContext(userId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
  })

  const plan = (subscription?.plan as Plan) ?? Plan.FREE
  const limits = PLAN_LIMITS[plan]

  const creditSum = await prisma.scanCredit.aggregate({
    where: { userId },
    _sum: { delta: true },
  })
  const scanCreditsRemaining = creditSum._sum.delta ?? 0

  return {
    plan,
    limits,
    scanCreditsRemaining,
    subscriptionStatus: subscription?.status,
  }
}

export async function assertCanScan(userId: string): Promise<void> {
  const ctx = await getUserPlanContext(userId)
  const isUnlimited = ctx.plan === Plan.PRO || ctx.plan === Plan.BUSINESS
  if (!isUnlimited && ctx.scanCreditsRemaining <= 0) {
    throw new Error("SCAN_LIMIT_REACHED")
  }
}
