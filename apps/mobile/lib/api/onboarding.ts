export function createOnboardingApi(client: ReturnType<typeof import("./client").createApiClient>) {
  return {
    getSteps: () => client.get<Array<{ step: string; completedAt: string | null }>>("/api/onboarding"),
    completeStep: (step: string) => client.post("/api/onboarding", { step }),
  }
}
