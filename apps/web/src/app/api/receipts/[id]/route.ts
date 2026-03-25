import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()
import { Id } from "@/lib/convex-api"

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const { id } = await params
  const receipt = await convex.query(api.receipts.getById, { id: id as Id<"receipts">, userId: user._id })
  if (!receipt) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const { _id, _creationTime, category, ...rest } = receipt as any
  return NextResponse.json({
    id: _id,
    ...rest,
    category: category ? { id: category.id ?? category._id, ...category } : null,
  })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const body = await req.json()
  const { id } = await params
  const receipt = await convex.mutation(
    api.receipts.update,
    {
      id: id as Id<"receipts">,
      userId: user._id,
      merchant: body.merchant,
      amount: body.amount !== undefined ? Number(body.amount) : undefined,
      currency: body.currency,
      date: body.date ? new Date(body.date).getTime() : undefined,
      notes: body.notes,
      imageUrl: body.imageUrl,
      imageKey: body.imageKey,
      categoryId: body.categoryId as Id<"categories"> | undefined,
      isDeductible: body.isDeductible,
      taxYear: body.taxYear,
      status: body.status === "processing" || body.status === "ready" ? body.status : undefined,
    },
  )
  return NextResponse.json(receipt)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const { id } = await params
  await convex.mutation(api.receipts.remove, { id: id as Id<"receipts">, userId: user._id })
  return new NextResponse(null, { status: 204 })
}
