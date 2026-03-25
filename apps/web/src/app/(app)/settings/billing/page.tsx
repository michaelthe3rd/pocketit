"use client"
import { useState } from "react"
import { useQuery } from "convex/react"
import { useUser } from "@clerk/nextjs"
import { api } from "@/lib/convex-api"
import Link from "next/link"

export default function BillingPage() {
  const { user } = useUser()
  const sub = useQuery(api.subscriptions.getByClerkId, user?.id ? { clerkId: user.id } : "skip")
  const [loading, setLoading] = useState(false)

  async function openPortal() {
    setLoading(true)
    const { url } = await fetch("/api/billing/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnUrl: window.location.href }),
    }).then(r => r.json())
    window.location.href = url
  }

  const plan = sub?.plan ?? "FREE"
  const status = sub?.status
  const periodEnd = sub?.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : null
  const isCanceling = sub?.cancelAtPeriodEnd

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Billing</h1>

      <div className="bg-white border rounded-2xl shadow-card p-6 mb-4">
        <h2 className="font-semibold text-slate-900 mb-4">Current Plan</h2>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl font-bold text-slate-900">{plan}</span>
          {status && (
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              status === "ACTIVE" ? "bg-green-100 text-green-700" :
              status === "TRIALING" ? "bg-blue-100 text-blue-700" :
              status === "PAST_DUE" ? "bg-red-100 text-red-700" :
              "bg-slate-100 text-slate-600"
            }`}>
              {status.replace("_", " ")}
            </span>
          )}
        </div>
        {periodEnd && (
          <p className="text-sm text-slate-600">
            {isCanceling ? `Cancels on ${periodEnd}` : `Renews on ${periodEnd}`}
          </p>
        )}
        {(plan === "FREE" || plan === "PLUS") && (
          <Link href="/upgrade" className="mt-4 inline-block bg-brand-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-brand-700">
            {plan === "PLUS" ? "Upgrade to Pro" : "Upgrade Plan"}
          </Link>
        )}
      </div>

      {plan !== "FREE" && (
        <div className="bg-white border rounded-2xl shadow-card p-6">
          <h2 className="font-semibold text-slate-900 mb-2">Manage Subscription</h2>
          <p className="text-sm text-slate-600 mb-4">Update payment method, view invoices, or cancel your plan.</p>
          <button onClick={openPortal} disabled={loading} className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-brand-700 disabled:opacity-50">
            {loading ? "Opening..." : "Open Billing Portal"}
          </button>
        </div>
      )}
    </div>
  )
}
