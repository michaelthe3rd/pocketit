import { prisma } from "@pocketit/db/client"
import { OnboardingStepKey, CreditSource } from "@pocketit/db"

const STEP_REWARDS: Partial<Record<OnboardingStepKey, number>> = {
  UPLOAD_FIRST_RECEIPT: 5,
  SET_FIRST_CATEGORY: 2,
  CONNECT_REFERRAL: 3,
  COMPLETE_PROFILE: 2,
}

export async function getOnboardingSteps(userId: string) {
  return prisma.onboardingStep.findMany({ where: { userId } })
}

export async function completeStep(userId: string, step: OnboardingStepKey) {
  const existing = await prisma.onboardingStep.findUnique({
    where: { userId_step: { userId, step } },
  })
  if (existing?.completedAt) return existing

  const reward = STEP_REWARDS[step] ?? 0

  return prisma.$transaction(async (tx) => {
    const updated = await tx.onboardingStep.upsert({
      where: { userId_step: { userId, step } },
      create: { userId, step, completedAt: new Date(), rewardGiven: reward > 0 },
      update: { completedAt: new Date(), rewardGiven: reward > 0 },
    })
    if (reward > 0) {
      await tx.scanCredit.create({
        data: { userId, delta: reward, source: CreditSource.ONBOARDING_REWARD, note: `Completed: ${step}` },
      })
    }
    return updated
  })
}
