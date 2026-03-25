"use client"
import Link from "next/link"
import { useUser } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"

export function HeroScansBadge() {
  const { user, isSignedIn } = useUser()
  const sub         = useQuery(api.subscriptions.getByClerkId, isSignedIn && user?.id ? { clerkId: user.id } : "skip")
  const convexUser  = useQuery(api.users.getByClerkId,         isSignedIn && user?.id ? { clerkId: user.id } : "skip")
  const balance     = useQuery(api.scanCredits.getBalance,     convexUser?._id ? { userId: convexUser._id } : "skip")

  const isPro = sub?.plan === "PRO" || sub?.plan === "BUSINESS"
  if (isPro) return null

  const dot = (
    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "linear-gradient(135deg, var(--accent-from), var(--accent-to))" }} />
  )

  // Signed-in free user with known balance
  if (isSignedIn && balance !== undefined && balance !== null) {
    const low = balance <= 2
    return (
      <Link
        href="/upgrade"
        className="inline-flex items-center gap-2 bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-400 text-xs font-medium px-3 py-1.5 rounded-full mb-8 hover:border-neutral-300 dark:hover:border-white/20 transition-colors"
      >
        {dot}
        <span className={low ? "text-amber-500 dark:text-amber-400" : undefined}>
          {balance} scan{balance !== 1 ? "s" : ""} left
        </span>
        <span className="text-neutral-300 dark:text-white/20">·</span>
        upgrade to Pro for unlimited
      </Link>
    )
  }

  // Guest or loading
  return (
    <div className="inline-flex items-center gap-2 bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-400 text-xs font-medium px-3 py-1.5 rounded-full mb-8">
      {dot}
      5 free scans — sign up now!
    </div>
  )
}
