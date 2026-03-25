import { createContext, useContext } from "react"
import { useColorScheme } from "react-native"

export const lightTheme = {
  isDark: false,
  bg:           "#f9f9f8",
  bgSecondary:  "#f1f1ef",
  card:         "#ffffff",
  cardAlt:      "#f4f4f2",
  dark:         "#2c2c2c",
  border:       "#ebebea",
  borderStrong: "#d4d4d0",
  text: {
    primary:   "#111111",
    secondary: "#6b7280",
    muted:     "#9ca3af",
    inverse:   "#ffffff",
  },
  icon:         "#4b5563",
  tabBar: {
    bg:       "#1a1a1a",
    active:   "#ffffff",
    inactive: "rgba(255,255,255,0.38)",
    glow:     "rgba(0,0,0,0.07)",
    border:   "rgba(0,0,0,0.12)",
  },
  scanOverlay: "rgba(0,0,0,0.5)",
}

export const darkTheme = {
  isDark: true,
  bg:           "#000000",
  bgSecondary:  "#0d0d0d",
  card:         "#1a1a1a",
  cardAlt:      "#222222",
  dark:         "#ffffff",
  border:       "rgba(255,255,255,0.09)",
  borderStrong: "rgba(255,255,255,0.18)",
  text: {
    primary:   "#ffffff",
    secondary: "rgba(255,255,255,0.6)",
    muted:     "rgba(255,255,255,0.35)",
    inverse:   "#000000",
  },
  icon:         "#ffffff",
  tabBar: {
    bg:       "#111111",
    active:   "#ffffff",
    inactive: "rgba(255,255,255,0.35)",
    glow:     "rgba(255,255,255,0.10)",
    border:   "rgba(255,255,255,0.08)",
  },
  scanOverlay: "rgba(0,0,0,0.6)",
}

export type Theme = typeof lightTheme
export type ThemeMode = "system" | "light" | "dark"

export const ThemeModeContext = createContext<{
  mode: ThemeMode
  setMode: (m: ThemeMode) => void
}>({ mode: "system", setMode: () => {} })

export function useThemeMode() {
  return useContext(ThemeModeContext)
}

export function useTheme(): Theme {
  const scheme = useColorScheme()
  const { mode } = useContext(ThemeModeContext)
  const effective = mode === "system" ? scheme : mode
  return effective === "dark" ? darkTheme : lightTheme
}
