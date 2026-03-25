import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { api } from "@/lib/convex-api"
import { getConvexClient } from "@/lib/convex"
import { getOrEnsureConvexUser } from "@/lib/convex-user"
const convex = getConvexClient()
import { PDFDocument, rgb, StandardFonts } from "pdf-lib"

export async function GET(req: Request) {
  const { userId: clerkId } = await auth()
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await getOrEnsureConvexUser(clerkId)
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const ctx = await convex.query(api.subscriptions.getPlanContext, { userId: user._id })
  if (!ctx.limits.canExportPdf) {
    return NextResponse.json({ error: "UPGRADE_REQUIRED" }, { status: 403 })
  }

  const url = new URL(req.url)
  const taxYear = url.searchParams.get("taxYear") ? Number(url.searchParams.get("taxYear")) : new Date().getFullYear()

  const { receipts } = await convex.query(api.receipts.list, { userId: user._id, taxYear, pageSize: 10000 })

  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  let page = pdfDoc.addPage([595, 842])
  let y = 800

  page.drawText("PocketIt — Receipt Export", { x: 50, y, font: boldFont, size: 18, color: rgb(0.13, 0.77, 0.37) })
  y -= 20
  page.drawText(`Tax Year: ${taxYear} | Total receipts: ${receipts.length}`, { x: 50, y, font, size: 10, color: rgb(0.4, 0.4, 0.4) })
  y -= 30

  for (const r of receipts) {
    if (y < 60) {
      page = pdfDoc.addPage([595, 842])
      y = 800
    }
    const dateStr = new Date(r.date).toISOString().split("T")[0]
    page.drawText(`${dateStr}  ${r.merchant}`, { x: 50, y, font: boldFont, size: 10 })
    page.drawText(`$${r.amount.toFixed(2)} ${r.currency}${r.isDeductible ? "  ✓ Deductible" : ""}`, { x: 350, y, font, size: 10 })
    y -= 18
  }

  const pdfBytes = await pdfDoc.save()

  await convex.mutation(api.subscriptions.logExport, { userId: user._id, format: "PDF", rowCount: receipts.length })

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="pocketit-receipts-${taxYear}.pdf"`,
    },
  })
}
