import { mutation, query } from "./_generated/server"
import { v } from "convex/values"

export const getBalance = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const credits = await ctx.db.query("scanCredits")
      .withIndex("by_userId", q => q.eq("userId", userId)).collect()
    return credits.reduce((sum, c) => sum + c.delta, 0)
  },
})

export const add = mutation({
  args: {
    userId: v.id("users"),
    delta: v.number(),
    source: v.union(
      v.literal("MONTHLY_RESET"), v.literal("ONBOARDING_REWARD"),
      v.literal("REFERRAL_SENT"), v.literal("REFERRAL_RECEIVED"), v.literal("ADMIN_GRANT")
    ),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return ctx.db.insert("scanCredits", args)
  },
})

export const debitOne = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const credits = await ctx.db.query("scanCredits")
      .withIndex("by_userId", q => q.eq("userId", userId)).collect()
    const balance = credits.reduce((sum, c) => sum + c.delta, 0)
    if (balance <= 0) throw new Error("INSUFFICIENT_CREDITS")
    await ctx.db.insert("scanCredits", {
      userId,
      delta: -1,
      source: "MONTHLY_RESET",
      note: "Receipt scan",
    })
  },
})
