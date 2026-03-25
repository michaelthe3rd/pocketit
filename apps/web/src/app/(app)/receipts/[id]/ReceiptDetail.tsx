"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { formatCurrency } from "@/lib/utils/currency"

interface Category { id: string; name: string }

interface Receipt {
  id: string
  merchant: string
  amount: number
  currency: string
  date: Date
  notes: string | null
  taxYear: number
  isDeductible: boolean
  imageUrl: string | null
  category: Category | null
  categoryId: string | null
}

const inputCls = "w-full text-sm text-[#1a1a1a] dark:text-white bg-transparent border border-neutral-200 dark:border-neutral-700 rounded-xl px-3 py-2.5 outline-none focus:border-neutral-400 dark:focus:border-neutral-500 placeholder-neutral-400 transition-colors"

export function ReceiptDetail({ receipt, categories }: { receipt: Receipt; categories: Category[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [merchant, setMerchant]     = useState(receipt.merchant)
  const [amount, setAmount]         = useState(receipt.amount.toString())
  const [currency, setCurrency]     = useState(receipt.currency)
  const [date, setDate]             = useState(receipt.date.toISOString().split("T")[0])
  const [notes, setNotes]           = useState(receipt.notes ?? "")
  const [isDeductible, setDeductible] = useState(receipt.isDeductible)
  const [categoryId, setCategoryId] = useState(receipt.categoryId ?? "")

  async function handleSave() {
    setSaving(true)
    await fetch(`/api/receipts/${receipt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        merchant,
        amount: parseFloat(amount),
        currency,
        date: new Date(date),
        notes: notes || null,
        isDeductible,
        categoryId: categoryId || null,
        taxYear: new Date(date).getFullYear(),
      }),
    })
    setSaving(false)
    setEditing(false)
    router.refresh()
  }

  async function handleDelete() {
    if (!confirm("Delete this receipt? This cannot be undone.")) return
    setDeleting(true)
    await fetch(`/api/receipts/${receipt.id}`, { method: "DELETE" })
    router.push("/receipts")
  }

  if (editing) {
    return (
      <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <h2 className="font-medium text-[#1a1a1a] dark:text-white text-sm">Edit Receipt</h2>
          <button onClick={() => setEditing(false)} className="text-xs text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors">
            Cancel
          </button>
        </div>

        <div className="divide-y divide-neutral-50 dark:divide-neutral-800">
          <div className="px-6 py-4">
            <label className="block text-xs text-neutral-400 mb-1.5 uppercase tracking-wide font-medium">Merchant</label>
            <input value={merchant} onChange={e => setMerchant(e.target.value)} className={inputCls} />
          </div>

          <div className="px-6 py-4 flex gap-3">
            <div className="flex-1">
              <label className="block text-xs text-neutral-400 mb-1.5 uppercase tracking-wide font-medium">Amount</label>
              <input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className={inputCls} />
            </div>
            <div className="w-24">
              <label className="block text-xs text-neutral-400 mb-1.5 uppercase tracking-wide font-medium">Currency</label>
              <input value={currency} onChange={e => setCurrency(e.target.value.toUpperCase())} maxLength={3} className={inputCls} />
            </div>
          </div>

          <div className="px-6 py-4">
            <label className="block text-xs text-neutral-400 mb-1.5 uppercase tracking-wide font-medium">Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} />
          </div>

          <div className="px-6 py-4">
            <label className="block text-xs text-neutral-400 mb-1.5 uppercase tracking-wide font-medium">Category</label>
            <select
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
              className={`${inputCls} dark:bg-[#1e1e26]`}
            >
              <option value="">Uncategorized</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="px-6 py-4">
            <label className="block text-xs text-neutral-400 mb-1.5 uppercase tracking-wide font-medium">Notes</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Add a note..."
              className={`${inputCls} resize-none`}
            />
          </div>

          <div className="px-6 py-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-[#1a1a1a] dark:text-white">Business expense</p>
              <p className="text-xs text-neutral-400">Mark as tax deductible</p>
            </div>
            <button
              role="switch"
              aria-checked={isDeductible}
              onClick={() => setDeductible(v => !v)}
              className={`relative w-10 h-6 rounded-full transition-colors ${isDeductible ? "bg-[#1a1a1a] dark:bg-white" : "bg-neutral-200 dark:bg-neutral-700"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white dark:bg-[#1a1a1a] rounded-full shadow-sm transition-transform ${isDeductible ? "translate-x-4" : ""}`} />
            </button>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-neutral-100 dark:border-neutral-800 flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] text-sm font-medium py-2.5 rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-40 transition-colors"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2.5 text-sm font-medium text-red-600 border border-red-200 dark:border-red-900/50 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-40 transition-colors"
          >
            {deleting ? "..." : "Delete"}
          </button>
        </div>
      </div>
    )
  }

  // View mode
  return (
    <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a] dark:text-white">{receipt.merchant}</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            {receipt.date.toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-display text-xl font-semibold tracking-[-0.02em] text-[#1a1a1a] dark:text-white">
              {formatCurrency(receipt.amount, receipt.currency)}
            </p>
            {receipt.isDeductible && <p className="text-xs text-neutral-400 mt-0.5">Tax deductible</p>}
          </div>
          <button
            onClick={() => setEditing(true)}
            className="text-sm font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            Edit
          </button>
        </div>
      </div>

      <dl className="px-6 py-5 grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
        <div>
          <dt className="text-xs text-neutral-400 mb-0.5">Category</dt>
          <dd className="font-medium text-[#1a1a1a] dark:text-white">{receipt.category?.name ?? "Uncategorized"}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-400 mb-0.5">Tax Year</dt>
          <dd className="font-medium text-[#1a1a1a] dark:text-white">{receipt.taxYear}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-400 mb-0.5">Currency</dt>
          <dd className="font-medium text-[#1a1a1a] dark:text-white">{receipt.currency}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-400 mb-0.5">Business expense</dt>
          <dd className="font-medium text-[#1a1a1a] dark:text-white">{receipt.isDeductible ? "Yes" : "No"}</dd>
        </div>
        {receipt.notes && (
          <div className="col-span-2">
            <dt className="text-xs text-neutral-400 mb-0.5">Notes</dt>
            <dd className="text-[#1a1a1a] dark:text-white leading-relaxed">{receipt.notes}</dd>
          </div>
        )}
        {!receipt.notes && (
          <div className="col-span-2">
            <button
              onClick={() => setEditing(true)}
              className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
            >
              + Add a note
            </button>
          </div>
        )}
      </dl>

      {receipt.imageUrl && (
        <div className="px-6 pb-6 border-t border-neutral-100 dark:border-neutral-800 pt-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={receipt.imageUrl} alt="Receipt" className="rounded-xl max-h-72 object-contain border border-neutral-100 dark:border-neutral-800" />
        </div>
      )}
    </div>
  )
}
