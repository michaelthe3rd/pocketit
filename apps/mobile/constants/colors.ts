// Matches web app's design system exactly
export const Colors = {
  // Backgrounds
  bg:       "#f9f9f8",   // web: bg-[#fafaf9]
  card:     "#ffffff",
  cardAlt:  "#f4f4f2",   // subtle inner card

  // Brand dark (web: bg-[#1a1a1a])
  dark:     "#1a1a1a",

  // Brand green (Pro plan gradient)
  brand: {
    50:  "#f0fdf4",
    100: "#dcfce7",
    500: "#22c55e",
    600: "#16a34a",
    700: "#15803d",
  },

  // Text — mirrors web neutral palette
  text: {
    primary:   "#111111",   // web: text-[#1a1a1a]
    secondary: "#6b7280",   // web: text-neutral-500
    muted:     "#9ca3af",   // web: text-neutral-400
    inverse:   "#ffffff",
  },

  // Borders — web: border-neutral-100 / #f5f5f4
  border:      "#ebebea",
  borderStrong:"#d4d4d0",

  // Utility
  white:   "#ffffff",
  black:   "#000000",
  error:   "#ef4444",
  success: "#22c55e",
}
