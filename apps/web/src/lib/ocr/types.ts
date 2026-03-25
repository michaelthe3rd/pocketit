export interface OcrResult {
  merchant: string
  amount: number
  currency: string
  date: Date
  rawText: string
  confidence: number
  lineItems?: Array<{ description: string; amount: number; quantity?: number }>
  suggestedCategory?: string | null
  notes?: string | null
  isDeductible?: boolean
  rawData?: unknown
}

export interface OcrProvider {
  processImage(imageBuffer: Buffer, mimeType: string): Promise<OcrResult>
}
