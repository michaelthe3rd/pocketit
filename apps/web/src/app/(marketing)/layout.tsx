import { MarketingNav } from "@/components/layout/MarketingNav"
import { BrandName } from "@/components/brand/BrandName"

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white dark:bg-[#1a1a22]">
      <MarketingNav />
      <main>{children}</main>
      <footer className="border-t border-neutral-100 dark:border-neutral-800 py-10 px-5">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-sm"><BrandName /></span>
          <div className="flex items-center gap-6">
            <a href="/pricing" className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors">Pricing</a>
            <a href="/sign-in" className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors">Sign in</a>
            <a href="/sign-up" className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors">Sign up</a>
          </div>
          <p className="text-xs text-neutral-400">© {new Date().getFullYear()} <BrandName /></p>
        </div>
      </footer>
    </div>
  )
}
