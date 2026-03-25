import { useState, useEffect } from "react"
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Dimensions, Platform, UIManager } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useRouter } from "expo-router"
import Svg, { Path } from "react-native-svg"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"
import { useTheme } from "@/constants/theme"
import { useScrollTabBar } from "@/constants/tab-bar"
import { usePlan } from "@/constants/plan"
import { PROFILES, WORK_PROFILE_KEY, type WorkProfile } from "@/components/WorkProfileModal"

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

const { width: SCREEN_W } = Dimensions.get("window")
const CARD_W = (SCREEN_W - 40 - 10) / 2

function BackIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function CheckIcon({ color }: { color: string }) {
  return (
    <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
      <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function LockIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M7 11V7a5 5 0 0110 0v4" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export default function ProProfileScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { onScroll } = useScrollTabBar()
  const { isPro } = usePlan()

  const [selected, setSelected] = useState<WorkProfile | null>(null)
  const [savedProfile, setSavedProfile] = useState<WorkProfile | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(WORK_PROFILE_KEY).then(v => {
      if (v) { setSelected(v as WorkProfile); setSavedProfile(v as WorkProfile) }
    })
  }, [])

  async function handleSave() {
    if (!selected) return
    setSaving(true)
    await AsyncStorage.setItem(WORK_PROFILE_KEY, selected)
    setSavedProfile(selected)
    setSaving(false)
    setTimeout(() => router.navigate("/(tabs)/settings"), 500)
  }

  // ─── Non-Pro locked ───────────────────────────────────────────────────────
  if (!isPro) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.navigate("/(tabs)/settings")} style={styles.backBtn} activeOpacity={0.7} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <BackIcon color={theme.icon} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Pro Profile</Text>
          </View>

          <View style={[styles.lockedCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.lockedIconRing, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "28" }]}>
              <LockIcon color={Colors.brand[600]} />
            </View>
            <Text style={[styles.lockedTitle, { color: theme.text.primary }]}>Pro feature</Text>
            <Text style={[styles.lockedBody, { color: theme.text.muted }]}>
              Tell PocketIt about your work situation and we'll automatically surface which expenses are likely tax-deductible for you — saving hours every tax season.
            </Text>
            <View style={[styles.featureDivider, { borderTopColor: theme.border }]}>
              {[
                "Auto-tag deductible expenses by category",
                "Profile-specific suggestions (remote, freelance, travel…)",
                "Estimated tax savings shown in Analytics",
              ].map(f => (
                <View key={f} style={styles.featureRow}>
                  <View style={[styles.featureDot, { backgroundColor: Colors.brand[600] }]} />
                  <Text style={[styles.featureText, { color: theme.text.secondary }]}>{f}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity style={[styles.upgradeBtn, { backgroundColor: Colors.brand[600] + "12", borderWidth: 1, borderColor: Colors.brand[600] + "35" }]} onPress={() => router.push("/(tabs)/settings/billing")} activeOpacity={0.82}>
              <Text style={[styles.upgradeBtnText, { color: Colors.brand[600] }]}>Upgrade to Pro</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  // ─── Pro view ─────────────────────────────────────────────────────────────
  const selectedProfile = PROFILES.find(p => p.id === selected)
  const hasChanged = selected !== savedProfile
  const saveLabel = saving ? "Saving…" : !hasChanged && savedProfile ? "Saved ✓" : "Save profile"
  const canSave = !!selected && !saving && hasChanged

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.navigate("/(tabs)/settings")} style={styles.backBtn} activeOpacity={0.7} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <BackIcon color={theme.icon} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Pro Profile</Text>
        </View>

        <Text style={[styles.subtitle, { color: theme.text.muted }]}>
          We'll use this to surface expenses that are likely tax-deductible for your work situation.
        </Text>

        {/* 2-col grid — matches analytics modal */}
        <View style={styles.grid}>
          {PROFILES.map(p => {
            const active = selected === p.id
            return (
              <TouchableOpacity
                key={p.id}
                style={[
                  styles.gridCard,
                  {
                    width: CARD_W,
                    backgroundColor: active
                      ? Colors.brand[600] + "0e"
                      : theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.025)",
                    borderColor: active ? Colors.brand[600] : theme.border,
                    borderWidth: active ? 1.5 : 1,
                  },
                ]}
                onPress={() => setSelected(p.id)}
                activeOpacity={0.72}
              >
                {active && (
                  <View style={[styles.checkBadge, { backgroundColor: Colors.brand[600] }]}>
                    <CheckIcon color="#fff" />
                  </View>
                )}
                <View style={[styles.iconWrap, {
                  backgroundColor: active ? Colors.brand[600] + "18" : (theme.isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)"),
                }]}>
                  <p.Icon color={active ? Colors.brand[600] : theme.text.secondary} />
                </View>
                <Text style={[styles.gridLabel, { color: active ? Colors.brand[600] : theme.text.primary }]}>{p.label}</Text>
                <Text style={[styles.gridSub, { color: theme.text.muted }]}>{p.subtitle}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {/* Deductible preview */}
        <View style={[
          styles.previewBox,
          {
            borderColor: selectedProfile ? Colors.brand[600] + "30" : theme.border,
            backgroundColor: selectedProfile
              ? Colors.brand[600] + "07"
              : theme.isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.018)",
          },
        ]}>
          {selectedProfile ? (
            <>
              <Text style={[styles.previewHeading, { color: Colors.brand[600] }]}>Possible deductibles for you</Text>
              <View style={styles.chipRow}>
                {selectedProfile.deductibles.map(d => (
                  <View key={d} style={[styles.chip, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "28" }]}>
                    <Text style={[styles.chipText, { color: Colors.brand[600] }]}>{d}</Text>
                  </View>
                ))}
              </View>
              <Text style={[styles.previewNote, { color: theme.text.muted }]}>
                Your custom tax-deductible categories are also included.
              </Text>
            </>
          ) : (
            <Text style={[styles.previewEmpty, { color: theme.text.muted }]}>
              Select your work situation above to see suggested deductibles
            </Text>
          )}
        </View>

        <TouchableOpacity
          onPress={canSave ? handleSave : undefined}
          activeOpacity={0.8}
          disabled={!canSave}
          style={[styles.saveBtn, canSave
            ? { backgroundColor: Colors.brand[600] }
            : (!hasChanged && savedProfile)
            ? { backgroundColor: Colors.brand[600] + "20", borderWidth: 1, borderColor: Colors.brand[600] + "40" }
            : { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border }
          ]}
        >
          <Text style={[styles.saveBtnText, { color: canSave ? "#fff" : (!hasChanged && savedProfile) ? Colors.brand[600] : theme.text.muted }]}>{saveLabel}</Text>
        </TouchableOpacity>

        <Text style={[styles.note, { color: theme.text.muted }]}>
          This only affects suggestions — your data stays yours. You can update this anytime.
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },

  header: { flexDirection: "row", alignItems: "center", marginLeft: -6, paddingTop: 8, paddingBottom: 16 },
  backBtn: { marginRight: 6 },
  headerTitle: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.3, flex: 1 },

  subtitle: { fontFamily: "SupremeLL-Regular", fontSize: 14, lineHeight: 20, marginBottom: 20 },

  // 2-col grid
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  gridCard: {
    borderRadius: 18, padding: 16, paddingBottom: 18,
    position: "relative", overflow: "hidden",
  },
  checkBadge: {
    position: "absolute", top: 12, right: 12,
    width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 13,
    alignItems: "center", justifyContent: "center", marginBottom: 12,
  },
  gridLabel: { fontFamily: "SupremeLL-Bold", fontSize: 14, letterSpacing: -0.2, marginBottom: 3 },
  gridSub: { fontFamily: "SupremeLL-Regular", fontSize: 12, lineHeight: 16 },

  // Preview box
  previewBox: {
    borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 20,
    minHeight: 68, justifyContent: "center",
  },
  previewHeading: { fontFamily: "SupremeLL-Bold", fontSize: 12, letterSpacing: 0.2, marginBottom: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 10 },
  chip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 5 },
  chipText: { fontFamily: "SupremeLL-Medium", fontSize: 12 },
  previewNote: { fontFamily: "SupremeLL-Regular", fontSize: 11, lineHeight: 15 },
  previewEmpty: { fontFamily: "SupremeLL-Regular", fontSize: 13, textAlign: "center" },

  saveBtn: { borderRadius: 14, paddingVertical: 15, alignItems: "center", marginBottom: 14 },
  saveBtnText: { fontFamily: "SupremeLL-Medium", fontSize: 15 },

  note: { ...Type.meta, textAlign: "center", paddingHorizontal: 8, lineHeight: 18 },

  // Locked
  lockedCard: { borderWidth: 1, borderRadius: 20, padding: 24, alignItems: "center" },
  lockedIconRing: { width: 52, height: 52, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  lockedTitle: { fontFamily: "SupremeLL-Bold", fontSize: 18, letterSpacing: -0.3, marginBottom: 10 },
  lockedBody: { fontFamily: "SupremeLL-Regular", fontSize: 14, lineHeight: 21, textAlign: "center", marginBottom: 20 },
  featureDivider: { alignSelf: "stretch", borderTopWidth: 1, paddingTop: 16, marginBottom: 20, gap: 10 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureDot: { width: 5, height: 5, borderRadius: 3, flexShrink: 0 },
  featureText: { fontFamily: "SupremeLL-Regular", fontSize: 13, lineHeight: 18, flex: 1 },
  upgradeBtn: { alignSelf: "stretch", borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  upgradeBtnText: { fontFamily: "SupremeLL-Bold", fontSize: 15, color: "#fff" },
})
