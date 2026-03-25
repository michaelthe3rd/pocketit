import type { OcrProvider, OcrResult } from "../types"
import { normalizeOcrResult } from "../normalizer"

export class GoogleVisionProvider implements OcrProvider {
  async processImage(imageBuffer: Buffer, _mimeType: string): Promise<OcrResult> {
    const base64 = imageBuffer.toString("base64")
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${process.env.GOOGLE_CLOUD_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requests: [{ image: { content: base64 }, features: [{ type: "TEXT_DETECTION" }] }],
        }),
      }
    )
    const data = await response.json()
    const text = data.responses?.[0]?.fullTextAnnotation?.text ?? ""

    return normalizeOcrResult({
      merchant: extractMerchant(text),
      amount: extractAmount(text),
      date: extractDate(text),
      currency: "USD",
      rawText: text,
      confidence: 0.7,
      rawData: data,
    })
  }
}

function extractMerchant(text: string): string {
  return text.split("\n")[0]?.trim() ?? "Unknown"
}

function extractAmount(text: string): number {
  const match = text.match(/total[:\s]+\$?([\d,]+\.?\d*)/i)
  if (match) return parseFloat(match[1].replace(",", ""))
  const amounts = [...text.matchAll(/\$?([\d,]+\.\d{2})/g)].map(m => parseFloat(m[1].replace(",", "")))
  return amounts.length ? Math.max(...amounts) : 0
}

function extractDate(text: string): Date {
  const match = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/)
  if (match) return new Date(`${match[3]}-${match[1].padStart(2,"0")}-${match[2].padStart(2,"0")}`)
  return new Date()
}
