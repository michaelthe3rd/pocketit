"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { useUser, UserButton } from "@clerk/nextjs"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils/cn"
import { PocketItLogo } from "@/components/brand/PocketItLogo"
import { DynamicNav } from "./DynamicNav"

const NAV_LINKS = [
  { label: "Pricing",   href: "/pricing" },
  { label: "Dashboard", href: "/dashboard" },
]

export function MarketingNav() {
  const { isSignedIn } = useUser()
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (isSignedIn) return <DynamicNav />

  return (
    <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-16px)] sm:w-auto flex justify-center">
      <nav
        className="flex items-center gap-0.5 px-2 py-1 rounded-[24px] bg-[#1a1a1a]"
        style={{
          boxShadow: "0 8px 40px rgba(0,0,0,0.4), 0 1px 0 rgba(255,255,255,0.07) inset, 0 0 0 1px rgba(255,255,255,0.07)",
        }}
      >
        {/* Logo */}
        <Link href="/" className="px-2.5 py-1 rounded-[18px] mr-0.5 hover:bg-white/5 transition-colors">
          <PocketItLogo size="sm" />
        </Link>

        {/* Nav links — hidden on mobile */}
        <div className="hidden sm:flex items-center gap-0.5">
          <div className="w-px h-[18px] bg-white/[0.1] mx-1 flex-shrink-0" />
          {NAV_LINKS.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "px-3.5 py-2 rounded-[16px] text-[13px] font-medium transition-all whitespace-nowrap select-none",
                pathname === "/pricing" && href === "/pricing"
                  ? "bg-white text-[#1a1a1a] shadow-sm"
                  : "text-white/50 hover:text-white/90 hover:bg-white/[0.07]"
              )}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Divider */}
        <div className="w-px h-[18px] bg-white/[0.1] mx-1 flex-shrink-0" />

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="px-2.5 py-1.5 rounded-[14px] text-white/50 hover:text-white/90 hover:bg-white/[0.07] transition-all flex items-center justify-center"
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

        {/* Auth */}
        {isSignedIn ? (
          <div className="px-1.5 py-1 flex items-center">
            <UserButton userProfileUrl="/account" userProfileMode="navigation" />
          </div>
        ) : (
          <>
            <Link
              href="/sign-in"
              className="hidden sm:block px-3.5 py-2 rounded-[16px] text-[13px] font-medium text-white/50 hover:text-white/90 hover:bg-white/[0.07] transition-all whitespace-nowrap select-none"
            >
              Login
            </Link>
            <Link
              href="/sign-up"
              className="px-3.5 py-2 rounded-[16px] text-[13px] font-medium bg-white text-[#1a1a1a] hover:bg-white/90 shadow-sm transition-all whitespace-nowrap select-none"
            >
              <span className="sm:hidden">Sign up</span>
              <span className="hidden sm:inline">Get started</span>
            </Link>
          </>
        )}

      </nav>
    </div>
  )
}
