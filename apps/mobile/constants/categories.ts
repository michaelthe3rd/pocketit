export interface PresetCategory {
  slug: string
  name: string
  color: string
}

export const PRESET_CATEGORIES: PresetCategory[] = [
  { slug: "general",       name: "General",        color: "#6b7280" },
  { slug: "travel",        name: "Travel",          color: "#3b82f6" },
  { slug: "groceries",     name: "Groceries",       color: "#22c55e" },
  { slug: "meals",         name: "Meals & Dining",  color: "#f97316" },
  { slug: "utilities",     name: "Utilities",       color: "#eab308" },
  { slug: "office",        name: "Office Supplies", color: "#8b5cf6" },
  { slug: "healthcare",    name: "Healthcare",      color: "#ec4899" },
  { slug: "transport",     name: "Transport",       color: "#14b8a6" },
  { slug: "entertainment", name: "Entertainment",   color: "#f43f5e" },
  { slug: "shopping",      name: "Shopping",        color: "#a855f7" },
]

// 16-color palette shown in the pro color picker
export const CATEGORY_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#14b8a6", "#3b82f6", "#6366f1", "#8b5cf6",
  "#ec4899", "#f43f5e", "#0ea5e9", "#10b981",
  "#f59e0b", "#a855f7", "#64748b", "#6b7280",
]
