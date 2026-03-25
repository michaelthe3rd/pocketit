import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native"
import { useRouter } from "expo-router"
import { Colors } from "@/constants/colors"
import { useTheme } from "@/constants/theme"
import { Type } from "@/constants/typography"
import { SafeAreaView } from "react-native-safe-area-context"

const STEPS = [
  { key: "UPLOAD_FIRST_RECEIPT", label: "Upload your first receipt", reward: "+5 scan credits" },
  { key: "SET_FIRST_CATEGORY", label: "Create a category", reward: "+2 scan credits" },
  { key: "CONNECT_REFERRAL", label: "Refer a friend", reward: "+3 scan credits" },
  { key: "COMPLETE_PROFILE", label: "Complete your profile", reward: "+2 scan credits" },
]

export default function OnboardingChecklistScreen() {
  const router = useRouter()
  const theme = useTheme()

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.inner}>
        <Text style={[styles.title, { color: theme.text.primary }]}>You're all set!</Text>
        <Text style={[styles.subtitle, { color: theme.text.muted }]}>Complete these steps to earn free scan credits.</Text>
        {STEPS.map(({ key, label, reward }) => (
          <View key={key} style={[styles.step, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.stepBadge}><Text style={styles.stepPlus}>+</Text></View>
            <View style={styles.stepText}>
              <Text style={[styles.stepLabel, { color: theme.text.primary }]}>{label}</Text>
              <Text style={styles.stepReward}>{reward}</Text>
            </View>
          </View>
        ))}
        <TouchableOpacity
          style={[styles.skipButton, { borderColor: theme.border }]}
          onPress={() => router.replace("/(tabs)/dashboard")}
        >
          <Text style={[styles.skipText, { color: theme.text.muted }]}>Skip → Go to Dashboard</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { padding: 24 },
  title: { ...Type.pageTitle, textAlign: "center", marginBottom: 8 },
  subtitle: { ...Type.body, textAlign: "center", marginBottom: 24 },
  step: { borderRadius: 16, padding: 16, flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12, borderWidth: 1 },
  stepBadge: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.brand[50], alignItems: "center", justifyContent: "center" },
  stepPlus: { color: Colors.brand[600], fontFamily: "SupremeLL-Medium", fontSize: 18 },
  stepText: { flex: 1 },
  stepLabel: { ...Type.label },
  stepReward: { ...Type.meta, color: Colors.brand[600], fontFamily: "SupremeLL-Medium", marginTop: 2 },
  skipButton: { borderWidth: 1, borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  skipText: { ...Type.label },
})
