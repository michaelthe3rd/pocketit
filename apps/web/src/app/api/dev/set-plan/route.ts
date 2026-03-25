import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"

const convex = getConvexClient()
const ADMIN_EMAIL = "michaelhwang2006@gmail.com"

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await getOrEnsureConvexUser(clerkId)
  if (!user || user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { plan } = await req.json()
  if (!["FREE", "PLUS", "PRO", "BUSINESS"].includes(plan)) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 })
  }

  await convex.mutation(api.users.setUserPlan, { clerkId, plan })
  return NextResponse.json({ ok: true, plan })
}
