import { auth, currentUser } from "@clerk/nextjs/server"
import { prisma } from "@pocketit/db/client"

export async function getOrCreateUser() {
  const { userId } = await auth()
  if (!userId) throw new Error("Unauthorized")

  const clerkUser = await currentUser()
  if (!clerkUser) throw new Error("User not found")

  const user = await prisma.user.upsert({
    where: { clerkId: userId },
    update: {
      email: clerkUser.emailAddresses[0]?.emailAddress ?? "",
      name: `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || null,
      avatarUrl: clerkUser.imageUrl,
    },
    create: {
      clerkId: userId,
      email: clerkUser.emailAddresses[0]?.emailAddress ?? "",
      name: `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || null,
      avatarUrl: clerkUser.imageUrl,
    },
  })

  return user
}
