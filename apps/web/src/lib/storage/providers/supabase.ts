import type { StorageProvider } from "../types"

export class SupabaseStorageProvider implements StorageProvider {
  private supabaseUrl: string
  private serviceKey: string
  private bucket: string

  constructor() {
    this.supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    this.serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
    this.bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "receipts"
  }

  async getPresignedUploadUrl(key: string, _mimeType: string, expiresIn = 300): Promise<string> {
    const response = await fetch(
      `${this.supabaseUrl}/storage/v1/object/upload/sign/${this.bucket}/${key}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${this.serviceKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ expiresIn }),
      }
    )
    const data = await response.json()
    return `${this.supabaseUrl}/storage/v1/${data.url}`
  }

  getPublicUrl(key: string): string {
    return `${this.supabaseUrl}/storage/v1/object/public/${this.bucket}/${key}`
  }

  async deleteObject(key: string): Promise<void> {
    await fetch(`${this.supabaseUrl}/storage/v1/object/${this.bucket}/${key}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${this.serviceKey}` },
    })
  }

  async downloadBuffer(key: string): Promise<Buffer> {
    const response = await fetch(
      `${this.supabaseUrl}/storage/v1/object/${this.bucket}/${key}`,
      { headers: { Authorization: `Bearer ${this.serviceKey}` } }
    )
    return Buffer.from(await response.arrayBuffer())
  }
}
