import * as FileSystem from "expo-file-system/legacy"

export async function uploadToPresignedUrl(
  uploadUrl: string,
  fileUri: string,
  mimeType: string
): Promise<void> {
  const result = await FileSystem.uploadAsync(uploadUrl, fileUri, {
    httpMethod: "PUT",
    headers: { "Content-Type": mimeType },
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
  })
  if (result.status !== 200) {
    throw new Error(`Upload failed: ${result.status}`)
  }
}
