import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()
import Papa from "papaparse"

export async function GET(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const ctx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })
  if (!ctx.limits.canExportCsv) {
    return NextResponse.json({ error: "UPGRADE_REQUIRED" }, { status: 403 })
  }

  const url = new URL(req.url)
  const taxYear = url.searchParams.get("taxYear") ? Number(url.searchParams.get("taxYear")) : undefined

  const { receipts } = await convex.query(api.receipts.list, { userId: user._id, taxYear, pageSize: 10000 })

  const csv = Papa.unparse(receipts.map(r => ({
    Date: new Date(r.date).toISOString().split("T")[0],
    Merchant: r.merchant,
    Amount: r.amount.toFixed(2),
    Currency: r.currency,
    Category: r.category?.name ?? "",
    Deductible: r.isDeductible,
    Notes: r.notes ?? "",
    Tags: r.tags.join(", "),
  })))

  await convex.mutation(api.subscriptions.logExport, { userId: user._id, format: "CSV", rowCount: receipts.length })

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="pocketit-receipts-${taxYear ?? "all"}.csv"`,
    },
  })
}
