import { auth, clerkClient } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"

const convex = getConvexClient()

export async function DELETE() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Delete all Convex data for this user
  await convex.mutation(api.users.deleteUser, { clerkId })

  // Delete the Clerk account
  const clerk = await clerkClient()
  await clerk.users.deleteUser(clerkId)

  return NextResponse.json({ deleted: true })
}
