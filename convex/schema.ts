import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    userType: v.optional(v.string()),
    referralCode: v.string(),
    referredById: v.optional(v.id("users")),
    accentGradient: v.optional(v.string()),
    currency: v.optional(v.string()),
    taxYearStart: v.optional(v.string()),
    dateFormat: v.optional(v.string()),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_referralCode", ["referralCode"]),

  subscriptions: defineTable({
    userId: v.id("users"),
    polarCustomerId: v.optional(v.string()),
    polarSubscriptionId: v.optional(v.string()),
    polarProductId: v.optional(v.string()),
    plan: v.union(v.literal("FREE"), v.literal("PLUS"), v.literal("PRO"), v.literal("BUSINESS")),
    status: v.union(
      v.literal("ACTIVE"), v.literal("TRIALING"), v.literal("PAST_DUE"),
      v.literal("CANCELED"), v.literal("INCOMPLETE")
    ),
    currentPeriodStart: v.optional(v.number()),
    currentPeriodEnd: v.optional(v.number()),
    cancelAtPeriodEnd: v.boolean(),
  })
    .index("by_userId", ["userId"])
    .index("by_polarCustomerId", ["polarCustomerId"]),

  scanCredits: defineTable({
    userId: v.id("users"),
    delta: v.number(),
    source: v.union(
      v.literal("MONTHLY_RESET"), v.literal("ONBOARDING_REWARD"),
      v.literal("REFERRAL_SENT"), v.literal("REFERRAL_RECEIVED"), v.literal("ADMIN_GRANT")
    ),
    note: v.optional(v.string()),
  })
    .index("by_userId", ["userId"]),

  categories: defineTable({
    userId: v.optional(v.id("users")),
    name: v.string(),
    slug: v.string(),
    color: v.string(),
    icon: v.optional(v.string()),
    isTaxDeductible: v.boolean(),
    deductibleRate: v.number(),
    isSystem: v.boolean(),
  })
    .index("by_userId", ["userId"])
    .index("by_isSystem", ["isSystem"]),

  receipts: defineTable({
    userId: v.id("users"),
    categoryId: v.optional(v.id("categories")),
    merchant: v.string(),
    amount: v.number(),
    currency: v.string(),
    date: v.number(),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    imageKey: v.optional(v.string()),
    ocrRawData: v.optional(v.any()),
    ocrConfidence: v.optional(v.number()),
    tags: v.array(v.string()),
    isDeductible: v.boolean(),
    taxYear: v.number(),
    // "processing" = OCR done, pending user confirmation on review screen
    // "ready" = saved and visible (default for all existing receipts)
    status: v.optional(v.union(v.literal("processing"), v.literal("ready"))),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_taxYear", ["userId", "taxYear"])
    .index("by_userId_date", ["userId", "date"])
    .index("by_userId_categoryId", ["userId", "categoryId"]),

  exportLogs: defineTable({
    userId: v.id("users"),
    format: v.union(v.literal("CSV"), v.literal("PDF")),
    filters: v.optional(v.any()),
    rowCount: v.number(),
  })
    .index("by_userId", ["userId"]),
})
