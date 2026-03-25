const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"

async function getAuthHeaders(getToken: () => Promise<string | null>): Promise<HeadersInit> {
  const token = await getToken()
  if (!token) {
    console.warn("[api] getToken() returned null — request will be sent without auth")
  }
  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
    "Bypass-Tunnel-Reminder": "true",
  }
}

async function parseErrorBody(res: Response): Promise<string> {
  try {
    const text = await res.text()
    try {
      const json = JSON.parse(text)
      return json?.error ?? json?.message ?? text.slice(0, 200)
    } catch {
      return text.slice(0, 200)
    }
  } catch {
    return ""
  }
}

export function createApiClient(getToken: () => Promise<string | null>) {
  async function get<T>(path: string): Promise<T> {
    console.log(`[api] GET ${path}`)
    const headers = await getAuthHeaders(getToken)
    const res = await fetch(`${API_BASE_URL}${path}`, { headers })
    if (!res.ok) {
      const body = await parseErrorBody(res)
      console.error(`[api] GET ${path} → ${res.status}`, body)
      throw new Error(`API ${res.status}${body ? `: ${body}` : ""}`)
    }
    const data = await res.json()
    console.log(`[api] GET ${path} → 200`, typeof data === "object" && "total" in data ? `(${(data as any).total} items)` : "")
    return data
  }

  async function post<T>(path: string, body: unknown): Promise<T> {
    console.log(`[api] POST ${path}`)
    const headers = await getAuthHeaders(getToken)
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const errBody = await parseErrorBody(res)
      console.error(`[api] POST ${path} → ${res.status}`, errBody)
      throw new Error(`API ${res.status}${errBody ? `: ${errBody}` : ""}`)
    }
    return res.json()
  }

  async function patch<T>(path: string, body: unknown): Promise<T> {
    console.log(`[api] PATCH ${path}`)
    const headers = await getAuthHeaders(getToken)
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const errBody = await parseErrorBody(res)
      console.error(`[api] PATCH ${path} → ${res.status}`, errBody)
      throw new Error(`API ${res.status}${errBody ? `: ${errBody}` : ""}`)
    }
    return res.json()
  }

  async function del(path: string): Promise<void> {
    console.log(`[api] DELETE ${path}`)
    const headers = await getAuthHeaders(getToken)
    const res = await fetch(`${API_BASE_URL}${path}`, { method: "DELETE", headers })
    if (!res.ok) {
      const errBody = await parseErrorBody(res)
      console.error(`[api] DELETE ${path} → ${res.status}`, errBody)
    }
  }

  return { get, post, patch, del }
}
