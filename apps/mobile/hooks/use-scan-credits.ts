import { useState, useCallback, useEffect } from "react"
import { useAuth } from "@clerk/clerk-expo"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { createApiClient } from "@/lib/api/client"

type PlanName = "FREE" | "PLUS" | "PRO" | "BUSINESS"

interface PlanContext {
  balance: number
  plan: PlanName
  limits: { scanCredits: number | null; maxReceipts: number | null }
  resetAt: number | null
}

const CACHE_KEY = "pocketit:plan_context"

interface CachedPlan {
  plan: PlanName
  balance: number
  resetAt: number | null
  cachedAt: number
}

export function useScanCredits() {
  const { getToken, isLoaded } = useAuth()
  const [credits, setCredits] = useState<number>(0)
  const [plan, setPlan] = useState<PlanName>("FREE")
  const [resetAt, setResetAt] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  // Load from cache on mount so we never flash FREE incorrectly
  useEffect(() => {
    AsyncStorage.getItem(CACHE_KEY).then(raw => {
      if (!raw) return
      try {
        const cached: CachedPlan = JSON.parse(raw)
        setPlan(cached.plan)
        setCredits(cached.balance)
        setResetAt(cached.resetAt ?? null)
      } catch {}
    }).finally(() => setLoading(false))
  }, [])

  const fetch = useCallback(async () => {
    if (!isLoaded) return
    try {
      const client = createApiClient(getToken)
      const data = await client.get<PlanContext>("/api/scan-credits")
      setPlan(data.plan)
      setCredits(data.balance)
      setResetAt(data.resetAt ?? null)
      // Persist to cache so future cold starts show the correct plan
      const toCache: CachedPlan = { plan: data.plan, balance: data.balance, resetAt: data.resetAt ?? null, cachedAt: Date.now() }
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(toCache)).catch(() => {})
    } catch {
      // Network failed — keep whatever is already in state (from cache or previous fetch)
      // Do NOT reset to FREE
    }
  }, [getToken, isLoaded])

  const isPro = plan === "PRO" || plan === "BUSINESS"
  const planLabel = plan === "BUSINESS" ? "Business" : plan === "PRO" ? "Pro" : plan === "PLUS" ? "Plus" : "Free"

  return { credits, plan, planLabel, isPro, resetAt, loading, refetch: fetch }
}
