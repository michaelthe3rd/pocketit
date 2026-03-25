import { ClerkProvider, useAuth } from "@clerk/clerk-expo"
import { Stack, useRouter, useSegments } from "expo-router"
import { SafeAreaProvider } from "react-native-safe-area-context"
import * as SecureStore from "expo-secure-store"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { View, StyleSheet, useColorScheme } from "react-native"
import { useState, useEffect } from "react"
import { useFonts } from "expo-font"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { ThemeModeContext, type ThemeMode } from "@/constants/theme"
import { usePlan } from "@/constants/plan"

// expo-alternate-app-icons requires a native build — silently skip in Expo Go
let _setAlternateIcon: ((name: string | null) => Promise<void>) | null = null
let _supportsAlternateIcons = false
try {
  const mod = require("expo-alternate-app-icons")
  _setAlternateIcon = mod.setAlternateAppIconAsync
  _supportsAlternateIcons = mod.supportsAlternateIcons ?? false
} catch {}

const THEME_KEY = "@pocketit/theme_mode"

const tokenCache = {
  async getToken(key: string) {
    try { return await SecureStore.getItemAsync(key) } catch { return null }
  },
  async saveToken(key: string, value: string) {
    try { await SecureStore.setItemAsync(key, value) } catch {}
  },
}

function AuthGuard() {
  const { isSignedIn, isLoaded } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (!isLoaded) return
    const inAuthGroup = segments[0] === "(auth)"
    if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/sign-in")
    }
  }, [isSignedIn, isLoaded, segments])

  return null
}

function AppIconSync() {
  const { isSignedIn } = useAuth()
  const { isPro } = usePlan()

  useEffect(() => {
    if (!isSignedIn || !_supportsAlternateIcons || !_setAlternateIcon) return
    _setAlternateIcon(isPro ? null : "free").catch(() => {})
  }, [isSignedIn, isPro])

  return null
}

function RootLayoutNav() {
  return (
    <>
      <AuthGuard />
      <AppIconSync />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="pro-profile" options={{ animation: "none" }} />
      </Stack>
    </>
  )
}

export default function RootLayout() {
  const systemScheme = useColorScheme()
  const [mode, setModeState] = useState<ThemeMode>("system")
  const [themeLoaded, setThemeLoaded] = useState(false)
  const [fontsLoaded] = useFonts({
    Gambarino: require("../assets/fonts/Gambarino-Regular.ttf"),
    "SupremeLL-Regular":    require("../assets/fonts/SupremeLL-Regular.otf"),
    "SupremeLL-Medium":     require("../assets/fonts/SupremeLL-Medium.otf"),
    "SupremeLL-Bold":       require("../assets/fonts/SupremeLL-Bold.otf"),
    "SupremeLL-BoldItalic": require("../assets/fonts/SupremeLL-BoldItalic.otf"),
  })

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then(saved => {
      if (saved === "light" || saved === "dark" || saved === "system") {
        setModeState(saved)
      }
      setThemeLoaded(true)
    }).catch(() => setThemeLoaded(true))
  }, [])

  function setMode(m: ThemeMode) {
    setModeState(m)
    AsyncStorage.setItem(THEME_KEY, m).catch(() => {})
  }

  const ready = fontsLoaded && themeLoaded
  const effectiveScheme = mode === "system" ? systemScheme : mode
  const isDark = effectiveScheme === "dark"

  return (
    <ThemeModeContext.Provider value={{ mode, setMode }}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ClerkProvider
          publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!}
          tokenCache={tokenCache}
        >
          <SafeAreaProvider>
            {ready && <RootLayoutNav />}
            {!ready && (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? "#000000" : "#f9f9f8" }]} />
            )}
          </SafeAreaProvider>
        </ClerkProvider>
      </GestureHandlerRootView>
    </ThemeModeContext.Provider>
  )
}
