import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()

export async function GET() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })
  try { await convex.mutation(api.categories.seedSystem, {}) } catch {}
  const raw = await convex.query(api.categories.list, { userId: user._id })
  const cats = (raw as any[]).map(({ _id, _creationTime, ...rest }) => ({ id: _id, ...rest }))
  return NextResponse.json(cats)
}

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const body = await req.json()
  const id = await convex.mutation(
    api.categories.create,
    {
      userId: user._id,
      name: body.name,
      slug: body.slug ?? body.name.toLowerCase().replace(/\s+/g, "-"),
      color: body.color ?? "#6B7280",
      isTaxDeductible: body.isTaxDeductible ?? false,
    },
  )
  return NextResponse.json({ id }, { status: 201 })
}
