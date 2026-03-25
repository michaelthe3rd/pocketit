import type { StorageProvider } from "./types"
import { S3Provider } from "./providers/s3"
import { SupabaseStorageProvider } from "./providers/supabase"

export function getStorageProvider(): StorageProvider {
  const provider = process.env.STORAGE_PROVIDER ?? "s3"
  switch (provider) {
    case "s3": return new S3Provider()
    case "supabase": return new SupabaseStorageProvider()
    default: throw new Error(`Unknown storage provider: ${provider}`)
  }
}

export type { StorageProvider } from "./types"
