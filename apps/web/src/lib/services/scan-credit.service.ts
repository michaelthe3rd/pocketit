import { prisma } from "@pocketit/db/client"
import { CreditSource } from "@pocketit/db"

export async function getScanCreditBalance(userId: string): Promise<number> {
  const result = await prisma.scanCredit.aggregate({
    where: { userId },
    _sum: { delta: true },
  })
  return result._sum.delta ?? 0
}

export async function addCredits(userId: string, delta: number, source: CreditSource, note?: string) {
  return prisma.scanCredit.create({
    data: { userId, delta, source, note },
  })
}

export async function debitOneCredit(userId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const result = await tx.scanCredit.aggregate({
      where: { userId },
      _sum: { delta: true },
    })
    const balance = result._sum.delta ?? 0
    if (balance <= 0) throw new Error("INSUFFICIENT_CREDITS")
    await tx.scanCredit.create({
      data: { userId, delta: -1, source: "MONTHLY_RESET" as CreditSource, note: "Receipt scan" },
    })
  })
}
