export interface StorageProvider {
  getPresignedUploadUrl(key: string, mimeType: string, expiresIn?: number): Promise<string>
  getPublicUrl(key: string): string
  deleteObject(key: string): Promise<void>
  downloadBuffer(key: string): Promise<Buffer>
}
