export function createBillingApi(client: ReturnType<typeof import("./client").createApiClient>) {
  return {
    createCheckout: (data: { priceId: string; successUrl: string; cancelUrl: string }) =>
      client.post<{ url: string }>("/api/billing/create-checkout", data),
    openPortal: (returnUrl: string) =>
      client.post<{ url: string }>("/api/billing/portal", { returnUrl }),
  }
}
