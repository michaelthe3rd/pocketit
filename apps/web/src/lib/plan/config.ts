import { Plan, PLAN_LIMITS } from "@pocketit/types"

export { Plan, PLAN_LIMITS }

export function getPlanLimits(plan: Plan) {
  return PLAN_LIMITS[plan]
}

export function canPerformAction(
  plan: Plan,
  action: keyof Omit<typeof PLAN_LIMITS[Plan], "scanLimit">
): boolean {
  return PLAN_LIMITS[plan][action]
}
