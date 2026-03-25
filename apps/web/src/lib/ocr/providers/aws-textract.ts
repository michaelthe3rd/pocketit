import { TextractClient, AnalyzeExpenseCommand } from "@aws-sdk/client-textract"
import type { OcrProvider, OcrResult } from "../types"
import { normalizeOcrResult } from "../normalizer"

export class AwsTextractProvider implements OcrProvider {
  private client: TextractClient

  constructor() {
    this.client = new TextractClient({
      region: process.env.AWS_REGION ?? "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    })
  }

  async processImage(imageBuffer: Buffer, _mimeType: string): Promise<OcrResult> {
    const command = new AnalyzeExpenseCommand({
      Document: { Bytes: imageBuffer },
    })
    const result = await this.client.send(command)
    const doc = result.ExpenseDocuments?.[0]

    const fields = Object.fromEntries(
      doc?.SummaryFields?.map((f) => [
        f.Type?.Text ?? "",
        f.ValueDetection?.Text ?? "",
      ]) ?? []
    )

    return normalizeOcrResult({
      merchant: fields["VENDOR_NAME"] ?? fields["NAME"] ?? "",
      amount: parseFloat(fields["TOTAL"] ?? "0"),
      currency: "USD",
      date: fields["INVOICE_RECEIPT_DATE"] ? new Date(fields["INVOICE_RECEIPT_DATE"]) : new Date(),
      confidence: 0.85,
      rawText: doc?.SummaryFields?.map((f) => f.ValueDetection?.Text).join(" ") ?? "",
      rawData: result,
    })
  }
}
