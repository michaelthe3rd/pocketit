import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"

const convex = getConvexClient()

export async function POST() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await convex.query(api.users.getByClerkId, { clerkId })
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

  await convex.mutation(api.users.updatePlanToPlus, { clerkId })

  return NextResponse.json({ ok: true, plan: "PLUS" })
}
