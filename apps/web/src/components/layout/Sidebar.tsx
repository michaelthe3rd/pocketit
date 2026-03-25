"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { UserButton } from "@clerk/nextjs"
import { LayoutDashboard, Receipt, Tag, BarChart3, Download, Settings } from "lucide-react"
import { BrandName } from "@/components/brand/BrandName"
import { cn } from "@/lib/utils/cn"

const NAV = [
  { href: "/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
  { href: "/receipts",   label: "Receipts",   icon: Receipt },
  { href: "/categories", label: "Categories", icon: Tag },
  { href: "/insights",   label: "Insights",   icon: BarChart3 },
  { href: "/exports",    label: "Exports",    icon: Download },
]

export function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="w-56 bg-white dark:bg-[#16161e] border-r border-neutral-100 dark:border-neutral-800 flex flex-col min-h-screen sticky top-0">
      <div className="px-5 h-14 flex items-center border-b border-neutral-100 dark:border-neutral-800">
        <span className="text-[15px]"><BrandName /></span>
      </div>
      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors",
              pathname.startsWith(href)
                ? "bg-neutral-100 dark:bg-white/10 text-[#1a1a1a] dark:text-white font-medium"
                : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-white/[0.05] hover:text-[#1a1a1a] dark:hover:text-white"
            )}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="p-3 border-t border-neutral-100 dark:border-neutral-800 space-y-0.5">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors w-full",
            pathname.startsWith("/settings")
              ? "bg-neutral-100 dark:bg-white/10 text-[#1a1a1a] dark:text-white font-medium"
              : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-white/[0.05] hover:text-[#1a1a1a] dark:hover:text-white"
          )}
        >
          <Settings className="w-4 h-4 flex-shrink-0" />
          Settings
        </Link>
        <div className="flex justify-center py-2">
          <UserButton  />
        </div>
      </div>
    </aside>
  )
}
