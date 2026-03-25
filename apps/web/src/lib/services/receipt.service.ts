import { prisma } from "@pocketit/db/client"
import type { ReceiptFilters } from "@pocketit/types"
import type { CreateReceiptInput, UpdateReceiptInput } from "@pocketit/validators"

export async function getReceipts(userId: string, filters: ReceiptFilters = {}) {
  const { search, categoryId, taxYear, isDeductible, startDate, endDate, page = 1, pageSize = 20 } = filters

  const where: Record<string, unknown> = { userId }
  if (categoryId) where.categoryId = categoryId
  if (taxYear) where.taxYear = taxYear
  if (typeof isDeductible === "boolean") where.isDeductible = isDeductible
  if (startDate || endDate) {
    where.date = {}
    if (startDate) (where.date as Record<string, unknown>).gte = startDate
    if (endDate) (where.date as Record<string, unknown>).lte = endDate
  }
  if (search) {
    where.merchant = { contains: search, mode: "insensitive" }
  }

  const [receipts, total] = await Promise.all([
    prisma.receipt.findMany({
      where,
      include: { category: true },
      orderBy: { date: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.receipt.count({ where }),
  ])

  return {
    receipts,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  }
}

export async function getReceiptById(id: string, userId: string) {
  return prisma.receipt.findFirst({
    where: { id, userId },
    include: { category: true },
  })
}

export async function createReceipt(userId: string, data: CreateReceiptInput) {
  return prisma.receipt.create({
    data: { ...data, userId },
    include: { category: true },
  })
}

export async function updateReceipt(id: string, userId: string, data: UpdateReceiptInput) {
  return prisma.receipt.update({
    where: { id, userId },
    data,
    include: { category: true },
  })
}

export async function deleteReceipt(id: string, userId: string) {
  return prisma.receipt.delete({ where: { id, userId } })
}
