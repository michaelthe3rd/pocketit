"use client"
import Link from "next/link"

export function PreviewBanner({ href = "/receipts/new", label = "Add receipt" }: { href?: string; label?: string }) {
  return (
    <div className="mb-6 flex items-center gap-4 bg-white dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800 rounded-2xl px-5 py-3.5">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 rounded-lg tracking-wide uppercase flex-shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 dark:bg-neutral-500 inline-block" />
        Preview
      </span>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 flex-1">
        Sample data — add your first receipt to see real numbers here.
      </p>
      <Link
        href={href}
        className="flex-shrink-0 text-xs font-medium text-[#1a1a1a] dark:text-white bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-3 py-1.5 rounded-lg transition-colors"
      >
        {label} →
      </Link>
    </div>
  )
}
