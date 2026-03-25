import { useState, useCallback } from "react"
import { useAuth } from "@clerk/clerk-expo"
import { createApiClient } from "@/lib/api/client"
import { createCategoryApi } from "@/lib/api/categories"

export function useCategories() {
  const { getToken } = useAuth()
  const [categories, setCategories] = useState<Array<{ id: string; name: string; color: string; isTaxDeductible: boolean; isSystem: boolean }>>([])
  const [loading, setLoading] = useState(false)

  const fetch = useCallback(async () => {
    setLoading(true)
    try {
      const client = createApiClient(getToken)
      const api = createCategoryApi(client)
      setCategories(await api.list())
    } finally {
      setLoading(false)
    }
  }, [getToken])

  return { categories, loading, refetch: fetch }
}
