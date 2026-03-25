"use client"
import { useGradient, FREE_COLOR } from "@/components/GradientProvider"

export function GradientWord({ children, className }: { children: React.ReactNode; className?: string }) {
  const { gradient } = useGradient()

  const colorStyle = gradient
    ? {
        backgroundImage: "linear-gradient(135deg, var(--accent-from), var(--accent-to))",
        WebkitBackgroundClip: "text" as const,
        WebkitTextFillColor: "transparent" as const,
        backgroundClip: "text" as const,
      }
    : { color: FREE_COLOR }

  return (
    <span className={className} style={{ display: "inline-block", paddingRight: "0.1em", ...colorStyle }}>
      {children}
    </span>
  )
}
