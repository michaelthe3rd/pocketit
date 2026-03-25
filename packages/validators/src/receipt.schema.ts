import { z } from "zod"

export const CreateReceiptSchema = z.object({
  merchant: z.string().min(1, "Merchant is required").max(255),
  amount: z.number().positive("Amount must be positive"),
  currency: z.string().length(3).default("USD"),
  date: z.coerce.date(),
  notes: z.string().max(1000).optional(),
  categoryId: z.string().optional(),
  imageKey: z.string().optional(),
  imageUrl: z.string().optional(),
  tags: z.array(z.string()).default([]),
  isDeductible: z.boolean().default(false),
  taxYear: z.number().int().min(2000).max(2100),
  status: z.enum(["processing", "ready"]).optional(),
})

export const UpdateReceiptSchema = CreateReceiptSchema.partial()

export type CreateReceiptInput = z.infer<typeof CreateReceiptSchema>
export type UpdateReceiptInput = z.infer<typeof UpdateReceiptSchema>
