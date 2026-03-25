"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useUser } from "@clerk/nextjs"
import { useQuery, useMutation } from "convex/react"
import { api } from "@/lib/convex-api"
import Link from "next/link"

type Tab = "preferences" | "billing" | "notifications" | "data"

const TABS: { id: Tab; label: string }[] = [
  { id: "preferences",   label: "Preferences" },
  { id: "billing",       label: "Billing" },
  { id: "notifications", label: "Notifications" },
  { id: "data",          label: "Data & Privacy" },
]

const PLAN_LABELS: Record<string, string> = {
  FREE: "Free",
  PRO: "Pro",
  BUSINESS: "Business",
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  ACTIVE:    { label: "Active",      color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800" },
  TRIALING:  { label: "Trial",       color: "text-blue-600 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800" },
  PAST_DUE:  { label: "Past due",    color: "text-red-600 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800" },
  CANCELED:  { label: "Canceled",    color: "text-neutral-500 bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700" },
  INCOMPLETE:{ label: "Incomplete",  color: "text-orange-600 bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800" },
}

interface Props {
  profile: { name: string; email: string; avatarUrl: string; referralCode: string }
  billing: { plan: string; status: string; periodEnd: string | null; cancelAtPeriodEnd: boolean }
  credits: number
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="py-8 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-[#1a1a1a] dark:text-white">{title}</h2>
        {description && <p className="text-xs text-neutral-400 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  )
}

function Row({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-neutral-50 dark:border-neutral-800 last:border-0 overflow-hidden">
      <div className="min-w-0">
        <p className="text-sm text-[#1a1a1a] dark:text-white">{label}</p>
        {description && <p className="text-xs text-neutral-400 mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0 max-w-[55%] text-right truncate">{children}</div>
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-6 rounded-full transition-colors flex-shrink-0 ${checked ? "bg-[#1a1a1a] dark:bg-white" : "bg-neutral-200 dark:bg-neutral-700"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white dark:bg-[#1a1a1a] rounded-full shadow-sm transition-transform ${checked ? "translate-x-4" : ""}`} />
    </button>
  )
}

const cardCls = "bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl divide-y divide-neutral-50 dark:divide-neutral-800"

export function SettingsClient({ profile, billing, credits }: Props) {
  const router = useRouter()
  const { user } = useUser()
  const [activeTab, setActiveTab] = useState<Tab>("preferences")
  const [portalLoading, setPortalLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const isPro = billing.plan === "PRO" || billing.plan === "BUSINESS"
  const userData = useQuery(api.users.getByClerkId, user?.id ? { clerkId: user.id } : "skip")
  const updatePreferences = useMutation(api.users.updatePreferences)

  const currency    = userData?.currency     ?? "CAD"
  const taxYearStart = userData?.taxYearStart ?? "January"
  const dateFormat  = userData?.dateFormat   ?? "MM/DD/YYYY"

  function savePref(patch: { currency?: string; taxYearStart?: string; dateFormat?: string }) {
    if (user?.id) updatePreferences({ clerkId: user.id, ...patch })
  }

  const [notifs, setNotifs] = useState({
    receiptProcessed: true,
    weeklySummary: true,
    creditsLow: true,
    productUpdates: false,
    marketingEmails: false,
  })

  async function openBillingPortal() {
    setPortalLoading(true)
    try {
      const { url } = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnUrl: window.location.href }),
      }).then(r => r.json())
      window.location.href = url
    } catch {
      setPortalLoading(false)
    }
  }

  function copyReferral() {
    navigator.clipboard.writeText(profile.referralCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const statusBadge = STATUS_LABELS[billing.status] ?? STATUS_LABELS.ACTIVE

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white">Settings</h1>
        <p className="text-sm text-neutral-400 mt-0.5">Manage your account, billing, and preferences</p>
      </div>

      <div className="flex gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl mb-8 w-fit">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`font-display px-4 py-1.5 rounded-lg text-sm transition-colors ${
              activeTab === t.id
                ? "bg-white dark:bg-[#1e1e26] text-[#1a1a1a] dark:text-white shadow-sm"
                : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "preferences" && (
        <div>
          <Section title="App preferences" description="How PocketIt behaves for you">
            <div className={cardCls}>
              <Row label="Default currency" description="Used when adding receipts">
                <select
                  value={currency}
                  onChange={e => savePref({ currency: e.target.value })}
                  className="text-sm font-medium text-[#1a1a1a] dark:text-white bg-transparent border-none outline-none cursor-pointer"
                >
                  {["USD","CAD","EUR","GBP","AUD","JPY","CHF","NZD","SGD","HKD"].map(c => (
                    <option key={c} value={c} className="bg-white dark:bg-[#1e1e26]">{c}</option>
                  ))}
                </select>
              </Row>
              <Row label="Tax year start" description="When your fiscal year begins">
                <select
                  value={taxYearStart}
                  onChange={e => savePref({ taxYearStart: e.target.value })}
                  className="text-sm font-medium text-[#1a1a1a] dark:text-white bg-transparent border-none outline-none cursor-pointer"
                >
                  {["January","February","March","April","May","June","July","August","September","October","November","December"].map(m => (
                    <option key={m} value={m} className="bg-white dark:bg-[#1e1e26]">{m}</option>
                  ))}
                </select>
              </Row>
              <Row label="Date format" description="How dates appear across the app">
                <select
                  value={dateFormat}
                  onChange={e => savePref({ dateFormat: e.target.value })}
                  className="text-sm font-medium text-[#1a1a1a] dark:text-white bg-transparent border-none outline-none cursor-pointer"
                >
                  {["MM/DD/YYYY","DD/MM/YYYY","YYYY-MM-DD"].map(f => (
                    <option key={f} value={f} className="bg-white dark:bg-[#1e1e26]">{f}</option>
                  ))}
                </select>
              </Row>
            </div>
          </Section>

          <Section title="Referral" description="Earn free scan credits">
            <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5">
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">Share your code — you both get free scan credits when a friend signs up.</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 px-3 py-2 rounded-xl text-sm font-mono text-[#1a1a1a] dark:text-white truncate">
                  {profile.referralCode}
                </code>
                <button
                  onClick={copyReferral}
                  className="px-4 py-2 text-sm font-medium bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors flex-shrink-0"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          </Section>
        </div>
      )}

      {activeTab === "billing" && (
        <div>
          <Section title="Current plan" description="Your subscription and usage">
            <div className={cardCls}>
              <Row label="Plan" description="Your active subscription tier">
                <div className="flex items-center gap-2">
                  {billing.plan !== "FREE" ? (
                    <span
                      className="font-display select-none"
                      style={{
                        fontStyle: "italic",
                        fontSize: "0.75rem",
                        letterSpacing: "0.02em",
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: "linear-gradient(135deg, var(--accent-from), var(--accent-to))",
                        boxShadow: "0 0 0 1px color-mix(in srgb, var(--accent-from) 40%, transparent), 0 2px 8px color-mix(in srgb, var(--accent-from) 30%, transparent)",
                        color: "#fff",
                        display: "inline-block",
                      }}
                    >
                      {billing.plan === "BUSINESS" ? "Biz" : billing.plan === "PLUS" ? "Plus" : "Pro"}
                    </span>
                  ) : (
                    <span className="font-display select-none italic text-[0.75rem] tracking-wide px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-400 dark:text-white/45 ring-1 ring-neutral-200 dark:ring-white/10">
                      Free
                    </span>
                  )}
                  {billing.plan !== "FREE" && (
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusBadge.color}`}>{statusBadge.label}</span>
                  )}
                </div>
              </Row>
              <Row
                label="Scan credits"
                description={
                  billing.plan === "PRO" || billing.plan === "BUSINESS"
                    ? "Unlimited on Pro"
                    : billing.plan === "PLUS"
                    ? "30 credits per month"
                    : "5 credits per month"
                }
              >
                {billing.plan === "FREE" || billing.plan === "PLUS" ? (
                  <Link href="/upgrade" className="text-sm font-semibold text-[#1a1a1a] dark:text-white hover:underline underline-offset-2">
                    {credits} <span className="text-xs font-normal text-neutral-400">→ upgrade</span>
                  </Link>
                ) : (
                  <span className="text-sm font-semibold text-[#1a1a1a] dark:text-white">∞</span>
                )}
              </Row>
              {billing.periodEnd && (
                <Row label="Renewal date" description="Next billing cycle">
                  <span className="text-sm text-neutral-400">
                    {new Date(billing.periodEnd).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" })}
                  </span>
                </Row>
              )}
              {billing.cancelAtPeriodEnd && (
                <Row label="Cancellation" description="">
                  <span className="text-xs text-red-500 font-medium">Cancels at period end</span>
                </Row>
              )}
            </div>
          </Section>

          <Section title="Manage subscription" description="Update payment, view invoices, or cancel">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={openBillingPortal}
                disabled={portalLoading}
                className="flex-1 bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-40 transition-colors"
              >
                {portalLoading ? "Opening..." : "Open billing portal"}
              </button>
              {(billing.plan === "FREE" || billing.plan === "PLUS") && (
                <a
                  href="/upgrade"
                  className="flex-1 text-center bg-white dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-700 text-[#1a1a1a] dark:text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-white/[0.05] transition-colors"
                >
                  {billing.plan === "PLUS" ? "Upgrade to Pro" : "Upgrade"}
                </a>
              )}
            </div>
          </Section>
        </div>
      )}

      {activeTab === "notifications" && (
        <div>
          <Section title="Email notifications" description="Choose what we send to your inbox">
            <div className={cardCls}>
              <Row label="Receipt processed" description="When your scanned receipt is ready">
                <Toggle checked={notifs.receiptProcessed} onChange={v => setNotifs(p => ({ ...p, receiptProcessed: v }))} />
              </Row>
              <Row label="Weekly summary" description="A digest of your spending each week">
                <Toggle checked={notifs.weeklySummary} onChange={v => setNotifs(p => ({ ...p, weeklySummary: v }))} />
              </Row>
              <Row label="Low scan credits" description="When you have fewer than 2 credits left">
                <Toggle checked={notifs.creditsLow} onChange={v => setNotifs(p => ({ ...p, creditsLow: v }))} />
              </Row>
              <Row label="Product updates" description="New features and improvements">
                <Toggle checked={notifs.productUpdates} onChange={v => setNotifs(p => ({ ...p, productUpdates: v }))} />
              </Row>
              <Row label="Marketing emails" description="Tips, offers, and promotions">
                <Toggle checked={notifs.marketingEmails} onChange={v => setNotifs(p => ({ ...p, marketingEmails: v }))} />
              </Row>
            </div>
          </Section>
        </div>
      )}

      {activeTab === "data" && (
        <div>
          <Section title="Export your data" description="Download a copy of everything">
            <div className={cardCls}>
              <Row label="Export receipts (CSV)" description="All receipts as a spreadsheet">
                <a
                  href="/api/exports/csv"
                  className="text-sm font-medium text-[#1a1a1a] dark:text-white bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Download
                </a>
              </Row>
              <Row label="Export receipts (PDF)" description="Formatted report for tax filing">
                <a
                  href="/api/exports/pdf"
                  className="text-sm font-medium text-[#1a1a1a] dark:text-white bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Download
                </a>
              </Row>
            </div>
          </Section>

          <Section title="Privacy" description="How we handle your data">
            <div className={cardCls}>
              <Row label="Receipt images" description="Images are used only for OCR and then discarded">
                <span className="text-xs text-neutral-400">Not stored</span>
              </Row>
              <Row label="Data storage" description="Your receipt data is stored encrypted on Neon PostgreSQL">
                <span className="text-xs text-neutral-400">Encrypted</span>
              </Row>
            </div>
          </Section>

          <Section title="Danger zone" description="Irreversible account actions">
            <div className="bg-white dark:bg-[#1e1e26] border border-red-100 dark:border-red-900/40 rounded-2xl divide-y divide-red-50 dark:divide-red-900/20">
              <Row label="Delete all receipts" description="Permanently removes all your receipts and data">
                <button className="text-sm font-medium text-red-600 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-800 px-3 py-1.5 rounded-lg transition-colors">
                  Delete all
                </button>
              </Row>
              <Row label="Delete account" description="Permanently deletes your account and all associated data">
                <button className="text-sm font-medium text-red-600 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-800 px-3 py-1.5 rounded-lg transition-colors">
                  Delete account
                </button>
              </Row>
            </div>
          </Section>
        </div>
      )}
    </div>
  )
}
