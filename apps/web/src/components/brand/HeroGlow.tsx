"use client"
import { useGradient } from "@/components/GradientProvider"

export function HeroGlow() {
  const { gradientFrom, gradientTo } = useGradient()

  return (
    <>
      <div aria-hidden className="absolute -top-20 left-1/2 -translate-x-1/2 w-[900px] h-[600px] opacity-[0.13] blur-3xl pointer-events-none"
        style={{ background: `conic-gradient(from 200deg at 50% 40%, ${gradientFrom}, ${gradientTo}, ${gradientFrom})` }} />
      <div aria-hidden className="absolute top-10 left-1/4 w-[400px] h-[400px] opacity-[0.07] blur-[80px] pointer-events-none"
        style={{ background: gradientTo }} />
      <div aria-hidden className="absolute top-10 right-1/4 w-[400px] h-[400px] opacity-[0.07] blur-[80px] pointer-events-none"
        style={{ background: gradientFrom }} />
    </>
  )
}
