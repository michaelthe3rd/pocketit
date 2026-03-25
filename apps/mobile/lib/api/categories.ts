export function createCategoryApi(client: ReturnType<typeof import("./client").createApiClient>) {
  return {
    list: () => client.get<Array<{ id: string; name: string; color: string; isTaxDeductible: boolean; isSystem: boolean }>>("/api/categories"),
    create: (data: { name: string; slug: string; color: string }) => client.post("/api/categories", data),
    delete: (id: string) => client.del(`/api/categories/${id}`),
  }
}
