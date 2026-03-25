"use client"
import { useState } from "react"
import { useTheme } from "next-themes"
import { useGradient } from "@/components/GradientProvider"

interface MonthData {
  month: string
  total: number
  deductible: number
}

export function SpendingChart({ data }: { data: MonthData[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const { gradient } = useGradient()

  const max = Math.max(...data.map(m => m.total), 1)
  const h = hovered !== null ? data[hovered] : null

  return (
    <div className="bg-white dark:bg-[#1e1e26] border border-neutral-100 dark:border-neutral-800 rounded-2xl p-6">
      <h2 className="font-medium text-[#1a1a1a] dark:text-white text-sm mb-1">Monthly Spending</h2>
      <p className="text-xs text-neutral-400 mb-5">{new Date().getFullYear()}</p>

      <div className="relative flex items-end gap-[6px] h-[120px]">
        {data.map((m, i) => {
          const isHov = hovered === i
          const dimmed = hovered !== null && !isHov
          const pct = m.total > 0 ? Math.max((m.total / max) * 100, 5) : 2

          return (
            <div
              key={m.month}
              className="relative flex-1 flex flex-col items-center justify-end h-full group"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              {/* Tooltip */}
              {isHov && (
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
                  <div className="bg-[#1a1a1a] dark:bg-white rounded-xl px-3 py-2 whitespace-nowrap shadow-lg">
                    <p className="text-[11px] font-semibold mb-0.5 text-white dark:text-[#1a1a1a]">{m.month}</p>
                    <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                      Spent <span className="text-white dark:text-[#1a1a1a] font-medium">${m.total.toFixed(2)}</span>
                    </p>
                    {m.deductible > 0 && (
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        Deductible <span className="text-white dark:text-[#1a1a1a] font-medium">${m.deductible.toFixed(2)}</span>
                      </p>
                    )}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#1a1a1a] dark:border-t-white" />
                  </div>
                </div>
              )}

              {/* Bar */}
              <div
                className="w-full rounded-[3px] transition-opacity duration-100"
                style={{
                  height: `${pct}%`,
                  background: m.total > 0
                    ? (isHov
                        ? (gradient ?? "linear-gradient(180deg, var(--accent-from), var(--accent-to))")
                        : isDark ? "color-mix(in srgb, var(--accent-from) 50%, transparent)" : "#1a1a1a")
                    : isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb",
                  opacity: dimmed ? 0.3 : 1,
                }}
              />

              {/* Month label */}
              <span
                className="mt-1.5 text-[10px] transition-colors"
                style={{
                  color: isHov
                    ? isDark ? "#fff" : "#1a1a1a"
                    : isDark ? "rgba(255,255,255,0.35)" : "#a3a3a3",
                  fontWeight: isHov ? 600 : 400,
                }}
              >
                {m.month}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
