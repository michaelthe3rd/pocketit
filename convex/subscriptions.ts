import { mutation, query } from "./_generated/server"
import { v } from "convex/values"

export const logExport = mutation({
  args: {
    userId: v.id("users"),
    format: v.union(v.literal("CSV"), v.literal("PDF")),
    rowCount: v.number(),
  },
  handler: async (ctx, args) => {
    return ctx.db.insert("exportLogs", args)
  },
})

export const getByUserId = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    return ctx.db.query("subscriptions")
      .withIndex("by_userId", q => q.eq("userId", userId)).unique()
  },
})

export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    const user = await ctx.db.query("users")
      .withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
    if (!user) return null
    return ctx.db.query("subscriptions")
      .withIndex("by_userId", q => q.eq("userId", user._id)).unique()
  },
})

export const setPolarCustomerId = mutation({
  args: { userId: v.id("users"), polarCustomerId: v.string() },
  handler: async (ctx, { userId, polarCustomerId }) => {
    const sub = await ctx.db.query("subscriptions")
      .withIndex("by_userId", q => q.eq("userId", userId)).unique()
    if (sub) await ctx.db.patch(sub._id, { polarCustomerId })
  },
})

export const upsertByPolarCustomerId = mutation({
  args: {
    polarCustomerId: v.string(),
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
  },
  handler: async (ctx, { polarCustomerId, ...fields }) => {
    const sub = await ctx.db.query("subscriptions")
      .withIndex("by_polarCustomerId", q => q.eq("polarCustomerId", polarCustomerId)).unique()
    if (sub) {
      await ctx.db.patch(sub._id, { polarCustomerId, ...fields })
    }
  },
})

export const getPlanContext = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const sub = await ctx.db.query("subscriptions")
      .withIndex("by_userId", q => q.eq("userId", userId)).unique()
    const credits = await ctx.db.query("scanCredits")
      .withIndex("by_userId", q => q.eq("userId", userId)).collect()
    const balance = credits.reduce((s, c) => s + c.delta, 0)

    const plan = sub?.plan ?? "FREE"
    const PLAN_LIMITS = {
      FREE:     { scanLimit: 5,        canUseCustomCategories: false, canSearch: false, canEditReceipts: false, canTagDeductible: false, canViewBasicInsights: false, canExportPdfLimited: false, canExportCsv: false, canExportPdf: false, canViewInsights: false, canUseAiAssistant: false },
      PLUS:     { scanLimit: 30,       canUseCustomCategories: true,  canSearch: true,  canEditReceipts: true,  canTagDeductible: true,  canViewBasicInsights: true,  canExportPdfLimited: true,  canExportCsv: false, canExportPdf: false, canViewInsights: false, canUseAiAssistant: false },
      PRO:      { scanLimit: Infinity, canUseCustomCategories: true,  canSearch: true,  canEditReceipts: true,  canTagDeductible: true,  canViewBasicInsights: true,  canExportPdfLimited: false, canExportCsv: true,  canExportPdf: true,  canViewInsights: true,  canUseAiAssistant: true  },
      BUSINESS: { scanLimit: Infinity, canUseCustomCategories: true,  canSearch: true,  canEditReceipts: true,  canTagDeductible: true,  canViewBasicInsights: true,  canExportPdfLimited: false, canExportCsv: true,  canExportPdf: true,  canViewInsights: true,  canUseAiAssistant: true  },
    }

    return {
      plan,
      limits: PLAN_LIMITS[plan],
      scanCreditsRemaining: balance,
      subscriptionStatus: sub?.status,
      currentPeriodEnd: sub?.currentPeriodEnd,
      cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
      polarCustomerId: sub?.polarCustomerId,
    }
  },
})
