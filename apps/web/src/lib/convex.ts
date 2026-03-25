import { ConvexHttpClient } from "convex/browser"

// Server-side unauthenticated client (for webhooks)
export function getConvexClient() {
  return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!)
}
