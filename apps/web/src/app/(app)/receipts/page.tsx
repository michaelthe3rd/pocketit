import { auth } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { formatCurrency } from "@/lib/utils/currency"
import { PREVIEW_RECEIPTS } from "@/lib/preview-data"
import { PreviewBanner } from "@/components/layout/PreviewBanner"
import Link from "next/link"

export default async function ReceiptsPage({ searchParams }: { searchParams: Promise<{ page?: string; taxYear?: string }> }) {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const user = await convex.query(api.users.getByClerkId, { clerkId: clerkId! })
  if (!user) return null

  const params = await searchParams
  const taxYear = params.taxYear ? Number(params.taxYear) : undefined

  const { receipts: realReceipts, total: realTotal } = await convex.query(
    api.receipts.list,
    { userId: user._id, taxYear, pageSize: 100 },
  )

  const isPreview = realTotal === 0
  const total = isPreview ? PREVIEW_RECEIPTS.length : realTotal

  type Row = { key: string; href: string | null; merchant: string; amount: number; currency: string; dateStr: string; categoryName: string; isDeductible: boolean }
  const receipts: Row[] = isPreview
    ? PREVIEW_RECEIPTS.map(r => ({ key: r.id, href: null, merchant: r.merchant, amount: r.amount, currency: r.currency, dateStr: r.date.toLocaleDateString("en-CA"), categoryName: r.category?.name ?? "Uncategorized", isDeductible: r.isDeductible }))
    : realReceipts.map(r => ({ key: r._id, href: `/receipts/${r._id}`, merchant: r.merchant, amount: r.amount, currency: r.currency, dateStr: new Date(r.date).toLocaleDateString("en-CA"), categoryName: r.category?.name ?? "Uncategorized", isDeductible: r.isDeductible }))

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {isPreview && <PreviewBanner />}

      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white">
            Receipts <span className="text-neutral-300 dark:text-neutral-600 font-normal">({total})</span>
          </h1>
        </div>
        <Link href="/receipts/new" className="inline-flex items-center gap-2 bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] text-sm font-medium px-4 py-2 rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors">
          + New Receipt
        </Link>
      </div>

      <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl overflow-hidden">
        <div className="divide-y divide-neutral-50 dark:divide-neutral-800">
          {receipts.map(r => {
            const row = (
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#1a1a1a] dark:text-white truncate">{r.merchant}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {r.dateStr} · {r.categoryName}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-medium text-[#1a1a1a] dark:text-white text-sm">{formatCurrency(r.amount, r.currency)}</p>
                  {r.isDeductible && <p className="text-xs text-neutral-400 mt-0.5">Deductible</p>}
                </div>
              </div>
            )
            return r.href
              ? <Link key={r.key} href={r.href} className="block hover:bg-neutral-50 dark:hover:bg-white/[0.03] transition-colors">{row}</Link>
              : <div key={r.key}>{row}</div>
          })}
        </div>
      </div>
    </div>
  )
}
