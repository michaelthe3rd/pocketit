import { Plan, PLAN_LIMITS } from "@pocketit/types"

export function canAccess(plan: Plan, feature: keyof Omit<typeof PLAN_LIMITS[Plan], "scanLimit">): boolean {
  return PLAN_LIMITS[plan][feature]
}

export function hasScansRemaining(plan: Plan, creditsRemaining: number): boolean {
  if (plan === Plan.PRO || plan === Plan.BUSINESS) return true
  return creditsRemaining > 0
}
