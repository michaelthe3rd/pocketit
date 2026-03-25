import { format, parseISO, startOfYear, endOfYear } from "date-fns"

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date
  return format(d, "MMM d, yyyy")
}

export function getCurrentTaxYear(): number {
  return new Date().getFullYear()
}

export function getTaxYearRange(year: number): { start: Date; end: Date } {
  const start = startOfYear(new Date(year, 0, 1))
  const end = endOfYear(new Date(year, 0, 1))
  return { start, end }
}
