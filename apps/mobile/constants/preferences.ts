import { useState, useEffect, useCallback } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"

const PREFS_KEY = "@pocketit/preferences"

export type Currency =
  | "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "JPY"
  | "CHF" | "CNY" | "INR" | "BRL" | "MXN" | "SGD" | "KRW" | "SEK" | "NOK" | "DKK"

export type DateFormat = "MM/DD/YYYY" | "DD/MM/YYYY" | "YYYY-MM-DD"
export type NumberFormat = "1,234.56" | "1.234,56" | "1 234,56"
export type WeekStart = "sunday" | "monday" | "saturday"
export type Language = "en" | "es" | "fr" | "de" | "pt" | "it" | "nl" | "ja" | "zh" | "ko"

export interface AppPreferences {
  currency: Currency
  dateFormat: DateFormat
  numberFormat: NumberFormat
  taxYearStartMonth: number  // 1–12
  weekStartsOn: WeekStart
  language: Language
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  currency: "CAD",
  dateFormat: "MM/DD/YYYY",
  numberFormat: "1,234.56",
  taxYearStartMonth: 1,
  weekStartsOn: "sunday",
  language: "en",
}

export const CURRENCIES: { value: Currency; label: string; symbol: string }[] = [
  { value: "USD", label: "US Dollar",          symbol: "$"   },
  { value: "EUR", label: "Euro",               symbol: "€"   },
  { value: "GBP", label: "British Pound",      symbol: "£"   },
  { value: "CAD", label: "Canadian Dollar",    symbol: "CA$" },
  { value: "AUD", label: "Australian Dollar",  symbol: "A$"  },
  { value: "JPY", label: "Japanese Yen",       symbol: "¥"   },
  { value: "CHF", label: "Swiss Franc",        symbol: "Fr"  },
  { value: "CNY", label: "Chinese Yuan",       symbol: "¥"   },
  { value: "INR", label: "Indian Rupee",       symbol: "₹"   },
  { value: "BRL", label: "Brazilian Real",     symbol: "R$"  },
  { value: "MXN", label: "Mexican Peso",       symbol: "MX$" },
  { value: "SGD", label: "Singapore Dollar",   symbol: "S$"  },
  { value: "KRW", label: "Korean Won",         symbol: "₩"   },
  { value: "SEK", label: "Swedish Krona",      symbol: "kr"  },
  { value: "NOK", label: "Norwegian Krone",    symbol: "kr"  },
  { value: "DKK", label: "Danish Krone",       symbol: "kr"  },
]

export const DATE_FORMATS: { value: DateFormat; label: string; example: string }[] = [
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY", example: "03/21/2026" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY", example: "21/03/2026" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD", example: "2026-03-21" },
]

export const NUMBER_FORMATS: { value: NumberFormat; label: string }[] = [
  { value: "1,234.56", label: "1,234.56  — US / UK"        },
  { value: "1.234,56", label: "1.234,56  — Europe"         },
  { value: "1 234,56", label: "1 234,56  — France / Russia" },
]

export const WEEK_STARTS: { value: WeekStart; label: string }[] = [
  { value: "sunday",   label: "Sunday"   },
  { value: "monday",   label: "Monday"   },
  { value: "saturday", label: "Saturday" },
]

export const LANGUAGES: { value: Language; label: string; native: string }[] = [
  { value: "en", label: "English",    native: "English"    },
  { value: "es", label: "Spanish",    native: "Español"    },
  { value: "fr", label: "French",     native: "Français"   },
  { value: "de", label: "German",     native: "Deutsch"    },
  { value: "pt", label: "Portuguese", native: "Português"  },
  { value: "it", label: "Italian",    native: "Italiano"   },
  { value: "nl", label: "Dutch",      native: "Nederlands" },
  { value: "ja", label: "Japanese",   native: "日本語"      },
  { value: "zh", label: "Chinese",    native: "中文"        },
  { value: "ko", label: "Korean",     native: "한국어"       },
]

export const TAX_YEAR_PRESETS: { month: number; label: string; note: string }[] = [
  { month: 1,  label: "January 1",  note: "US, Canada, most countries" },
  { month: 4,  label: "April 1",    note: "Japan, some Canadian provinces" },
  { month: 4,  label: "April 6",    note: "United Kingdom" },
  { month: 7,  label: "July 1",     note: "Australia, New Zealand" },
  { month: 10, label: "October 1",  note: "US Federal fiscal year" },
]

export const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
]

export function usePreferences() {
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULT_PREFERENCES)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(PREFS_KEY)
      .then(raw => {
        if (raw) {
          try { setPrefs({ ...DEFAULT_PREFERENCES, ...JSON.parse(raw) }) } catch {}
        }
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [])

  const update = useCallback(async (patch: Partial<AppPreferences>) => {
    setPrefs(prev => {
      const next = { ...prev, ...patch }
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => {})
      return next
    })
  }, [])

  return { prefs, update, loaded }
}
