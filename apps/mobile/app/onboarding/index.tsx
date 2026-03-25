import { useState } from "react"
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native"
import { useRouter } from "expo-router"
import { useAuth } from "@clerk/clerk-expo"
import { createApiClient } from "@/lib/api/client"
import { createOnboardingApi } from "@/lib/api/onboarding"
import { Colors } from "@/constants/colors"
import { useTheme } from "@/constants/theme"
import { Type } from "@/constants/typography"
import { SafeAreaView } from "react-native-safe-area-context"

const USER_TYPES = [
  { id: "freelancer", label: "Freelancer", emoji: "💼", desc: "Self-employed, track business expenses" },
  { id: "small-business", label: "Small Business", emoji: "🏢", desc: "Business owner tracking company spend" },
  { id: "employee", label: "Employee", emoji: "👤", desc: "Track personal deductible expenses" },
  { id: "accountant", label: "Accountant", emoji: "📊", desc: "Managing receipts for clients" },
]

export default function OnboardingScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { getToken } = useAuth()
  const [selected, setSelected] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleContinue() {
    if (!selected) return
    setLoading(true)
    try {
      const client = createApiClient(getToken)
      const api = createOnboardingApi(client)
      await api.completeStep("SELECT_USER_TYPE")
      router.push("/onboarding/checklist")
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.inner}>
        <Text style={[styles.title, { color: theme.text.primary }]}>Welcome to PocketIt!</Text>
        <Text style={[styles.subtitle, { color: theme.text.muted }]}>How do you primarily use receipts?</Text>
        <View style={styles.grid}>
          {USER_TYPES.map(({ id, label, emoji, desc }) => (
            <TouchableOpacity
              key={id}
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
                selected === id && { borderColor: Colors.brand[600], backgroundColor: Colors.brand[50] },
              ]}
              onPress={() => setSelected(id)}
            >
              <Text style={styles.emoji}>{emoji}</Text>
              <Text style={[styles.cardLabel, { color: theme.text.primary }]}>{label}</Text>
              <Text style={[styles.cardDesc, { color: theme.text.muted }]}>{desc}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={[styles.button, (!selected || loading) && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={!selected || loading}
        >
          <Text style={styles.buttonText}>{loading ? "Saving..." : "Continue"}</Text>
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
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  card: { width: "47%", borderRadius: 16, padding: 16, borderWidth: 2 },
  emoji: { fontSize: 28, marginBottom: 8 },
  cardLabel: { ...Type.label, marginBottom: 4 },
  cardDesc: { ...Type.meta, lineHeight: 16 },
  button: { backgroundColor: Colors.brand[600], borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", ...Type.label },
})
