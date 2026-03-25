import { query } from "./_generated/server"
import { v } from "convex/values"

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

export const getTaxSummary = query({
  args: { userId: v.id("users"), taxYear: v.number() },
  handler: async (ctx, { userId, taxYear }) => {
    const receipts = await ctx.db.query("receipts")
      .withIndex("by_userId_taxYear", q => q.eq("userId", userId).eq("taxYear", taxYear))
      .collect()

    const deductible = receipts.filter(r => r.isDeductible)
    const totalSpend = receipts.reduce((s, r) => s + r.amount, 0)
    const totalDeductible = deductible.reduce((s, r) => s + r.amount, 0)

    const byCategoryMap: Record<string, { total: number; count: number }> = {}
    for (const r of receipts) {
      const cat = r.categoryId ? await ctx.db.get(r.categoryId) : null
      const name = cat?.name ?? "Uncategorized"
      if (!byCategoryMap[name]) byCategoryMap[name] = { total: 0, count: 0 }
      byCategoryMap[name].total += r.amount
      byCategoryMap[name].count += 1
    }

    const byCategory = Object.entries(byCategoryMap)
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.total - a.total)

    return {
      totalSpend,
      totalDeductible,
      receiptCount: receipts.length,
      deductibleCount: deductible.length,
      byCategory,
    }
  },
})

export const getMonthlySpend = query({
  args: { userId: v.id("users"), taxYear: v.number() },
  handler: async (ctx, { userId, taxYear }) => {
    const receipts = await ctx.db.query("receipts")
      .withIndex("by_userId_taxYear", q => q.eq("userId", userId).eq("taxYear", taxYear))
      .collect()

    const monthly = MONTH_NAMES.map(month => ({ month, total: 0, deductible: 0 }))
    for (const r of receipts) {
      const monthIdx = new Date(r.date).getMonth()
      monthly[monthIdx].total += r.amount
      if (r.isDeductible) monthly[monthIdx].deductible += r.amount
    }

    return monthly
  },
})
