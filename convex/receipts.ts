import { mutation, query } from "./_generated/server"
import { v } from "convex/values"
import { Id } from "./_generated/dataModel"

export const list = query({
  args: {
    userId: v.id("users"),
    taxYear: v.optional(v.number()),
    categoryId: v.optional(v.id("categories")),
    pageSize: v.optional(v.number()),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, { userId, taxYear, categoryId, pageSize = 20 }) => {
    let q = ctx.db.query("receipts").withIndex("by_userId_date", q => q.eq("userId", userId))
    const all = await q.order("desc").collect()

    let filtered = all
    if (taxYear) filtered = filtered.filter(r => r.taxYear === taxYear)
    if (categoryId) filtered = filtered.filter(r => r.categoryId === categoryId)

    const total = filtered.length
    const receipts = filtered.slice(0, pageSize)

    // Attach category names
    const withCats = await Promise.all(receipts.map(async r => {
      const category = r.categoryId ? await ctx.db.get(r.categoryId) : null
      return { ...r, category: category ? { id: category._id, name: category.name, color: category.color, isTaxDeductible: category.isTaxDeductible } : null }
    }))

    return { receipts: withCats, total, totalPages: Math.ceil(total / pageSize) }
  },
})

export const getById = query({
  args: { id: v.id("receipts"), userId: v.id("users") },
  handler: async (ctx, { id, userId }) => {
    const receipt = await ctx.db.get(id)
    if (!receipt || receipt.userId !== userId) return null
    const category = receipt.categoryId ? await ctx.db.get(receipt.categoryId) : null
    return { ...receipt, category: category ? { id: category._id, name: category.name, color: category.color, isTaxDeductible: category.isTaxDeductible } : null }
  },
})

export const create = mutation({
  args: {
    userId: v.id("users"),
    merchant: v.string(),
    amount: v.number(),
    currency: v.string(),
    date: v.number(),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    imageKey: v.optional(v.string()),
    categoryId: v.optional(v.id("categories")),
    isDeductible: v.boolean(),
    taxYear: v.number(),
    tags: v.optional(v.array(v.string())),
    status: v.optional(v.union(v.literal("processing"), v.literal("ready"))),
  },
  handler: async (ctx, { tags, status, ...args }) => {
    return ctx.db.insert("receipts", {
      ...args,
      tags: tags ?? [],
      status: status ?? "ready",
      ocrRawData: undefined,
      ocrConfidence: undefined,
    })
  },
})

export const update = mutation({
  args: {
    id: v.id("receipts"),
    userId: v.id("users"),
    merchant: v.optional(v.string()),
    amount: v.optional(v.number()),
    currency: v.optional(v.string()),
    date: v.optional(v.number()),
    notes: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    imageKey: v.optional(v.string()),
    categoryId: v.optional(v.id("categories")),
    isDeductible: v.optional(v.boolean()),
    taxYear: v.optional(v.number()),
    status: v.optional(v.union(v.literal("processing"), v.literal("ready"))),
  },
  handler: async (ctx, { id, userId, ...fields }) => {
    const receipt = await ctx.db.get(id)
    if (!receipt || receipt.userId !== userId) throw new Error("Not found")
    const patch: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined) patch[k] = v
    }
    await ctx.db.patch(id, patch)
    return ctx.db.get(id)
  },
})

export const remove = mutation({
  args: { id: v.id("receipts"), userId: v.id("users") },
  handler: async (ctx, { id, userId }) => {
    const receipt = await ctx.db.get(id)
    if (!receipt || receipt.userId !== userId) throw new Error("Not found")
    await ctx.db.delete(id)
  },
})
