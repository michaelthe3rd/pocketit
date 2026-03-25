import { auth, clerkClient } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { AppShell } from "@/components/layout/AppShell"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")

  const clerk = await clerkClient()
  const clerkUser = await clerk.users.getUser(userId)
  const email = clerkUser.emailAddresses[0]?.emailAddress ?? ""

  const convex = getConvexClient()
  await convex.mutation(api.users.ensureUser, {
    clerkId: userId,
    email,
    name: `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || undefined,
    avatarUrl: clerkUser.imageUrl,
  })

  return <AppShell>{children}</AppShell>
}
