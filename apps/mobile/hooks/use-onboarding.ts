import { useState, useCallback } from "react"
import { useAuth } from "@clerk/clerk-expo"
import { createApiClient } from "@/lib/api/client"
import { createOnboardingApi } from "@/lib/api/onboarding"

export function useOnboarding() {
  const { getToken } = useAuth()
  const [steps, setSteps] = useState<Array<{ step: string; completedAt: string | null }>>([])
  const [loading, setLoading] = useState(false)

  const fetchSteps = useCallback(async () => {
    setLoading(true)
    try {
      const client = createApiClient(getToken)
      const api = createOnboardingApi(client)
      setSteps(await api.getSteps())
    } finally {
      setLoading(false)
    }
  }, [getToken])

  const completeStep = useCallback(async (step: string) => {
    const client = createApiClient(getToken)
    const api = createOnboardingApi(client)
    await api.completeStep(step)
    await fetchSteps()
  }, [getToken, fetchSteps])

  return { steps, loading, fetchSteps, completeStep }
}
