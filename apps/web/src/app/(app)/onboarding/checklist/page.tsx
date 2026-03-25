"use client"
import { useRouter } from "next/navigation"
import Link from "next/link"

const STEPS = [
  { key: "UPLOAD_FIRST_RECEIPT", label: "Upload your first receipt", reward: "+5 scan credits", href: "/receipts/new" },
  { key: "SET_FIRST_CATEGORY", label: "Create a category", reward: "+2 scan credits", href: "/categories" },
  { key: "CONNECT_REFERRAL", label: "Refer a friend", reward: "+3 scan credits", href: "/settings/profile" },
  { key: "COMPLETE_PROFILE", label: "Complete your profile", reward: "+2 scan credits", href: "/settings/profile" },
]

export default function OnboardingChecklistPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">You&apos;re set up!</h1>
          <p className="text-slate-600">Complete these steps to earn free scan credits.</p>
        </div>
        <div className="space-y-3 mb-6">
          {STEPS.map(({ key, label, reward, href }) => (
            <Link key={key} href={href} className="flex items-center gap-4 p-4 bg-white rounded-2xl border shadow-card hover:shadow-float transition-all">
              <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 text-sm font-bold">+</div>
              <div className="flex-1">
                <p className="font-medium text-slate-900 text-sm">{label}</p>
                <p className="text-xs text-brand-600 font-medium">{reward}</p>
              </div>
              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </Link>
          ))}
        </div>
        <button
          onClick={() => router.push("/dashboard")}
          className="w-full border border-slate-200 text-slate-700 py-3 rounded-xl font-medium hover:bg-slate-50"
        >
          Skip for now → Go to Dashboard
        </button>
      </div>
    </div>
  )
}
