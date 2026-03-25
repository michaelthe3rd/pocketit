import { z } from "zod"

export const CreateCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#6B7280"),
  icon: z.string().optional(),
  isTaxDeductible: z.boolean().default(false),
  deductibleRate: z.number().min(0).max(1).default(0),
})

export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>
