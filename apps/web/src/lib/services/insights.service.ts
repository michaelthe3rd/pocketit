import { prisma } from "@pocketit/db/client"
import { Decimal } from "@prisma/client/runtime/library"

export async function getTaxSummary(userId: string, taxYear: number) {
  const receipts = await prisma.receipt.findMany({
    where: { userId, taxYear, isDeductible: true },
    include: { category: true },
  })

  const totalDeductible = receipts.reduce(
    (sum, r) => sum + (r.amount as Decimal).toNumber(),
    0
  )

  const byCategory = receipts.reduce(
    (acc, r) => {
      const name = r.category?.name ?? "Uncategorized"
      const rate = r.category?.deductibleRate ?? 1
      acc[name] = (acc[name] ?? 0) + (r.amount as Decimal).toNumber() * rate
      return acc
    },
    {} as Record<string, number>
  )

  return { totalDeductible, byCategory, receiptCount: receipts.length }
}

export async function getMonthlySpend(userId: string, taxYear: number) {
  const receipts = await prisma.receipt.findMany({
    where: { userId, taxYear },
    select: { amount: true, date: true },
  })

  const monthly = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    total: 0,
  }))

  for (const r of receipts) {
    const month = r.date.getMonth()
    monthly[month].total += (r.amount as Decimal).toNumber()
  }

  return monthly
}
