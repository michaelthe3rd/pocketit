import OpenAI from "openai"
import type { OcrProvider, OcrResult } from "../types"

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const SYSTEM_PROMPT = `You are a receipt data extractor. Given a receipt image, extract the following fields and return valid JSON only — no markdown, no explanation.

Return this exact shape:
{
  "merchant": "Store name",
  "amount": 12.34,
  "currency": "USD",
  "date": "YYYY-MM-DD",
  "lineItems": [
    { "description": "Item name", "amount": 4.99, "quantity": 1 }
  ],
  "rawText": "full text from receipt"
}

Rules:
- amount is the total amount paid (number, not string)
- currency is the 3-letter ISO code (default to USD if unclear)
- date in YYYY-MM-DD format
- lineItems only if clearly visible
- rawText is the complete extracted text
- If a field is not found, use null`

export class OpenAIVisionProvider implements OcrProvider {
  async processImage(imageBuffer: Buffer, mimeType: string): Promise<OcrResult> {
    const base64 = imageBuffer.toString("base64")
    const dataUrl = `data:${mimeType};base64,${base64}`

    const response = await client.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 1024,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: dataUrl } },
            { type: "text", text: "Extract the receipt data from this image." },
          ],
        },
      ],
    })

    const text = response.choices[0]?.message?.content ?? "{}"
    const parsed = JSON.parse(text)

    return {
      merchant: parsed.merchant ?? "Unknown",
      amount: typeof parsed.amount === "number" ? parsed.amount : parseFloat(parsed.amount ?? "0"),
      currency: parsed.currency ?? "USD",
      date: parsed.date ? new Date(parsed.date) : new Date(),
      lineItems: parsed.lineItems ?? [],
      rawText: parsed.rawText ?? "",
      confidence: 0.95,
      rawData: parsed,
    }
  }
}
