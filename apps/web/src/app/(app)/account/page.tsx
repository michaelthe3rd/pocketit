"use client"
import { useRef, useState } from "react"
import { useUser, useClerk } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"
import { Camera, Mail, Shield, Loader2, LogOut, Trash2, Bell, Key, UserCircle } from "lucide-react"

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-3xl overflow-hidden ${className}`}>
      {children}
    </div>
  )
}

function CardHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="px-6 py-4 border-b border-neutral-50 dark:border-neutral-800">
      <p className="text-sm font-semibold text-[#1a1a1a] dark:text-white">{title}</p>
      {description && <p className="text-xs text-neutral-400 mt-0.5">{description}</p>}
    </div>
  )
}

function Row({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-neutral-50 dark:border-neutral-800 last:border-0">
      <div className="min-w-0">
        <p className="text-sm text-[#1a1a1a] dark:text-white">{label}</p>
        {description && <p className="text-xs text-neutral-400 mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

export default function AccountPage() {
  const { user, isLoaded } = useUser()
  const { signOut } = useClerk()
  const fileRef = useRef<HTMLInputElement>(null)
  const sub = useQuery(api.subscriptions.getByClerkId, user?.id ? { clerkId: user.id } : "skip")

  const [firstName, setFirstName] = useState(user?.firstName ?? "")
  const [lastName,  setLastName]  = useState(user?.lastName  ?? "")
  const [saving,    setSaving]    = useState(false)
  const [saved,     setSaved]     = useState(false)
  const [uploading, setUploading] = useState(false)

  const [notifs, setNotifs] = useState({
    receiptProcessed: true,
    weeklySummary: true,
    creditsLow: true,
    productUpdates: false,
  })

  if (!isLoaded || !user) return null

  async function saveProfile() {
    setSaving(true)
    try {
      await user!.update({ firstName, lastName })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  async function handleAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try { await user!.setProfileImage({ file }) }
    finally { setUploading(false) }
  }

  const email    = user.primaryEmailAddress?.emailAddress ?? ""
  const initials = `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || "?"
  const isPro    = sub?.plan === "PRO" || sub?.plan === "BUSINESS"
  const joinedAt = new Date(user.createdAt!).toLocaleDateString("en-CA", { year: "numeric", month: "long" })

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

  return (
    <div className="min-h-screen bg-[#fafaf9] dark:bg-[#1a1a22] py-16 px-5">
      <div className="max-w-2xl mx-auto space-y-5">

        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a] dark:text-white">Account</h1>
          <p className="text-sm text-neutral-400 mt-0.5">Manage your profile, preferences, and security</p>
        </div>

        {/* ── Profile hero ── */}
        <Card>
          {/* Cover strip */}
          <div className="h-24 bg-gradient-to-br from-neutral-100 to-neutral-200 dark:from-neutral-800 dark:to-neutral-900" />

          <div className="px-6 pb-6">
            {/* Avatar row */}
            <div className="flex items-end justify-between -mt-10 mb-5">
              <div className="relative">
                {user.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.imageUrl} alt="" className="w-20 h-20 rounded-full object-cover ring-4 ring-white dark:ring-[#111]" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-neutral-200 dark:bg-neutral-700 ring-4 ring-white dark:ring-[#111] flex items-center justify-center text-2xl font-semibold text-neutral-500">
                    {initials}
                  </div>
                )}
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="absolute bottom-0 right-0 w-7 h-7 bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] rounded-full flex items-center justify-center shadow-md hover:scale-105 transition-transform disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
              </div>

              <div className="flex items-center gap-2 mb-1">
                {isPro && (
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.08em", padding: "3px 10px", borderRadius: 999, background: "linear-gradient(135deg, #a855f7, #6366f1)", boxShadow: "0 0 0 1px rgba(168,85,247,0.4), 0 2px 8px rgba(168,85,247,0.3)", color: "#fff" }}>
                    {sub?.plan}
                  </span>
                )}
                <span className="text-xs text-neutral-400">Member since {joinedAt}</span>
              </div>
            </div>

            {/* Name + email display */}
            <p className="text-lg font-semibold text-[#1a1a1a] dark:text-white leading-tight">{user.fullName || "—"}</p>
            <p className="text-sm text-neutral-400 mb-6">{email}</p>

            {/* Editable name fields */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">First name</label>
                <input
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  className="w-full text-sm text-[#1a1a1a] dark:text-white bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2.5 outline-none focus:border-neutral-400 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">Last name</label>
                <input
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  className="w-full text-sm text-[#1a1a1a] dark:text-white bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3.5 py-2.5 outline-none focus:border-neutral-400 transition-colors"
                />
              </div>
            </div>

            <button
              onClick={saveProfile}
              disabled={saving}
              className="w-full bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] text-sm font-semibold py-2.5 rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? "Saved ✓" : "Save changes"}
            </button>
          </div>
        </Card>

        {/* ── Email ── */}
        <Card>
          <CardHeader title="Email addresses" description="Used for sign-in and notifications" />
          {user.emailAddresses.map(addr => (
            <Row key={addr.id} label={addr.emailAddress}>
              {addr.id === user.primaryEmailAddressId
                ? <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500">Primary</span>
                : <span className="text-[11px] text-neutral-400">Secondary</span>
              }
            </Row>
          ))}
        </Card>

        {/* ── Security ── */}
        <Card>
          <CardHeader title="Security" />
          <Row label="Password" description="Change your login password">
            <button className="text-xs font-medium text-neutral-500 hover:text-[#1a1a1a] dark:hover:text-white transition-colors flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5" /> Change
            </button>
          </Row>
          <Row label="Two-factor authentication" description="Add an extra layer of security">
            <span className="text-xs text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full">
              {user.twoFactorEnabled ? "Enabled" : "Off"}
            </span>
          </Row>
          <Row label="Active sessions" description="Devices currently signed in">
            <span className="text-xs text-neutral-400">{user.externalAccounts.length + 1} device{user.externalAccounts.length !== 0 ? "s" : ""}</span>
          </Row>
        </Card>

        {/* ── Notifications ── */}
        <Card>
          <CardHeader title="Notifications" description="Choose what PocketIt sends you" />
          <Row label="Receipt processed" description="When your scanned receipt is ready">
            <Toggle checked={notifs.receiptProcessed} onChange={v => setNotifs(p => ({ ...p, receiptProcessed: v }))} />
          </Row>
          <Row label="Weekly spending summary" description="A digest of your spending each week">
            <Toggle checked={notifs.weeklySummary} onChange={v => setNotifs(p => ({ ...p, weeklySummary: v }))} />
          </Row>
          <Row label="Low scan credits" description="When you have fewer than 2 credits left">
            <Toggle checked={notifs.creditsLow} onChange={v => setNotifs(p => ({ ...p, creditsLow: v }))} />
          </Row>
          <Row label="Product updates" description="New features and improvements">
            <Toggle checked={notifs.productUpdates} onChange={v => setNotifs(p => ({ ...p, productUpdates: v }))} />
          </Row>
        </Card>

        {/* ── Connected accounts ── */}
        <Card>
          <CardHeader title="Connected accounts" description="Third-party sign-in providers" />
          {user.externalAccounts.length > 0 ? user.externalAccounts.map(acct => (
            <Row key={acct.id} label={acct.provider.charAt(0).toUpperCase() + acct.provider.slice(1)} description={acct.emailAddress}>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-green-50 dark:bg-green-900/20 text-green-600 border border-green-200 dark:border-green-800">Connected</span>
            </Row>
          )) : (
            <div className="px-6 py-5 text-sm text-neutral-400">No connected accounts</div>
          )}
        </Card>

        {/* ── Account actions ── */}
        <Card>
          <CardHeader title="Account" />
          <Row label="Sign out" description="Sign out of your account on this device">
            <button
              onClick={() => signOut({ redirectUrl: "/" })}
              className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#1a1a1a] dark:hover:text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </Row>
          <Row label="Delete account" description="Permanently delete your account and all data">
            <button className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-600 transition-colors">
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </Row>
        </Card>

      </div>
    </div>
  )
}
