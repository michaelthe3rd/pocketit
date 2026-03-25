import type { ReceiptFilters, PaginatedReceipts, ReceiptWithCategory } from "@pocketit/types"
import type { CreateReceiptInput, UpdateReceiptInput } from "@pocketit/validators"

export function createReceiptApi(client: ReturnType<typeof import("./client").createApiClient>) {
  return {
    list: (filters?: ReceiptFilters) => {
      const params = new URLSearchParams()
      if (filters?.page) params.set("page", String(filters.page))
      if (filters?.pageSize) params.set("pageSize", String(filters.pageSize))
      if (filters?.taxYear) params.set("taxYear", String(filters.taxYear))
      if (filters?.search) params.set("search", filters.search)
      if (filters?.categoryId) params.set("categoryId", filters.categoryId)
      return client.get<PaginatedReceipts>(`/api/receipts?${params}`)
    },
    get: (id: string) => client.get<ReceiptWithCategory>(`/api/receipts/${id}`),
    create: (data: CreateReceiptInput) => client.post<ReceiptWithCategory>("/api/receipts", data),
    update: (id: string, data: UpdateReceiptInput) => client.patch<ReceiptWithCategory>(`/api/receipts/${id}`, data),
    delete: (id: string) => client.del(`/api/receipts/${id}`),
    getUploadUrl: (mimeType: string) => client.post<{ uploadUrl: string; objectKey: string }>("/api/receipts/upload-url", { mimeType }),
    ocr: (objectKey: string) => client.post<{ merchant: string; amount: number; currency: string; date: string }>("/api/receipts/ocr", { objectKey }),
  }
}
