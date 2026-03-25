import { auth } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import Link from "next/link"

export default async function ExportsPage() {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const user = await convex.query(api.users.getByClerkId, { clerkId: clerkId! })
  if (!user) return null

  const planCtx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })
  const taxYear = new Date().getFullYear()

  const canExport = planCtx.limits.canExportCsv || planCtx.limits.canExportPdfLimited

  if (!canExport) {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center py-20">
        <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white mb-3">Exports — Plus Feature</h1>
        <p className="text-neutral-400 mb-6">Upgrade to Plus for a PDF export per year, or Pro for unlimited CSV and PDF exports.</p>
        <Link href="/upgrade" className="bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] px-6 py-3 rounded-xl text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors">Upgrade</Link>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white mb-6">Exports</h1>
      <div className="grid gap-4">
        {planCtx.limits.canExportCsv && (
          <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-6">
            <h2 className="font-medium text-[#1a1a1a] dark:text-white mb-1">CSV Export</h2>
            <p className="text-sm text-neutral-400 mb-4">Download all receipts for {taxYear} as a spreadsheet.</p>
            <a href={`/api/exports/csv?taxYear=${taxYear}`} className="bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] px-4 py-2 rounded-xl text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors inline-block">
              Download CSV
            </a>
          </div>
        )}
        {(planCtx.limits.canExportPdf || planCtx.limits.canExportPdfLimited) && (
          <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-1">
              <h2 className="font-medium text-[#1a1a1a] dark:text-white">PDF Export</h2>
              {planCtx.limits.canExportPdfLimited && !planCtx.limits.canExportPdf && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500">1 per year</span>
              )}
            </div>
            <p className="text-sm text-neutral-400 mb-4">
              {planCtx.limits.canExportPdfLimited && !planCtx.limits.canExportPdf
                ? `Download a formatted PDF report for ${taxYear}. Upgrade to Pro for unlimited exports.`
                : `Download a formatted PDF report for ${taxYear}.`}
            </p>
            <a href={`/api/exports/pdf?taxYear=${taxYear}`} className="border border-neutral-200 dark:border-neutral-700 text-[#1a1a1a] dark:text-white px-4 py-2 rounded-xl text-sm hover:bg-neutral-50 dark:hover:bg-white/[0.05] transition-colors inline-block">
              Download PDF
            </a>
          </div>
        )}
        {!planCtx.limits.canExportCsv && (
          <div className="bg-white dark:bg-[#1e1e26] border border-dashed border-neutral-200 dark:border-neutral-700 rounded-2xl p-6">
            <h2 className="font-medium text-[#1a1a1a] dark:text-white mb-1">CSV Export</h2>
            <p className="text-sm text-neutral-400 mb-4">Unlimited CSV exports are available on Pro.</p>
            <Link href="/upgrade" className="text-sm font-semibold text-[#1a1a1a] dark:text-white underline underline-offset-2">
              Upgrade to Pro →
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
