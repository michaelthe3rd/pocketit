import { auth, currentUser } from "@clerk/nextjs/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"

export default async function ProfilePage() {
  const { userId: clerkId } = await auth()
  const convex = getConvexClient()
  const [clerkUser, user] = await Promise.all([
    currentUser(),
    convex.query(api.users.getByClerkId, { clerkId: clerkId! }),
  ])

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Profile</h1>
      <div className="bg-white border rounded-2xl shadow-card p-6 space-y-4">
        <div className="flex items-center gap-4">
          {clerkUser?.imageUrl && <img src={clerkUser.imageUrl} alt="Avatar" className="w-16 h-16 rounded-full" />}
          <div>
            <p className="font-semibold text-slate-900">{clerkUser?.firstName} {clerkUser?.lastName}</p>
            <p className="text-sm text-slate-500">{clerkUser?.emailAddresses[0]?.emailAddress}</p>
          </div>
        </div>
        {user?.referralCode && (
          <div className="pt-4 border-t">
            <p className="text-sm font-medium text-slate-700 mb-1">Your Referral Code</p>
            <code className="bg-slate-100 px-3 py-1.5 rounded-lg text-sm font-mono text-slate-700">{user.referralCode}</code>
          </div>
        )}
      </div>
    </div>
  )
}
