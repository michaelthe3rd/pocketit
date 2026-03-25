"use client"
import { useGradient } from "@/components/GradientProvider"
import { PocketItCirclesIcon } from "./PocketItCirclesIcon"

interface Props {
  size?: number
  className?: string
}

export function PocketItIcon({ size = 32, className }: Props) {
  const { isPro } = useGradient()

  return (
    <span className={className} aria-label="PocketIt" style={{ display: "inline-flex", flexShrink: 0 }}>
      <PocketItCirclesIcon isPro={isPro} size={size} />
    </span>
  )
}
