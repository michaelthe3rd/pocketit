import { auth } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { formatCurrency } from "@/lib/utils/currency"
import { PREVIEW_MONTHLY, PREVIEW_TAX_SUMMARY } from "@/lib/preview-data"
import { PreviewBanner } from "@/components/layout/PreviewBanner"
import { SpendingChart } from "@/components/insights/SpendingChart"
import Link from "next/link"

export default async function InsightsPage() {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const user = await convex.query(api.users.getByClerkId, { clerkId: clerkId! })
  if (!user) return null

  const planCtx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })

  if (!planCtx.limits.canViewBasicInsights) {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center py-20">
        <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white mb-3">Insights — Plus Feature</h1>
        <p className="text-neutral-400 mb-6">Upgrade to Plus to see your monthly spending breakdown, category trends, and more.</p>
        <Link href="/upgrade" className="bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] px-6 py-3 rounded-xl text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors">Upgrade to Plus</Link>
      </div>
    )
  }

  const canViewAdvancedInsights = planCtx.limits.canViewInsights

  const taxYear = new Date().getFullYear()
  const [realSummary, realMonthly] = await Promise.all([
    convex.query(api.insights.getTaxSummary, { userId: user._id, taxYear }),
    convex.query(api.insights.getMonthlySpend, { userId: user._id, taxYear }),
  ])

  const isPreview = realSummary.receiptCount === 0

  const summary = isPreview ? PREVIEW_TAX_SUMMARY : {
    totalSpend: realSummary.totalSpend,
    totalDeductible: realSummary.totalDeductible,
    receiptCount: realSummary.receiptCount,
    deductibleCount: realSummary.deductibleCount,
    byCategory: realSummary.byCategory,
  }

  const monthly = isPreview ? PREVIEW_MONTHLY : realMonthly

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white">Insights</h1>
          <p className="text-sm text-neutral-400 mt-0.5">{taxYear} overview</p>
        </div>
      </div>

      {isPreview && <PreviewBanner />}

      <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 ${isPreview ? "opacity-80" : ""}`}>
        {[
          { label: "Total Spend",      value: formatCurrency(summary.totalSpend ?? 0, "CAD"), show: true },
          { label: "Total Receipts",   value: summary.receiptCount.toString(), show: true },
          { label: "Total Deductible", value: formatCurrency(summary.totalDeductible, "CAD"), show: canViewAdvancedInsights },
          { label: "Deductible Items", value: summary.deductibleCount?.toString() ?? "—", show: canViewAdvancedInsights },
        ].filter(s => s.show).map(({ label, value }) => (
          <div key={label} className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-4">
            <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-1">{label}</p>
            <p className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a] dark:text-white">{value}</p>
          </div>
        ))}
        {!canViewAdvancedInsights && (
          <div className="bg-white dark:bg-[#1e1e26] border border-dashed border-neutral-200 dark:border-neutral-700 rounded-2xl p-4 flex flex-col justify-between col-span-2">
            <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-1">Tax Deduction Summary</p>
            <p className="text-sm text-neutral-400 mb-2">Upgrade to Pro for deduction totals, estimated tax savings, and auto-detection.</p>
            <Link href="/upgrade" className="text-xs font-semibold text-[#1a1a1a] dark:text-white underline underline-offset-2">Upgrade to Pro →</Link>
          </div>
        )}
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${isPreview ? "opacity-80" : ""}`}>
        <SpendingChart data={monthly.map((m: { month: string; total: number; deductible?: number }) => ({
          month: m.month,
          total: m.total,
          deductible: m.deductible ?? 0,
        }))} />

        <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-6">
          <h2 className="font-medium text-[#1a1a1a] dark:text-white text-sm mb-5">By Category</h2>
          <div className="space-y-3">
            {summary.byCategory.map((cat) => {
              const pct = Math.round((cat.total / (summary.totalSpend ?? 1)) * 100)
              return (
                <div key={cat.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-[#1a1a1a] dark:text-white font-medium">{cat.name}</span>
                    <span className="text-xs text-neutral-400">{formatCurrency(cat.total, "CAD")}</span>
                  </div>
                  <div className="h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg, var(--accent-from), var(--accent-to))" }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
