import { auth } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { Id } from "@/lib/convex-api"
import { ReceiptDetail } from "./ReceiptDetail"
import Link from "next/link"
import { notFound } from "next/navigation"

export default async function ReceiptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const user = await convex.query(api.users.getByClerkId, { clerkId: clerkId! })
  if (!user) notFound()

  const { id } = await params

  const [receipt, categories] = await Promise.all([
    convex.query(api.receipts.getById, { id: id as Id<"receipts">, userId: user._id }),
    convex.query(api.categories.list, { userId: user._id }),
  ])
  if (!receipt) notFound()

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Link href="/receipts" className="inline-flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-700 mb-6 transition-colors">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Receipts
      </Link>

      <ReceiptDetail
        receipt={{
          id: receipt._id,
          merchant: receipt.merchant,
          amount: receipt.amount,
          currency: receipt.currency,
          date: new Date(receipt.date),
          notes: receipt.notes ?? null,
          taxYear: receipt.taxYear,
          isDeductible: receipt.isDeductible,
          imageUrl: receipt.imageUrl ?? null,
          category: receipt.category ? { id: receipt.category.id as string, name: receipt.category.name } : null,
          categoryId: receipt.categoryId ?? null,
        }}
        categories={categories.map(c => ({ id: c._id, name: c.name }))}
      />
    </div>
  )
}
