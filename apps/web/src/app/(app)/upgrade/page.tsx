"use client"
import { useState } from "react"
import { useUser } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"
import { Check } from "lucide-react"
import Link from "next/link"

const plans = [
  {
    id: "PLUS",
    name: "Plus",
    price: "$9.95",
    sub: "/mo",
    tagline: "Clarity & organization",
    features: [
      "30 AI scans per month",
      "Custom categories",
      "Search & filter receipts",
      "Edit receipts",
      "Monthly & category breakdown",
      "Spending trends",
      "Deductible tagging",
      "1 PDF export per year",
    ],
    dark: false,
    checkoutPlan: "plus",
  },
  {
    id: "PRO",
    name: "Pro",
    price: "$27.00",
    sub: "/mo",
    tagline: "Optimization & savings",
    features: [
      "Unlimited AI scans",
      "Advanced insights & tax summary",
      "Deduction summaries & estimated savings",
      "Unlimited CSV + PDF exports",
      "AI assistant",
      "Bulk editing & smart tags",
      "Priority support",
    ],
    dark: true,
    checkoutPlan: "pro",
  },
]

export default function UpgradePage() {
  const [loading, setLoading] = useState<"plus" | "pro" | null>(null)
  const { user } = useUser()
  const sub = useQuery(api.subscriptions.getByClerkId, user?.id ? { clerkId: user.id } : "skip")
  const currentPlan = sub?.plan ?? "FREE"

  async function checkout(plan: "plus" | "pro") {
    setLoading(plan)
    const { url } = await fetch("/api/billing/create-checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan, successUrl: `${window.location.origin}/settings/billing` }),
    }).then(r => r.json())
    window.location.href = url
  }

  const isOnPlus = currentPlan === "PLUS"
  const isOnPro = currentPlan === "PRO" || currentPlan === "BUSINESS"

  return (
    <div className="py-16 px-5 max-w-3xl mx-auto">
      <div className="text-center mb-12">
        <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-3">Upgrade</p>
        <h1 className="font-display text-4xl sm:text-5xl font-normal tracking-[-0.02em] text-[#1a1a1a] dark:text-white mb-2">
          {isOnPro ? "Your plan" : "Choose a plan"}
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400">
          {isOnPro
            ? "Manage your subscription in billing settings."
            : isOnPlus
            ? "Upgrade to Pro for unlimited scans, AI, and full tax optimization."
            : "Get organized with Plus or unlock everything with Pro."}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {plans.map((plan) => {
          const isCurrent = currentPlan === plan.id
          const isPastTier = plan.id === "PLUS" && isOnPro

          const card = (
            <div
              className={
                plan.dark
                  ? "relative rounded-3xl p-8 flex flex-col bg-[#1a1a1a] text-white"
                  : "relative rounded-3xl p-8 flex flex-col bg-white dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800"
              }
            >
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

              {plan.dark && !isCurrent && (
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

              {isCurrent ? (
                <Link
                  href="/settings/billing"
                  className={`block text-center text-sm font-medium py-3 rounded-full transition-colors ${
                    plan.dark
                      ? "bg-white text-[#1a1a1a] hover:bg-neutral-100"
                      : "border border-neutral-200 dark:border-neutral-700 text-[#1a1a1a] dark:text-white hover:bg-neutral-50 dark:hover:bg-white/5"
                  }`}
                >
                  Manage subscription
                </Link>
              ) : (
                <button
                  onClick={() => checkout(plan.checkoutPlan as "plus" | "pro")}
                  disabled={loading !== null}
                  className={`w-full text-center text-sm font-semibold py-3 rounded-full transition-colors disabled:opacity-50 ${
                    plan.dark
                      ? "bg-white text-[#1a1a1a] hover:bg-neutral-100"
                      : "border border-neutral-200 dark:border-neutral-700 text-[#1a1a1a] dark:text-white hover:bg-neutral-50 dark:hover:bg-white/5"
                  }`}
                >
                  {loading === plan.checkoutPlan ? "Redirecting…" : `Upgrade to ${plan.name}`}
                </button>
              )}
            </div>
          )

          return isPastTier ? (
            <div key={plan.id} className="relative opacity-40 pointer-events-none">
              {card}
            </div>
          ) : (
            <div key={plan.id} className="relative">
              {card}
            </div>
          )
        })}
      </div>
    </div>
  )
}
