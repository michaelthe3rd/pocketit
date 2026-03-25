import Anthropic from "@anthropic-ai/sdk"
import type { OcrProvider, OcrResult } from "../types"

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `You are a receipt data extractor. Read the receipt image carefully and return valid JSON only — no markdown, no explanation.

Return this exact shape:
{
  "merchant": "Store name",
  "amount": 12.34,
  "currency": "USD",
  "date": "YYYY-MM-DD",
  "notes": "Brief description if helpful, e.g. 'Business lunch with client' or 'Flight to NYC'",
  "category": "one of: general, travel, groceries, meals, utilities, office, healthcare, transport, entertainment, shopping",
  "isDeductible": false,
  "lineItems": [
    { "description": "Item name", "amount": 4.99, "quantity": 1 }
  ],
  "rawText": "full text from receipt"
}

Rules:
- amount: the total the customer actually paid. Use common sense — if you see a subtotal line AND separate tax lines (GST, HST, PST, QST, VAT), add them together. Example: subtotal $25.00 + GST $1.19 = 26.19. If there's a single "Total" or "Amount Due" line that already includes tax, use it directly. Never return a pre-tax subtotal when tax lines are also shown.
- currency: CAD for Canadian receipts (look for $, CAD, GST/HST clues), otherwise the 3-letter ISO code. Default USD if unclear.
- date: YYYY-MM-DD format
- notes: short plain-English description only if it adds useful context beyond the merchant name. Null if obvious.
- category: use context clues from the full receipt, not just the merchant name. If you see pump, litre, L@, fuel, unleaded, diesel, gasoline, or a price-per-litre — use "transport" regardless of the merchant (e.g. Co-op and Costco have gas bars). Use "groceries" only for food/household items with no fuel indicators.
- isDeductible: true for clear business expenses (office supplies, business meals, work travel, professional services). False for personal purchases.
- lineItems: only if individual items are clearly listed on the receipt
- rawText: complete verbatim text from the receipt
- Use null for any field not found`

export class ClaudeVisionProvider implements OcrProvider {
  async processImage(imageBuffer: Buffer, mimeType: string): Promise<OcrResult> {
    const validMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const
    type ValidMimeType = typeof validMimeTypes[number]

    const base64 = imageBuffer.toString("base64")
    const mediaType: ValidMimeType = validMimeTypes.includes(mimeType as ValidMimeType)
      ? (mimeType as ValidMimeType)
      : "image/jpeg"

    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1536,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: base64 },
            },
            { type: "text", text: "Extract the receipt data from this image. If you see a subtotal and any tax lines (GST/HST/PST/VAT), add them together for the amount field." },
          ],
        },
      ],
    })

    const raw = message.content[0]?.type === "text" ? message.content[0].text : "{}"
    const text = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim()
    const parsed = JSON.parse(text)

    return {
      merchant: parsed.merchant ?? "Unknown",
      amount: typeof parsed.amount === "number" ? parsed.amount : parseFloat(parsed.amount ?? "0"),
      currency: parsed.currency ?? "USD",
      date: parsed.date ? new Date(parsed.date) : new Date(),
      notes: parsed.notes ?? null,
      suggestedCategory: parsed.category ?? null,
      isDeductible: parsed.isDeductible === true,
      lineItems: parsed.lineItems ?? [],
      rawText: parsed.rawText ?? "",
      confidence: 0.95,
      rawData: parsed,
    }
  }
}
