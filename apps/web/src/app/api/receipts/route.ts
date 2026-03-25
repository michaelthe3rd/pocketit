import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()

export async function GET(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const { searchParams } = new URL(req.url)
  const taxYear = searchParams.get("taxYear") ? Number(searchParams.get("taxYear")) : undefined
  const pageSize = searchParams.get("pageSize") ? Number(searchParams.get("pageSize")) : 500
  const search = searchParams.get("search")?.toLowerCase() ?? ""
  const categoryId = searchParams.get("categoryId") ?? ""

  const result = await convex.query(api.receipts.list, { userId: user._id, taxYear, pageSize })
  let receipts = result.receipts.map((r: any) => {
    const { _id, _creationTime, ...rest } = r
    const cat = rest.category
    return {
      id: _id,
      ...rest,
      category: cat ? { id: cat.id ?? cat._id, ...cat } : null,
    }
  })

  if (search) {
    receipts = receipts.filter((r: any) =>
      r.merchant?.toLowerCase().includes(search) ||
      r.notes?.toLowerCase().includes(search)
    )
  }
  if (categoryId) {
    receipts = receipts.filter((r: any) => r.category?.id === categoryId)
  }

  return NextResponse.json({ ...result, receipts, total: receipts.length })
}

export async function POST(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await req.json()
  const id = await convex.mutation(
    api.receipts.create,
    {
      userId: user._id,
      merchant: body.merchant,
      amount: Number(body.amount),
      currency: body.currency ?? "CAD",
      date: new Date(body.date).getTime(),
      notes: body.notes ?? undefined,
      imageUrl: body.imageUrl ?? undefined,
      imageKey: body.imageKey ?? undefined,
      categoryId: body.categoryId ?? undefined,
      isDeductible: body.isDeductible ?? false,
      taxYear: body.taxYear ?? new Date().getFullYear(),
      tags: body.tags ?? [],
      status: body.status === "processing" ? "processing" : "ready",
    },
  )
  return NextResponse.json({ id }, { status: 201 })
}
