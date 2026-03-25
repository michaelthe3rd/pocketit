export interface ApiResponse<T> {
  data: T
  success: true
}

export interface ApiError {
  error: string
  code?: string
  success: false
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
