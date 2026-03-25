import { auth } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { Id } from "@/lib/convex-api"
import { formatCurrency } from "@/lib/utils/currency"
import { PREVIEW_RECEIPTS, PREVIEW_CATEGORIES } from "@/lib/preview-data"
import { PreviewBanner } from "@/components/layout/PreviewBanner"
import Link from "next/link"
import { notFound } from "next/navigation"

export default async function CategoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const user = await convex.query(api.users.getByClerkId, { clerkId: clerkId! })
  if (!user) return null

  // Check if this is a preview category
  const previewCategory = PREVIEW_CATEGORIES.find(c => c.id === id)
  const isPreview = !!previewCategory

  let category: { id: string; name: string; color: string; isTaxDeductible: boolean } | null = null
  let receipts: Array<{ id: string; merchant: string; amount: number; currency: string; date: Date; isDeductible: boolean }> = []
  let total = 0
  let totalAmount = 0

  if (isPreview) {
    category = previewCategory
    const filtered = PREVIEW_RECEIPTS.filter(r => r.category.name === previewCategory.name)
    receipts = filtered.map(r => ({ ...r, date: r.date instanceof Date ? r.date : new Date(r.date) }))
    total = receipts.length
    totalAmount = receipts.reduce((s, r) => s + r.amount, 0)
  } else {
    let convexCategory = null
    try {
      convexCategory = await convex.query(api.categories.getById, { id: id as Id<"categories"> })
    } catch {
      notFound()
    }
    if (!convexCategory) notFound()
    category = { id: convexCategory._id, name: convexCategory.name, color: convexCategory.color, isTaxDeductible: convexCategory.isTaxDeductible }

    const result = await convex.query(
      api.receipts.list,
      { userId: user._id, categoryId: id as Id<"categories">, pageSize: 100 },
    )
    receipts = result.receipts.map(r => ({
      id: r._id,
      merchant: r.merchant,
      amount: r.amount,
      currency: r.currency,
      date: new Date(r.date),
      isDeductible: r.isDeductible,
    }))
    total = result.total
    totalAmount = receipts.reduce((s, r) => s + r.amount, 0)
  }

  const deductibleTotal = receipts.filter(r => r.isDeductible).reduce((s, r) => s + r.amount, 0)

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {isPreview && <PreviewBanner />}

      <div className="mb-8">
        <Link href="/categories" className="inline-flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-700 mb-4 transition-colors">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Categories
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex-shrink-0" style={{ backgroundColor: category!.color }} />
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a]">{category!.name}</h1>
            {category!.isTaxDeductible && <p className="text-xs text-neutral-400 mt-0.5">Tax deductible</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white border border-neutral-100 rounded-2xl p-4">
          <p className="text-xs text-neutral-400 mb-1">Receipts</p>
          <p className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a]">{total}</p>
        </div>
        <div className="bg-white border border-neutral-100 rounded-2xl p-4">
          <p className="text-xs text-neutral-400 mb-1">Total Spent</p>
          <p className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a]">{formatCurrency(totalAmount, "CAD")}</p>
        </div>
        <div className="bg-white border border-neutral-100 rounded-2xl p-4">
          <p className="text-xs text-neutral-400 mb-1">Deductible</p>
          <p className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a]">{formatCurrency(deductibleTotal, "CAD")}</p>
        </div>
      </div>

      <div className="bg-white border border-neutral-100 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-100">
          <h2 className="font-medium text-[#1a1a1a] text-sm">Receipts ({total})</h2>
        </div>
        <div className="divide-y divide-neutral-50">
          {receipts.map(r => {
            const row = (
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#1a1a1a] truncate">{r.merchant}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">{r.date.toLocaleDateString("en-CA")}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-medium text-[#1a1a1a] text-sm">{formatCurrency(r.amount, r.currency)}</p>
                  {r.isDeductible && <p className="text-xs text-neutral-400 mt-0.5">Deductible</p>}
                </div>
              </div>
            )
            return isPreview
              ? <div key={r.id}>{row}</div>
              : <Link key={r.id} href={`/receipts/${r.id}`} className="block hover:bg-neutral-50 transition-colors">{row}</Link>
          })}
          {receipts.length === 0 && (
            <div className="px-6 py-14 text-center">
              <p className="text-neutral-400 text-sm mb-4">No receipts in this category yet.</p>
              <Link href="/receipts/new" className="bg-[#1a1a1a] text-white text-sm px-4 py-2 rounded-xl hover:bg-neutral-800 transition-colors">
                Add receipt
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
