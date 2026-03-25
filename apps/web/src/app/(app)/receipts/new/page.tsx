"use client"
import { useState, useRef } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { CreateReceiptSchema, type CreateReceiptInput } from "@pocketit/validators"

type ScanState = "idle" | "scanning" | "done" | "error"

export default function NewReceiptPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [scanState, setScanState] = useState<ScanState>("idle")
  const [preview, setPreview] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState("")

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<CreateReceiptInput>({
    resolver: zodResolver(CreateReceiptSchema),
    defaultValues: {
      currency: "CAD",
      taxYear: new Date().getFullYear(),
      isDeductible: false,
      tags: [],
    },
  })

  const merchant = watch("merchant")

  async function handleFile(file: File) {
    setPreview(URL.createObjectURL(file))
    setScanState("scanning")
    setErrorMsg("")
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await fetch("/api/receipts/scan", { method: "POST", body: fd })
      if (!res.ok) throw new Error(await res.text())
      const result = await res.json()
      if (result.merchant) setValue("merchant", result.merchant)
      if (result.amount)   setValue("amount", result.amount)
      if (result.date)     setValue("date", new Date(result.date))
      if (result.currency) setValue("currency", result.currency)
      setScanState("done")
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "Scan failed")
      setScanState("error")
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  async function onSubmit(data: CreateReceiptInput) {
    const res = await fetch("/api/receipts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (res.ok) router.push("/receipts")
  }

  return (
    <div className="min-h-screen bg-[#fafaf9]">
      <div className="max-w-lg mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-700 mb-4 transition-colors">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back
          </button>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#1a1a1a]">New receipt</h1>
          <p className="text-sm text-neutral-400 mt-1">Take a photo or upload an image — AI will fill in the details.</p>
        </div>

        {/* Upload zone */}
        <div
          className="relative bg-white border border-neutral-200 rounded-2xl overflow-hidden mb-6 cursor-pointer group"
          style={{ minHeight: 220 }}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onFileChange}
          />

          {preview ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Receipt preview" className="w-full object-contain max-h-72" />
              {scanState === "scanning" && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                  <div className="relative w-10 h-10">
                    <div className="absolute inset-0 rounded-full border-2 border-neutral-200" />
                    <div className="absolute inset-0 rounded-full border-2 border-t-[#1a1a1a] animate-spin" />
                  </div>
                  <p className="text-sm font-medium text-[#1a1a1a]">Reading receipt...</p>
                  <p className="text-xs text-neutral-400">AI is extracting the details</p>
                </div>
              )}
              {scanState === "done" && (
                <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-medium px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Scanned
                </div>
              )}
              {scanState === "error" && (
                <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-medium px-2.5 py-1 rounded-full">
                  Scan failed
                </div>
              )}
              {/* Re-scan overlay on hover */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-medium text-white bg-black/60 px-3 py-1.5 rounded-full">
                  Tap to change
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
              <div className="w-12 h-12 bg-neutral-100 rounded-xl flex items-center justify-center group-hover:bg-neutral-200 transition-colors">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M11 7v8M7 11h8" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                  <rect x="2" y="4" width="18" height="14" rx="3" stroke="#1a1a1a" strokeWidth="1.5" />
                  <path d="M7 4V3a1 1 0 011-1h6a1 1 0 011 1v1" stroke="#1a1a1a" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-[#1a1a1a]">Take a photo or upload</p>
                <p className="text-xs text-neutral-400 mt-0.5">JPG, PNG, HEIC supported</p>
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
            {errorMsg}
          </div>
        )}

        {/* Form — always visible, auto-filled after scan */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="bg-white border border-neutral-200 rounded-2xl divide-y divide-neutral-100">

            {/* Merchant */}
            <div className="px-4 py-3.5">
              <label className="block text-xs text-neutral-400 mb-1 font-medium uppercase tracking-wide">Merchant</label>
              <input
                {...register("merchant")}
                placeholder="e.g. Starbucks"
                className="w-full text-sm text-[#1a1a1a] placeholder:text-neutral-300 bg-transparent outline-none"
              />
              {errors.merchant && <p className="text-xs text-red-500 mt-1">{errors.merchant.message}</p>}
            </div>

            {/* Amount + Currency */}
            <div className="flex divide-x divide-neutral-100">
              <div className="flex-1 px-4 py-3.5">
                <label className="block text-xs text-neutral-400 mb-1 font-medium uppercase tracking-wide">Amount</label>
                <input
                  {...register("amount", { valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className="w-full text-sm text-[#1a1a1a] placeholder:text-neutral-300 bg-transparent outline-none"
                />
                {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>}
              </div>
              <div className="w-24 px-4 py-3.5">
                <label className="block text-xs text-neutral-400 mb-1 font-medium uppercase tracking-wide">Currency</label>
                <input
                  {...register("currency")}
                  placeholder="USD"
                  className="w-full text-sm text-[#1a1a1a] placeholder:text-neutral-300 bg-transparent outline-none"
                />
              </div>
            </div>

            {/* Date */}
            <div className="px-4 py-3.5">
              <label className="block text-xs text-neutral-400 mb-1 font-medium uppercase tracking-wide">Date</label>
              <input
                {...register("date", { valueAsDate: true })}
                type="date"
                className="w-full text-sm text-[#1a1a1a] bg-transparent outline-none"
              />
              {errors.date && <p className="text-xs text-red-500 mt-1">{errors.date.message}</p>}
            </div>

            {/* Notes */}
            <div className="px-4 py-3.5">
              <label className="block text-xs text-neutral-400 mb-1 font-medium uppercase tracking-wide">Notes</label>
              <textarea
                {...register("notes")}
                placeholder="Optional notes..."
                rows={2}
                className="w-full text-sm text-[#1a1a1a] placeholder:text-neutral-300 bg-transparent outline-none resize-none"
              />
            </div>

            {/* Deductible toggle */}
            <div className="px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-sm text-[#1a1a1a]">Business expense</p>
                <p className="text-xs text-neutral-400">Mark as tax deductible</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input {...register("isDeductible")} type="checkbox" className="sr-only peer" />
                <div className="w-10 h-6 bg-neutral-200 rounded-full peer peer-checked:bg-[#1a1a1a] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:w-5 after:h-5 after:transition-transform peer-checked:after:translate-x-4" />
              </label>
            </div>
          </div>

          {/* Save */}
          <button
            type="submit"
            disabled={isSubmitting || scanState === "scanning"}
            className="w-full bg-[#1a1a1a] text-white font-medium text-sm py-3.5 rounded-xl hover:bg-neutral-800 disabled:opacity-40 transition-colors"
          >
            {isSubmitting ? "Saving..." : merchant ? `Save — ${merchant}` : "Save receipt"}
          </button>
        </form>
      </div>
    </div>
  )
}
