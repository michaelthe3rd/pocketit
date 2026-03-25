export function createInsightsApi(client: ReturnType<typeof import("./client").createApiClient>) {
  return {
    get: (taxYear?: number) => {
      const params = taxYear ? `?taxYear=${taxYear}` : ""
      return client.get<{
        taxSummary: { totalDeductible: number; byCategory: Record<string, number>; receiptCount: number }
        monthlySpend: Array<{ month: number; total: number }>
      }>(`/api/insights${params}`)
    },
  }
}
