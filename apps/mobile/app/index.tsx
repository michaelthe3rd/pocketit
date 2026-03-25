import { useAuth } from "@clerk/clerk-expo"
import { Redirect } from "expo-router"
import { View, StyleSheet } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { PocketItLogo } from "@/components/PocketItLogo"
import { useTheme } from "@/constants/theme"

export default function IndexScreen() {
  const { isSignedIn, isLoaded } = useAuth()
  const theme = useTheme()

  if (isLoaded && isSignedIn) return <Redirect href="/(tabs)/dashboard" />
  if (isLoaded && !isSignedIn) return <Redirect href="/(auth)/sign-up" />

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top", "bottom"]}>
      <View style={styles.center}>
        <PocketItLogo size={48} textColor={theme.text.primary} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
})
