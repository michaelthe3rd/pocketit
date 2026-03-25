"use client"
import { useGradient } from "@/components/GradientProvider"
import { BrandName } from "./BrandName"
import { PocketItCirclesIcon } from "./PocketItCirclesIcon"

interface Props {
  size?: "sm" | "md" | "lg"
  showIcon?: boolean
  className?: string
}

const sizes = {
  sm: { iconSize: 28, fontSize: "1.1rem", gap: "0.5rem"  },
  md: { iconSize: 34, fontSize: "1.3rem", gap: "0.55rem" },
  lg: { iconSize: 44, fontSize: "1.75rem", gap: "0.7rem" },
}

export function PocketItLogo({ size = "md", showIcon = true, className }: Props) {
  const s = sizes[size]
  const { isPro } = useGradient()

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: showIcon ? s.gap : 0,
        userSelect: "none",
        textDecoration: "none",
      }}
    >
      {showIcon && (
        <span aria-hidden style={{ display: "inline-flex", flexShrink: 0 }}>
          <PocketItCirclesIcon isPro={isPro} size={s.iconSize} />
        </span>
      )}

      <span className="hidden sm:inline" style={{ fontSize: s.fontSize, lineHeight: 1 }}>
        <BrandName />
      </span>
    </span>
  )
}
