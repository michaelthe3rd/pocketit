const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"

export async function downloadReceiptsCsv(
  getToken: () => Promise<string | null>,
  taxYear?: number,
): Promise<string> {
  const token = await getToken()
  const params = taxYear ? `?taxYear=${taxYear}` : ""
  const res = await fetch(`${API_BASE_URL}/api/exports/csv${params}`, {
    headers: { Authorization: token ? `Bearer ${token}` : "" },
  })
  if (!res.ok) {
    if (res.status === 403) throw new Error("UPGRADE_REQUIRED")
    throw new Error(`Export failed: ${res.status}`)
  }
  return res.text()
}
