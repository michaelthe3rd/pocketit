import { useState, useCallback } from "react"
import { useAuth } from "@clerk/clerk-expo"
import { createApiClient } from "@/lib/api/client"
import { createReceiptApi } from "@/lib/api/receipts"
import type { ReceiptFilters, PaginatedReceipts } from "@pocketit/types"

export function useReceipts(initialFilters?: ReceiptFilters) {
  const { getToken, isLoaded, isSignedIn } = useAuth()
  const [data, setData] = useState<PaginatedReceipts | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async (filters?: ReceiptFilters) => {
    if (!isLoaded) {
      console.log("[useReceipts] skipped: auth not loaded yet")
      return
    }
    if (!isSignedIn) {
      console.log("[useReceipts] skipped: not signed in")
      return
    }

    setLoading(true)
    setError(null)
    console.log("[useReceipts] fetching with filters:", JSON.stringify(filters ?? initialFilters ?? {}))

    try {
      // Verify token is available before issuing the request.
      // On cold start Clerk can be `isLoaded=true` but the session
      // token hasn't been hydrated yet — getToken() returns null in
      // that window, which would produce a 401 that goes unreported.
      const token = await getToken()
      if (!token) {
        console.warn("[useReceipts] getToken() returned null — retrying after 500ms")
        await new Promise(r => setTimeout(r, 500))
        const retryToken = await getToken()
        if (!retryToken) {
          console.error("[useReceipts] getToken() still null after retry — aborting")
          setError("Session not ready. Pull down to retry.")
          return
        }
      }

      const client = createApiClient(getToken)
      const api = createReceiptApi(client)
      const result = await api.list(filters ?? initialFilters)
      console.log(`[useReceipts] success: ${result.total} receipts`)
      setData(result)
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load receipts"
      console.error("[useReceipts] error:", msg)
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [getToken, isLoaded, isSignedIn])

  return { data, loading, error, refetch: fetch }
}
