"use client"
import posthog from "posthog-js"

let initialized = false

export function initPosthog() {
  if (initialized || typeof window === "undefined") return
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
  if (!key) return
  posthog.init(key, { api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://app.posthog.com" })
  initialized = true
}

export { posthog }
