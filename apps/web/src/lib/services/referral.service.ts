import { prisma } from "@pocketit/db/client"
import { CreditSource } from "@pocketit/db"

export async function applyReferral(newUserId: string, referralCode: string) {
  const referrer = await prisma.user.findUnique({ where: { referralCode } })
  if (!referrer) return null

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: newUserId },
      data: { referredById: referrer.id },
    })
    await tx.scanCredit.create({
      data: { userId: newUserId, delta: 3, source: CreditSource.REFERRAL_RECEIVED, note: `Referred by ${referrer.email}` },
    })
    await tx.scanCredit.create({
      data: { userId: referrer.id, delta: 5, source: CreditSource.REFERRAL_SENT, note: `Referred ${newUserId}` },
    })
  })

  return referrer
}
