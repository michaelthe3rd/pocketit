"use client"
import Link from "next/link"
import { Check } from "lucide-react"
import { useUser } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"

const FREE_FEATURES = ["5 AI scans per month","Unlimited manual entry","Basic categories","Receipt search","Mobile app"]
const PRO_FEATURES  = ["Unlimited AI scans","CSV + PDF export","Tax insights & deductions","Custom categories","Priority support"]

export function HomePricingCards() {
  const { user, isSignedIn } = useUser()
  const sub = useQuery(api.subscriptions.getByClerkId, isSignedIn && user?.id ? { clerkId: user.id } : "skip")
  const isPro = sub?.plan === "PRO" || sub?.plan === "BUSINESS"

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {/* Free card — dimmed for pro users */}
      <div className={`bg-white dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-8 transition-opacity ${isPro ? "opacity-40 pointer-events-none select-none" : ""}`}>
        <p className="font-semibold mb-1">Free</p>
        <div className="flex items-baseline gap-1 mb-7">
          <span className="font-display text-5xl font-normal tracking-[-0.03em] text-[#1a1a1a] dark:text-white">$0</span>
          <span className="text-sm text-neutral-400">forever</span>
        </div>
        <ul className="space-y-3 mb-8">
          {FREE_FEATURES.map(f => (
            <li key={f} className="flex items-center gap-2.5 text-sm text-neutral-600 dark:text-neutral-400">
              <Check className="w-3.5 h-3.5 text-neutral-300 dark:text-neutral-600 shrink-0" />{f}
            </li>
          ))}
        </ul>
        <Link href="/sign-up" className="block text-center border border-neutral-200 dark:border-neutral-700 text-sm font-medium py-3 rounded-full hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors">
          Get started
        </Link>
      </div>

      {/* Pro card */}
      {isPro ? (
        <div className="bg-[#1a1a1a] text-white rounded-3xl p-8 relative">
          <div className="absolute top-5 right-5 bg-white/10 text-white/60 text-[10px] font-semibold px-2.5 py-1 rounded-full">
            Current plan
          </div>
          <p
            className="font-semibold mb-1"
            style={{
              background: "linear-gradient(135deg, var(--accent-from), var(--accent-to))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              display: "inline-block",
            }}
          >
            Pro
          </p>
          <div className="flex items-baseline gap-1 mb-7">
            <span
              className="font-display text-5xl font-normal tracking-[-0.03em]"
              style={{
                background: "linear-gradient(135deg, var(--accent-from), var(--accent-to))",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                display: "inline-block",
              }}
            >
              $27.00
            </span>
            <span className="text-white/30 text-sm">/mo</span>
          </div>
          <ul className="space-y-3 mb-8">
            {PRO_FEATURES.map(f => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-white/70">
                <Check className="w-3.5 h-3.5 text-white/30 shrink-0" />{f}
              </li>
            ))}
          </ul>
          <Link
            href="/settings/billing"
            className="block text-center bg-white text-[#1a1a1a] text-sm font-semibold py-3 rounded-full hover:bg-neutral-100 transition-colors"
          >
            Manage subscription
          </Link>
        </div>
      ) : (
        <div className="bg-[#1a1a1a] text-white rounded-3xl p-8 relative">
          <div className="absolute top-5 right-5 bg-white/10 text-white/70 text-[10px] font-semibold px-2.5 py-1 rounded-full">Popular</div>
          <p className="font-semibold mb-1">Pro</p>
          <div className="flex items-baseline gap-1 mb-7">
            <span className="font-display text-5xl font-normal tracking-[-0.03em]">$27.00</span>
            <span className="text-white/30 text-sm">/mo</span>
          </div>
          <ul className="space-y-3 mb-8">
            {PRO_FEATURES.map(f => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-white/70">
                <Check className="w-3.5 h-3.5 text-white/30 shrink-0" />{f}
              </li>
            ))}
          </ul>
          <Link href={isSignedIn ? "/upgrade" : "/sign-up"} className="block text-center bg-white text-[#1a1a1a] text-sm font-semibold py-3 rounded-full hover:bg-neutral-100 transition-colors">
            Start Pro
          </Link>
        </div>
      )}
    </div>
  )
}
