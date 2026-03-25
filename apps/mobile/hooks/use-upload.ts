import { useState } from "react"
import { useAuth } from "@clerk/clerk-expo"
import * as FileSystem from "expo-file-system/legacy"
import * as ImageManipulator from "expo-image-manipulator"

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"
const OCR_MAX_PX = 1200

export interface ScanResult {
  merchant: string
  amount: number
  currency: string
  date: string
  notes?: string | null
  suggestedCategory?: string | null
  isDeductible?: boolean
  imageKey?: string
  imageUrl?: string
  /** ID of the processing-status stub receipt created in the DB, so review.tsx can PATCH it on confirm */
  processingId?: string
}

export function useUpload() {
  const { getToken } = useAuth()
  const [scanning, setScanning] = useState(false)

  async function scan(fileUri: string, mimeType: string): Promise<ScanResult> {
    setScanning(true)
    try {
      const token = await getToken()
      const authHeader = token ? `Bearer ${token}` : ""

      // 1. Resize image for OCR (reduces token count ~60-70%, cuts cost)
      const resized = await ImageManipulator.manipulateAsync(
        fileUri,
        [{ resize: { width: OCR_MAX_PX } }],
        { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
      )
      const base64 = await FileSystem.readAsStringAsync(resized.uri, {
        encoding: "base64" as FileSystem.EncodingType,
      })

      // 2. Try to get a presigned upload URL (non-blocking — OCR still runs if storage not configured)
      let uploadUrl: string | null = null
      let objectKey: string | null = null
      let imageUrl: string | null = null
      try {
        const uploadUrlRes = await fetch(`${API_BASE_URL}/api/receipts/upload-url`, {
          method: "POST",
          headers: { Authorization: authHeader, "Content-Type": "application/json" },
          body: JSON.stringify({ mimeType }),
        })
        if (uploadUrlRes.ok) {
          const data = await uploadUrlRes.json()
          uploadUrl = data.uploadUrl
          objectKey = data.objectKey
          imageUrl = data.imageUrl
        }
      } catch {}

      // 3. Run OCR + upload to storage in parallel
      const uploadPromise = uploadUrl
        ? FileSystem.uploadAsync(uploadUrl, fileUri, {
            httpMethod: "PUT",
            headers: { "Content-Type": mimeType },
            uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
          }).catch(() => {})
        : Promise.resolve()

      const ocrRes = await Promise.all([
        uploadPromise,
        fetch(`${API_BASE_URL}/api/receipts/ocr`, {
          method: "POST",
          headers: { Authorization: authHeader, "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64, mimeType }),
        }),
      ]).then(([, res]) => res)

      if (!ocrRes.ok) {
        const data = await ocrRes.json().catch(() => ({}))
        if (data?.error === "SCAN_LIMIT_REACHED" || ocrRes.status === 403) {
          throw new Error("SCAN_LIMIT_REACHED")
        }
        throw new Error(data?.error ?? "Scan failed")
      }

      const ocr = await ocrRes.json() as Omit<ScanResult, "imageKey" | "imageUrl" | "processingId">

      // 4. Create a processing stub in the DB so the receipt appears in the list
      //    immediately with a "Saving…" badge while the user is on the review screen.
      //    If this fails we fall back to a fresh create on confirm — non-fatal.
      let processingId: string | undefined
      try {
        const stubRes = await fetch(`${API_BASE_URL}/api/receipts`, {
          method: "POST",
          headers: { Authorization: authHeader, "Content-Type": "application/json" },
          body: JSON.stringify({
            merchant: ocr.merchant || "Scanning…",
            amount: ocr.amount || 0,
            currency: ocr.currency || "CAD",
            date: ocr.date ? new Date(ocr.date).getTime() : Date.now(),
            imageKey: objectKey ?? undefined,
            imageUrl: imageUrl ?? undefined,
            taxYear: new Date().getFullYear(),
            isDeductible: ocr.isDeductible ?? false,
            tags: [],
            status: "processing",
          }),
        })
        if (stubRes.ok) {
          const { id } = await stubRes.json()
          processingId = id
          console.log("[useUpload] processing stub created:", processingId)
        }
      } catch (e) {
        console.warn("[useUpload] failed to create processing stub:", e)
      }

      return {
        ...ocr,
        imageKey: objectKey ?? undefined,
        imageUrl: imageUrl ?? undefined,
        processingId,
      }
    } finally {
      setScanning(false)
    }
  }

  return { scanning, scan }
}
