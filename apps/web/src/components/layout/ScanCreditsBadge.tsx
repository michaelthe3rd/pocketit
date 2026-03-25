"use client"
import Link from "next/link"
import { useUser } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"

export function ScanCreditsBadge() {
  const { user } = useUser()
  const convexUser = useQuery(api.users.getByClerkId, user?.id ? { clerkId: user.id } : "skip")
  const balance   = useQuery(api.scanCredits.getBalance, convexUser?._id ? { userId: convexUser._id } : "skip")

  if (balance === undefined || balance === null) return null

  const color =
    balance === 0 ? "text-red-400"
    : balance <= 2 ? "text-amber-400"
    : "text-white/40"

  return (
    <Link
      href="/upgrade"
      className="flex items-center gap-1.5 px-3 py-1 rounded-[12px] hover:bg-white/[0.07] transition-colors group"
    >
      <span className={`text-[11px] font-medium tabular-nums transition-colors ${color}`}>
        {balance} scan{balance !== 1 ? "s" : ""} left
      </span>
      <span className="text-[11px] text-white/20 group-hover:text-white/40 transition-colors">
        · upgrade
      </span>
    </Link>
  )
}
