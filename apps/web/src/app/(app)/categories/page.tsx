import { auth } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { PREVIEW_CATEGORIES } from "@/lib/preview-data"
import { PreviewBanner } from "@/components/layout/PreviewBanner"
import { AddCategoryForm } from "./AddCategoryForm"
import Link from "next/link"

export default async function CategoriesPage() {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const user = await convex.query(api.users.getByClerkId, { clerkId: clerkId! })
  if (!user) return null

  const realCategories = await convex.query(api.categories.list, { userId: user._id })
  const normalized = realCategories.map(c => ({ id: c._id, name: c.name, color: c.color, isTaxDeductible: c.isTaxDeductible }))

  const isPreview = normalized.length === 0
  const categories = isPreview ? PREVIEW_CATEGORIES : normalized

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {isPreview && (
        <PreviewBanner
          href="/categories"
          label="Create a category"
        />
      )}

      <div className="mb-8">
        <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white">Categories</h1>
        <p className="text-sm text-neutral-400 mt-0.5">Organize your receipts by category</p>
      </div>

      <AddCategoryForm />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-6">
        {categories.map(c => (
          <Link key={c.id} href={`/categories/${c.id}`} className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-4 flex items-center gap-3 hover:border-neutral-200 dark:hover:border-neutral-700 hover:shadow-sm transition-all group">
            <div className="w-8 h-8 rounded-xl flex-shrink-0" style={{ backgroundColor: c.color }} />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[#1a1a1a] dark:text-white text-sm truncate">{c.name}</p>
              {c.isTaxDeductible && <p className="text-xs text-neutral-400 mt-0.5">Deductible</p>}
            </div>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0 text-neutral-300 dark:text-neutral-600 group-hover:text-neutral-500 dark:group-hover:text-neutral-400 transition-colors">
              <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  )
}
