import { z } from "zod"

export const CompleteStepSchema = z.object({
  step: z.enum([
    "SELECT_USER_TYPE",
    "UPLOAD_FIRST_RECEIPT",
    "SET_FIRST_CATEGORY",
    "CONNECT_REFERRAL",
    "COMPLETE_PROFILE",
  ]),
})

export type CompleteStepInput = z.infer<typeof CompleteStepSchema>
