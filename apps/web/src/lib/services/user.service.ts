import { prisma } from "@pocketit/db/client"

export async function getUserByClerkId(clerkId: string) {
  return prisma.user.findUnique({
    where: { clerkId },
    include: { subscription: true },
  })
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: { subscription: true },
  })
}

export async function createUser(data: {
  clerkId: string
  email: string
  name?: string
  avatarUrl?: string
}) {
  return prisma.user.create({
    data: {
      ...data,
      subscription: {
        create: {
          stripeCustomerId: `pending_${data.clerkId}`,
        },
      },
    },
  })
}
