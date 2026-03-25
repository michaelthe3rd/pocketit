export interface OcrResult {
  merchant: string
  amount: number
  currency: string
  date: Date
  rawText: string
  confidence: number
  lineItems?: OcrLineItem[]
  rawData?: unknown
}

export interface OcrLineItem {
  description: string
  amount: number
  quantity?: number
}

export interface OcrProvider {
  processImage(imageBuffer: Buffer, mimeType: string): Promise<OcrResult>
}
