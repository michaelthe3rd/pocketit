"use client"
import { createContext, useContext, useEffect } from "react"
import { useUser } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/lib/convex-api"
import { FREE_GRADIENT, PRO_GRADIENT, FREE_COLOR } from "@/lib/gradients"

interface GradientCtx {
  gradient: string | null
  gradientFrom: string
  gradientTo: string
  isPro: boolean
}

const Ctx = createContext<GradientCtx>({
  gradient: `linear-gradient(135deg, ${PRO_GRADIENT.from}, ${PRO_GRADIENT.to})`,
  gradientFrom: PRO_GRADIENT.from,
  gradientTo: PRO_GRADIENT.to,
  isPro: false,
})

export function GradientProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser()
  const sub = useQuery(api.subscriptions.getByClerkId, user?.id ? { clerkId: user.id } : "skip")

  const isPro = sub?.plan === "PLUS" || sub?.plan === "PRO" || sub?.plan === "BUSINESS"

  const active = isPro ? PRO_GRADIENT : FREE_GRADIENT
  const gradient = !user ? null : `linear-gradient(135deg, ${active.from}, ${active.to})`
  const gradientFrom = active.from
  const gradientTo   = active.to

  useEffect(() => {
    document.documentElement.style.setProperty("--accent-from", gradientFrom)
    document.documentElement.style.setProperty("--accent-to", gradientTo)
  }, [gradientFrom, gradientTo])

  return <Ctx.Provider value={{ gradient, gradientFrom, gradientTo, isPro }}>{children}</Ctx.Provider>
}

export function useGradient() {
  return useContext(Ctx)
}

export { FREE_COLOR }
