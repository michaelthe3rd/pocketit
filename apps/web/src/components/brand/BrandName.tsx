"use client"
import { useGradient, FREE_COLOR } from "@/components/GradientProvider"

export function BrandName({ suffix }: { suffix?: string }) {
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
    <em
      style={{
        fontFamily: "var(--font-supreme), sans-serif",
        fontWeight: 700,
        fontStyle: "italic",
        letterSpacing: "-0.02em",
        lineHeight: 1,
        display: "inline-block",
        paddingRight: "0.2em",
        ...colorStyle,
      }}
    >
      PocketIt{suffix ?? ""}
    </em>
  )
}
