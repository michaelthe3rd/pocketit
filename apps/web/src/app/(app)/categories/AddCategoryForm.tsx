"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"

export function AddCategoryForm() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [color, setColor] = useState("#a855f7")
  const [deductible, setDeductible] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        slug: name.trim().toLowerCase().replace(/\s+/g, "-"),
        color,
        isTaxDeductible: deductible,
      }),
    })
    setSaving(false)
    setName("")
    router.refresh()
  }

  return (
    <form onSubmit={handleCreate} className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-5 flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-40">
        <label className="block text-xs text-neutral-400 mb-1.5 font-medium uppercase tracking-wide">Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. Travel, Meals, Software"
          className="w-full text-sm text-[#1a1a1a] dark:text-white bg-transparent border border-neutral-200 dark:border-neutral-700 rounded-xl px-3 py-2.5 outline-none focus:border-neutral-400 dark:focus:border-neutral-500 placeholder-neutral-400 transition-colors"
        />
      </div>
      <div>
        <label className="block text-xs text-neutral-400 mb-1.5 font-medium uppercase tracking-wide">Color</label>
        <input type="color" value={color} onChange={e => setColor(e.target.value)}
          className="w-10 h-10 rounded-xl border border-neutral-200 dark:border-neutral-700 cursor-pointer p-1 bg-white dark:bg-neutral-800" />
      </div>
      <div className="flex items-center gap-2 pb-1">
        <input type="checkbox" id="deductible" checked={deductible} onChange={e => setDeductible(e.target.checked)}
          className="rounded" />
        <label htmlFor="deductible" className="text-sm text-neutral-500 dark:text-neutral-400 cursor-pointer">Tax deductible</label>
      </div>
      <button
        type="submit"
        disabled={!name.trim() || saving}
        className="bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a] text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-40 transition-colors"
      >
        {saving ? "Adding..." : "Add category"}
      </button>
    </form>
  )
}
