import { auth } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { formatCurrency } from "@/lib/utils/currency"
import { PREVIEW_RECEIPTS as ALL_PREVIEW } from "@/lib/preview-data"
import { PreviewBanner } from "@/components/layout/PreviewBanner"
import Link from "next/link"

const PREVIEW_RECEIPTS = ALL_PREVIEW.slice(0, 5)

export default async function DashboardPage() {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const user = await convex.query(api.users.getByClerkId, { clerkId: clerkId! })
  if (!user) return null

  const taxYear = new Date().getFullYear()
  const [{ receipts: realReceipts, total: realTotal }, planCtx] = await Promise.all([
    convex.query(api.receipts.list, { userId: user._id, taxYear, pageSize: 5 }),
    convex.query(api.subscriptions.getPlanContext, { userId: user._id }),
  ])

  const isPreview = realTotal === 0
  const total = isPreview ? 12 : realTotal
  const totalSpend = isPreview ? 592.15 : realReceipts.reduce((s, r) => s + r.amount, 0)

  type Row = { key: string; href: string | null; merchant: string; amount: number; currency: string; date: Date; categoryName: string | null }
  const receipts: Row[] = isPreview
    ? PREVIEW_RECEIPTS.map(r => ({ key: r.id, href: null, merchant: r.merchant, amount: r.amount, currency: r.currency, date: r.date, categoryName: r.category?.name ?? null }))
    : realReceipts.map(r => ({ key: r._id, href: `/receipts/${r._id}`, merchant: r.merchant, amount: r.amount, currency: r.currency, date: new Date(r.date), categoryName: r.category?.name ?? null }))

  const isPro = planCtx.plan === "PRO" || planCtx.plan === "BUSINESS"
  const isPlus = planCtx.plan === "PLUS"
  const isPaid = isPro || isPlus
  const isUnlimited = isPro

  const stats = [
    { label: "Total Receipts",  value: total.toString() },
    { label: "This Year Spend", value: formatCurrency(totalSpend, "CAD") },
    { label: "Scan Credits",    value: isUnlimited ? "Unlimited" : planCtx.scanCreditsRemaining.toString() },
  ]

  const planLabel = planCtx.plan === "BUSINESS" ? "Biz" : isPro ? "Pro" : isPlus ? "Plus" : "Free"

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {isPreview && <PreviewBanner />}

      {!isPaid && (
        <div className="mb-6 flex items-center justify-between gap-4 bg-[#1a1a1a] dark:bg-white/[0.06] dark:border dark:border-white/10 text-white px-5 py-3.5 rounded-2xl">
          <p className="text-sm font-medium">Get organized with Plus — custom categories, search, and spending insights.</p>
          <Link href="/upgrade" className="shrink-0 bg-white dark:bg-white/10 dark:hover:bg-white/20 text-[#1a1a1a] dark:text-white text-xs font-semibold px-3.5 py-1.5 rounded-xl hover:bg-white/90 transition-colors">
            Upgrade
          </Link>
        </div>
      )}
      {isPlus && (
        <div className="mb-6 flex items-center justify-between gap-4 bg-[#1a1a1a] dark:bg-white/[0.06] dark:border dark:border-white/10 text-white px-5 py-3.5 rounded-2xl">
          <p className="text-sm font-medium">Unlock unlimited scans, AI assistant &amp; full tax optimization with Pro.</p>
          <Link href="/upgrade" className="shrink-0 bg-white dark:bg-white/10 dark:hover:bg-white/20 text-[#1a1a1a] dark:text-white text-xs font-semibold px-3.5 py-1.5 rounded-xl hover:bg-white/90 transition-colors">
            Go Pro
          </Link>
        </div>
      )}

      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white">Dashboard</h1>
          <p className="text-sm text-neutral-400 mt-0.5">{taxYear} overview</p>
        </div>
        <Link href="/receipts/new" className="inline-flex items-center gap-2 bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] text-sm font-medium px-4 py-2 rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors">
          + New Receipt
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {stats.map(({ label, value }) => (
          <div key={label} className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-4">
            <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-1">{label}</p>
            <p className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a] dark:text-white">{value}</p>
          </div>
        ))}
        {/* Plan card */}
        <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-4">
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-1">Plan</p>
          {isPaid ? (
            <span
              className="font-display font-semibold tracking-[-0.02em]"
              style={{
                fontSize: "1.25rem",
                background: "linear-gradient(135deg, var(--accent-from), var(--accent-to))",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                display: "inline-block",
                paddingBottom: "2px",
              }}
            >
              {planLabel}
            </span>
          ) : (
            <p className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a] dark:text-white">Free</p>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <h2 className="font-medium text-[#1a1a1a] dark:text-white text-sm">Recent Receipts</h2>
          <Link href="/receipts" className="text-xs text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors">View all →</Link>
        </div>
        <div className="divide-y divide-neutral-50 dark:divide-neutral-800">
          {receipts.map(r => {
            const row = (
              <div className="flex items-center justify-between px-6 py-3.5">
                <div>
                  <p className="font-medium text-[#1a1a1a] dark:text-white text-sm">{r.merchant}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {r.date.toLocaleDateString("en-CA")}
                    {r.categoryName && <> · {r.categoryName}</>}
                  </p>
                </div>
                <p className="font-medium text-[#1a1a1a] dark:text-white text-sm">{formatCurrency(r.amount, r.currency)}</p>
              </div>
            )
            return r.href
              ? <Link key={r.key} href={r.href} className="block hover:bg-neutral-50 dark:hover:bg-white/[0.03] transition-colors">{row}</Link>
              : <div key={r.key}>{row}</div>
          })}
          {receipts.length === 0 && (
            <div className="px-6 py-14 text-center">
              <p className="text-neutral-400 text-sm mb-4">No receipts yet.</p>
              <Link href="/receipts/new" className="bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] text-sm px-4 py-2 rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors">
                Add your first receipt
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
