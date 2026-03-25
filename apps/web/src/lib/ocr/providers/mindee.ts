import type { OcrProvider, OcrResult } from "../types"
import { normalizeOcrResult } from "../normalizer"

export class MindeeProvider implements OcrProvider {
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async processImage(imageBuffer: Buffer, mimeType: string): Promise<OcrResult> {
    const formData = new FormData()
    const blob = new Blob([imageBuffer.buffer.slice(imageBuffer.byteOffset, imageBuffer.byteOffset + imageBuffer.byteLength) as ArrayBuffer], { type: mimeType })
    formData.append("document", blob, "receipt")

    const response = await fetch("https://api.mindee.net/v1/products/mindee/expense_receipts/v5/predict", {
      method: "POST",
      headers: { Authorization: `Token ${this.apiKey}` },
      body: formData,
    })

    if (!response.ok) throw new Error(`Mindee API error: ${response.status}`)

    const data = await response.json()
    const doc = data.document?.inference?.prediction

    return normalizeOcrResult({
      merchant: doc?.supplier_name?.value ?? "",
      amount: doc?.total_amount?.value ?? 0,
      currency: doc?.locale?.currency ?? "USD",
      date: doc?.date?.value ? new Date(doc.date.value) : new Date(),
      confidence: doc?.total_amount?.confidence ?? 0,
      rawText: data.document?.ocr?.mvision_v1?.pages?.[0]?.all_words?.map((w: { value: string }) => w.value).join(" ") ?? "",
      rawData: data,
    })
  }
}
