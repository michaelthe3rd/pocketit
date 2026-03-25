"use client"
import Link from "next/link"
import { Check } from "lucide-react"
import { useUser } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"

const plans = [
  {
    id: "FREE",
    name: "Free",
    price: "$0",
    sub: "forever",
    tagline: "Visibility",
    features: ["5 AI scans per month", "Unlimited manual entry", "Pre-made categories", "Receipt list & history", "Mobile app"],
    cta: "Get started",
    href: "/sign-up",
    dark: false,
    comingSoon: false,
  },
  {
    id: "PLUS",
    name: "Plus",
    price: "$9.95",
    sub: "/mo",
    tagline: "Clarity & organization",
    features: ["30 AI scans per month", "Custom categories", "Search & filter receipts", "Edit receipts", "Monthly & category breakdown", "Spending trends", "Deductible tagging", "1 PDF export per year"],
    cta: "Start Plus",
    href: "/upgrade?plan=plus",
    dark: false,
    comingSoon: false,
  },
  {
    id: "PRO",
    name: "Pro",
    price: "$27.00",
    sub: "/mo",
    tagline: "Optimization & savings",
    features: ["Unlimited AI scans", "Advanced insights & tax summary", "Deduction summaries & estimated savings", "Unlimited CSV + PDF exports", "AI assistant", "Bulk editing & smart tags", "Priority support"],
    cta: "Start Pro",
    href: "/upgrade",
    dark: true,
    comingSoon: false,
  },
]

export default function PricingPage() {
  const { user, isSignedIn } = useUser()
  const sub = useQuery(api.subscriptions.getByClerkId, isSignedIn && user?.id ? { clerkId: user.id } : "skip")
  const currentPlan = sub?.plan ?? (isSignedIn ? "FREE" : null)

  return (
    <div className="py-24 px-5 max-w-5xl mx-auto">
      <div className="text-center mb-14">
        <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-3">Pricing</p>
        <h1 className="font-display text-4xl sm:text-5xl font-normal tracking-[-0.02em] text-[#1a1a1a] dark:text-white mb-2">
          Simple, transparent pricing
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400">Start free. No credit card required.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const isCurrent = currentPlan === plan.id
          const isPastTier =
            (plan.id === "FREE" && (currentPlan === "PLUS" || currentPlan === "PRO" || currentPlan === "BUSINESS")) ||
            (plan.id === "PLUS" && (currentPlan === "PRO" || currentPlan === "BUSINESS"))
          const cardCls = plan.dark
            ? "relative rounded-3xl p-8 flex flex-col bg-[#1a1a1a] text-white"
            : "relative rounded-3xl p-8 flex flex-col bg-white dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800"

          const card = (
            <div key={plan.id} className={cardCls}>
              {isCurrent && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span
                    className="font-display whitespace-nowrap"
                    style={{
                      fontStyle: "italic",
                      fontSize: "0.7rem",
                      padding: "3px 10px",
                      borderRadius: 999,
                      background: "linear-gradient(135deg, var(--accent-from), var(--accent-to))",
                      color: "#fff",
                      display: "inline-block",
                    }}
                  >
                    Current plan
                  </span>
                </div>
              )}

              {plan.comingSoon && (
                <div className="absolute top-5 right-5 bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 text-[10px] font-semibold px-2.5 py-1 rounded-full">Coming Soon</div>
              )}

              {plan.dark && !isCurrent && !plan.comingSoon && (
                <div className="absolute top-5 right-5 bg-white/10 text-white/60 text-[10px] font-semibold px-2.5 py-1 rounded-full">Popular</div>
              )}

              <p className={`font-semibold mb-0.5 ${plan.dark ? "text-white" : "text-[#1a1a1a] dark:text-white"}`}>{plan.name}</p>
              <p className={`text-xs mb-3 ${plan.dark ? "text-white/40" : "text-neutral-400"}`}>{plan.tagline}</p>
              <div className="flex items-baseline gap-1 mb-7">
                <span className={`font-display text-5xl font-normal tracking-[-0.03em] ${plan.dark ? "text-white" : "text-[#1a1a1a] dark:text-white"}`}>
                  {plan.price}
                </span>
                {plan.sub && <span className={`text-sm ${plan.dark ? "text-white/30" : "text-neutral-400"}`}>{plan.sub}</span>}
              </div>

              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map(f => (
                  <li key={f} className={`flex items-center gap-2.5 text-sm ${plan.dark ? "text-white/70" : "text-neutral-600 dark:text-neutral-400"}`}>
                    <Check className={`w-3.5 h-3.5 shrink-0 ${plan.dark ? "text-white/30" : "text-neutral-300 dark:text-neutral-600"}`} />
                    {f}
                  </li>
                ))}
              </ul>

              {plan.comingSoon ? (
                <button
                  disabled
                  className="block w-full text-center text-sm font-medium py-3 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-400 dark:text-neutral-600 cursor-not-allowed"
                >
                  Coming Soon
                </button>
              ) : isCurrent ? (
                <Link
                  href="/settings"
                  className={`block text-center text-sm font-medium py-3 rounded-full transition-colors ${
                    plan.dark
                      ? "bg-white text-[#1a1a1a] hover:bg-neutral-100"
                      : "border border-neutral-200 dark:border-neutral-700 text-[#1a1a1a] dark:text-white hover:bg-neutral-50 dark:hover:bg-white/5"
                  }`}
                >
                  Manage subscription
                </Link>
              ) : (
                <Link
                  href={isSignedIn ? plan.href : "/sign-up"}
                  className={`block text-center text-sm font-semibold py-3 rounded-full transition-colors ${
                    plan.dark
                      ? "bg-white text-[#1a1a1a] hover:bg-neutral-100"
                      : "border border-neutral-200 dark:border-neutral-700 text-[#1a1a1a] dark:text-white hover:bg-neutral-50 dark:hover:bg-white/5"
                  }`}
                >
                  {plan.cta}
                </Link>
              )}
            </div>
          )

          return plan.comingSoon || isPastTier ? (
            <div key={plan.id} className="relative opacity-50 pointer-events-none">
              {card}
            </div>
          ) : card
        })}
      </div>
    </div>
  )
}
