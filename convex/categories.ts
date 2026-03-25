import { mutation, query } from "./_generated/server"
import { v } from "convex/values"

export const list = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const userCats = await ctx.db.query("categories")
      .withIndex("by_userId", q => q.eq("userId", userId)).collect()
    const systemCats = await ctx.db.query("categories")
      .withIndex("by_isSystem", q => q.eq("isSystem", true)).collect()
    const all = [...userCats, ...systemCats]
    all.sort((a, b) => a.name.localeCompare(b.name))
    return all
  },
})

export const create = mutation({
  args: {
    userId: v.id("users"),
    name: v.string(),
    slug: v.string(),
    color: v.string(),
    isTaxDeductible: v.boolean(),
    icon: v.optional(v.string()),
  },
  handler: async (ctx, { userId, ...args }) => {
    return ctx.db.insert("categories", {
      userId,
      ...args,
      deductibleRate: 1,
      isSystem: false,
    })
  },
})

export const getById = query({
  args: { id: v.id("categories") },
  handler: async (ctx, { id }) => {
    return ctx.db.get(id)
  },
})

export const remove = mutation({
  args: { id: v.id("categories"), userId: v.id("users") },
  handler: async (ctx, { id, userId }) => {
    const cat = await ctx.db.get(id)
    if (!cat || cat.userId !== userId) throw new Error("Not found")
    await ctx.db.delete(id)
  },
})

export const seedSystem = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("categories")
      .withIndex("by_isSystem", q => q.eq("isSystem", true)).collect()
    if (existing.length > 0) return
    const presets = [
      { slug: "general",       name: "General",        color: "#6b7280" },
      { slug: "travel",        name: "Travel",          color: "#3b82f6" },
      { slug: "groceries",     name: "Groceries",       color: "#22c55e" },
      { slug: "meals",         name: "Meals & Dining",  color: "#f97316" },
      { slug: "utilities",     name: "Utilities",       color: "#eab308" },
      { slug: "office",        name: "Office Supplies", color: "#8b5cf6" },
      { slug: "healthcare",    name: "Healthcare",      color: "#ec4899" },
      { slug: "transport",     name: "Transport",       color: "#14b8a6" },
      { slug: "entertainment", name: "Entertainment",   color: "#f43f5e" },
      { slug: "shopping",      name: "Shopping",        color: "#a855f7" },
    ]
    for (const p of presets) {
      await ctx.db.insert("categories", {
        name: p.name, slug: p.slug, color: p.color,
        isTaxDeductible: false, deductibleRate: 1, isSystem: true,
      })
    }
  },
})
