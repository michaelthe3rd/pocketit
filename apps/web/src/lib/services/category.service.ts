import { prisma } from "@pocketit/db/client"
import type { CreateCategoryInput } from "@pocketit/validators"

export async function getCategories(userId: string) {
  return prisma.category.findMany({
    where: { OR: [{ userId }, { isSystem: true }] },
    orderBy: { name: "asc" },
  })
}

export async function createCategory(userId: string, data: CreateCategoryInput) {
  return prisma.category.create({
    data: { ...data, userId },
  })
}

export async function deleteCategory(id: string, userId: string) {
  return prisma.category.delete({ where: { id, userId } })
}
