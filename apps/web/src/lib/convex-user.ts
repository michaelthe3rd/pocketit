import { currentUser } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"

const convex = getConvexClient()

/**
 * Returns the Convex user for the given Clerk ID.
 * If the user doesn't exist yet (e.g. webhook never fired), creates them on the fly.
 */
export async function getOrEnsureConvexUser(clerkId: string) {
  const existing = await convex.query(api.users.getByClerkId, { clerkId })
  if (existing) return existing

  // User not in Convex yet — fetch Clerk profile and create them
  const clerkUser = await currentUser()
  if (!clerkUser) return null

  const email = clerkUser.emailAddresses[0]?.emailAddress ?? ""
  const name = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || undefined

  return convex.mutation(api.users.ensureUser, {
    clerkId,
    email,
    name,
    avatarUrl: clerkUser.imageUrl ?? undefined,
  })
}
