"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useUser, UserButton } from "@clerk/nextjs"
import { useTheme } from "next-themes"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"
import { useEffect, useState } from "react"
import { LayoutDashboard, Receipt, Tag, BarChart3, Download, Settings } from "lucide-react"
import { cn } from "@/lib/utils/cn"
import { PocketItLogo } from "@/components/brand/PocketItLogo"
import { useGradient } from "@/components/GradientProvider"

const MAIN_NAV = [
  { href: "/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
  { href: "/receipts",   label: "Receipts",   icon: Receipt },
  { href: "/categories", label: "Categories", icon: Tag },
  { href: "/insights",   label: "Insights",   icon: BarChart3 },
]

export function DynamicNav() {
  const pathname = usePathname()
  const { user } = useUser()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const sub = useQuery(api.subscriptions.getByClerkId, user?.id ? { clerkId: user.id } : "skip")
  const isPro = sub?.plan === "PRO" || sub?.plan === "BUSINESS"
  const { gradient, gradientFrom } = useGradient()

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-16px)] sm:w-auto flex justify-center">
      <nav
        className="flex items-center justify-between sm:justify-start gap-0 sm:gap-0.5 px-3 sm:px-1.5 py-1 rounded-[20px] bg-[#1a1a1a] w-full sm:w-auto"
        style={{
          boxShadow: "0 8px 40px rgba(0,0,0,0.4), 0 1px 0 rgba(255,255,255,0.07) inset, 0 0 0 1px rgba(255,255,255,0.07)",
        }}
      >
        {/* Logo */}
        <Link href="/" className="px-2 py-1.5 rounded-[14px] hover:bg-white/5 transition-colors flex items-center gap-1.5 shrink-0">
          <PocketItLogo size="sm" />
          {sub !== undefined && (
            <span
              className="font-display select-none hidden sm:inline-block"
              style={{
                fontStyle: "italic",
                fontSize: "0.75rem",
                letterSpacing: "0.02em",
                padding: "2px 8px",
                borderRadius: 999,
                background: isPro ? "linear-gradient(135deg, var(--accent-from), var(--accent-to))" : "rgba(255,255,255,0.08)",
                boxShadow: isPro
                  ? "0 0 0 1px color-mix(in srgb, var(--accent-from) 40%, transparent), 0 2px 8px color-mix(in srgb, var(--accent-from) 30%, transparent)"
                  : "0 0 0 1px rgba(255,255,255,0.1)",
                color: isPro ? "#fff" : "rgba(255,255,255,0.45)",
              }}
            >
              {sub?.plan === "BUSINESS" ? "Biz" : isPro ? "Pro" : "Free"}
            </span>
          )}
        </Link>

        {/* Divider — desktop only */}
        <div className="hidden sm:block w-px h-[18px] bg-white/[0.1] mx-1 flex-shrink-0" />

        {/* Main nav links — icons only on mobile, icons+labels on desktop */}
        {MAIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "font-display flex items-center gap-1.5 px-2.5 py-1.5 rounded-[14px] text-[13px] transition-all whitespace-nowrap select-none",
                active
                  ? "bg-white text-[#1a1a1a] shadow-sm"
                  : "text-white/50 hover:text-white/90 hover:bg-white/[0.07]"
              )}
              aria-label={label}
            >
              <Icon className="w-[14px] h-[14px] flex-shrink-0" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          )
        })}

        {/* Divider — desktop only */}
        <div className="hidden sm:block w-px h-[18px] bg-white/[0.1] mx-1 flex-shrink-0" />

        {/* Exports + Theme toggle + Settings — exports & settings hidden on mobile */}
        <Link
          href="/exports"
          className={cn(
            "hidden sm:flex items-center justify-center px-2.5 py-1.5 rounded-[14px] transition-all",
            pathname.startsWith("/exports")
              ? "bg-white text-[#1a1a1a] shadow-sm"
              : "text-white/50 hover:text-white/90 hover:bg-white/[0.07]"
          )}
          aria-label="Exports"
        >
          <Download className="w-[14px] h-[14px]" />
        </Link>

        <button
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="flex items-center justify-center px-2.5 py-1.5 rounded-[14px] text-white/50 hover:text-white/90 hover:bg-white/[0.07] transition-all"
          aria-label="Toggle theme"
        >
          {mounted && resolvedTheme === "dark" ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
        </button>

        <Link
          href="/settings"
          className={cn(
            "hidden sm:flex items-center justify-center px-2.5 py-1.5 rounded-[14px] transition-all",
            pathname.startsWith("/settings")
              ? "bg-white text-[#1a1a1a] shadow-sm"
              : "text-white/50 hover:text-white/90 hover:bg-white/[0.07]"
          )}
          aria-label="Settings"
        >
          <Settings className="w-[14px] h-[14px]" />
        </Link>

        {/* Divider — desktop only */}
        <div className="hidden sm:block w-px h-[18px] bg-white/[0.1] mx-1 flex-shrink-0" />

        {/* User avatar */}
        <div className="px-1.5 py-1 flex items-center">
          <UserButton userProfileUrl="/account" userProfileMode="navigation" />
        </div>
      </nav>
    </div>
  )
}
