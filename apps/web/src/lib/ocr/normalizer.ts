import type { OcrResult } from "./types"

export function normalizeOcrResult(raw: Partial<OcrResult>): OcrResult {
  return {
    merchant: raw.merchant ?? "Unknown Merchant",
    amount: raw.amount ?? 0,
    currency: raw.currency ?? "USD",
    date: raw.date ?? new Date(),
    rawText: raw.rawText ?? "",
    confidence: Math.min(1, Math.max(0, raw.confidence ?? 0)),
    lineItems: raw.lineItems,
    suggestedCategory: raw.suggestedCategory ?? null,
    notes: raw.notes ?? null,
    isDeductible: raw.isDeductible ?? false,
    rawData: raw.rawData,
  }
}
