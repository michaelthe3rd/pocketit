import { mutation, query } from "./_generated/server"
import { v } from "convex/values"

export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    return ctx.db.query("users").withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
  },
})

export const ensureUser = mutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("users")
      .withIndex("by_clerkId", q => q.eq("clerkId", args.clerkId)).unique()
    if (existing) return existing

    const referralCode = Math.random().toString(36).slice(2, 10)
    const userId = await ctx.db.insert("users", { ...args, referralCode })

    await ctx.db.insert("subscriptions", {
      userId,
      plan: "FREE",
      status: "ACTIVE",
      cancelAtPeriodEnd: false,
    })
    await ctx.db.insert("scanCredits", {
      userId,
      delta: 5,
      source: "ONBOARDING_REWARD",
      note: "Welcome credits",
    })

    return ctx.db.get(userId)
  },
})


export const updatePreferences = mutation({
  args: {
    clerkId: v.string(),
    currency: v.optional(v.string()),
    taxYearStart: v.optional(v.string()),
    dateFormat: v.optional(v.string()),
  },
  handler: async (ctx, { clerkId, ...prefs }) => {
    const user = await ctx.db.query("users")
      .withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
    if (user) await ctx.db.patch(user._id, prefs)
  },
})

export const updateAccentGradient = mutation({
  args: { clerkId: v.string(), accentGradient: v.string() },
  handler: async (ctx, { clerkId, accentGradient }) => {
    const user = await ctx.db.query("users")
      .withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
    if (user) await ctx.db.patch(user._id, { accentGradient })
  },
})

export const deleteUser = mutation({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    const user = await ctx.db.query("users")
      .withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
    if (!user) return

    const receipts = await ctx.db.query("receipts").withIndex("by_userId", q => q.eq("userId", user._id)).collect()
    for (const r of receipts) await ctx.db.delete(r._id)

    const categories = await ctx.db.query("categories").withIndex("by_userId", q => q.eq("userId", user._id)).collect()
    for (const c of categories) await ctx.db.delete(c._id)

    const credits = await ctx.db.query("scanCredits").withIndex("by_userId", q => q.eq("userId", user._id)).collect()
    for (const c of credits) await ctx.db.delete(c._id)

    const sub = await ctx.db.query("subscriptions").withIndex("by_userId", q => q.eq("userId", user._id)).unique()
    if (sub) await ctx.db.delete(sub._id)

    const logs = await ctx.db.query("exportLogs").withIndex("by_userId", q => q.eq("userId", user._id)).collect()
    for (const l of logs) await ctx.db.delete(l._id)

    await ctx.db.delete(user._id)
  },
})

// Dev + webhook shared helper — sets plan directly by clerkId, never resets on network failure
export const setUserPlan = mutation({
  args: {
    clerkId: v.string(),
    plan: v.union(v.literal("FREE"), v.literal("PLUS"), v.literal("PRO"), v.literal("BUSINESS")),
  },
  handler: async (ctx, { clerkId, plan }) => {
    const user = await ctx.db.query("users")
      .withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
    if (!user) throw new Error(`No user found for clerkId: ${clerkId}`)
    const sub = await ctx.db.query("subscriptions")
      .withIndex("by_userId", q => q.eq("userId", user._id)).unique()
    if (sub) {
      await ctx.db.patch(sub._id, { plan, status: "ACTIVE", cancelAtPeriodEnd: false })
    } else {
      await ctx.db.insert("subscriptions", { userId: user._id, plan, status: "ACTIVE", cancelAtPeriodEnd: false })
    }
    return { ok: true, plan }
  },
})

// Keep legacy names as aliases so existing call sites don't break
export const updatePlanToPro  = mutation({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    const user = await ctx.db.query("users").withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
    if (!user) return
    const sub = await ctx.db.query("subscriptions").withIndex("by_userId", q => q.eq("userId", user._id)).unique()
    if (sub) await ctx.db.patch(sub._id, { plan: "PRO", status: "ACTIVE" })
    else await ctx.db.insert("subscriptions", { userId: user._id, plan: "PRO", status: "ACTIVE", cancelAtPeriodEnd: false })
  },
})

export const updatePlanToPlus = mutation({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    const user = await ctx.db.query("users").withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).unique()
    if (!user) return
    const sub = await ctx.db.query("subscriptions").withIndex("by_userId", q => q.eq("userId", user._id)).unique()
    if (sub) await ctx.db.patch(sub._id, { plan: "PLUS", status: "ACTIVE" })
    else await ctx.db.insert("subscriptions", { userId: user._id, plan: "PLUS", status: "ACTIVE", cancelAtPeriodEnd: false })
  },
})
