export interface ReceiptWithCategory {
  id: string
  userId: string
  categoryId: string | null
  merchant: string
  amount: string
  currency: string
  date: Date
  notes: string | null
  imageUrl: string | null
  imageKey: string | null
  ocrRawData: unknown
  ocrConfidence: number | null
  tags: string[]
  isDeductible: boolean
  taxYear: number
  /** undefined / "ready" = visible; "processing" = OCR done, pending user confirm */
  status?: "processing" | "ready"
  createdAt: Date
  updatedAt: Date
  category: {
    id: string
    name: string
    slug: string
    color: string
    icon: string | null
    isTaxDeductible: boolean
    deductibleRate: number
  } | null
}

export interface ReceiptFilters {
  search?: string
  categoryId?: string
  taxYear?: number
  isDeductible?: boolean
  startDate?: Date
  endDate?: Date
  page?: number
  pageSize?: number
}

export interface PaginatedReceipts {
  receipts: ReceiptWithCategory[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
