import { useState, useRef } from "react"
import { View, Text, Modal, TouchableOpacity, StyleSheet, ScrollView, Dimensions, PanResponder, Animated } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import Svg, { Path, Rect, Circle } from "react-native-svg"
import { Colors } from "@/constants/colors"
import { useTheme } from "@/constants/theme"
import AsyncStorage from "@react-native-async-storage/async-storage"

export type WorkProfile = "remote" | "freelancer" | "traveler" | "business" | "creative" | "healthcare" | "other"
export const WORK_PROFILE_KEY = "pocketit:work_profile"

// ── SVG icons per profile ────────────────────────────────────────────────────
function IconRemote({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M3 10.5L12 4l9 6.5V20a1 1 0 01-1 1H5a1 1 0 01-1-1v-9.5z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M9 21v-7h6v7" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
function IconFreelancer({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Rect x="2" y="3" width="20" height="14" rx="2" stroke={color} strokeWidth="1.8" />
      <Path d="M8 21h8M12 17v4" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M8 9l2.5 2.5L15 7" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
function IconTraveler({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
function IconBusiness({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Rect x="2" y="7" width="20" height="14" rx="2" stroke={color} strokeWidth="1.8" />
      <Path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M12 12v4M10 14h4" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  )
}
function IconCreative({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
function IconHealthcare({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M22 12h-4l-3 9L9 3l-3 9H2" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
function CheckIcon({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

// ── Profile data ─────────────────────────────────────────────────────────────
export const PROFILES = [
  {
    id: "remote" as WorkProfile,
    label: "Remote Worker",
    subtitle: "Work from home",
    Icon: IconRemote,
    deductibles: ["Home office", "Internet & phone", "Office supplies", "Home utilities", "Desk & equipment"],
  },
  {
    id: "freelancer" as WorkProfile,
    label: "Freelancer",
    subtitle: "Self-employed contractor",
    Icon: IconFreelancer,
    deductibles: ["Software & tools", "Equipment", "Marketing", "Professional development", "Home office"],
  },
  {
    id: "traveler" as WorkProfile,
    label: "Frequent Traveler",
    subtitle: "Travel for work",
    Icon: IconTraveler,
    deductibles: ["Flights & transport", "Hotels", "Meals (50%)", "Parking & tolls", "Luggage & bags"],
  },
  {
    id: "business" as WorkProfile,
    label: "Business Owner",
    subtitle: "Run a company",
    Icon: IconBusiness,
    deductibles: ["Rent & utilities", "Inventory", "Marketing & ads", "Equipment", "Professional services"],
  },
  {
    id: "creative" as WorkProfile,
    label: "Creative",
    subtitle: "Designer, creator, artist",
    Icon: IconCreative,
    deductibles: ["Camera & gear", "Software & apps", "Materials & supplies", "Studio costs", "Marketing"],
  },
  {
    id: "healthcare" as WorkProfile,
    label: "Healthcare",
    subtitle: "Medical professional",
    Icon: IconHealthcare,
    deductibles: ["Medical equipment", "Licensing & CE", "Training & courses", "Uniforms", "Malpractice insurance"],
  },
]

const { width: SCREEN_W } = Dimensions.get("window")
const CARD_W = (SCREEN_W - 40 - 10) / 2  // 2 columns, 20px sides, 10px gap

// ── Component ────────────────────────────────────────────────────────────────
export function WorkProfileModal({
  visible,
  onComplete,
}: {
  visible: boolean
  onComplete: (profile: WorkProfile) => void
}) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const [selected, setSelected] = useState<WorkProfile | null>(null)

  const selectedProfile = PROFILES.find(p => p.id === selected)
  const pan = useRef(new Animated.Value(0)).current

  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => { if (g.dy > 0) pan.setValue(g.dy) },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 80 || g.vy > 0.8) {
        AsyncStorage.setItem(WORK_PROFILE_KEY, "other").then(() => onComplete("other"))
      } else {
        Animated.spring(pan, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }).start()
      }
    },
  })).current

  async function handleComplete() {
    const pick = selected ?? "other"
    await AsyncStorage.setItem(WORK_PROFILE_KEY, pick)
    onComplete(pick)
  }

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <View style={styles.overlay}>
        <Animated.View style={[styles.sheet, { backgroundColor: theme.isDark ? "#111111" : "#ffffff", transform: [{ translateY: pan }] }]}>
          {/* Drag handle */}
          <View {...panResponder.panHandlers} style={styles.handleArea}>
            <View style={[styles.handle, { backgroundColor: theme.border }]} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 20, 32) }}>
            {/* Header */}
            <View style={styles.headerArea}>
              <View style={[styles.headerIcon, { backgroundColor: Colors.brand[600] + "15" }]}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Circle cx="12" cy="8" r="4" stroke={Colors.brand[600]} strokeWidth="1.8" />
                  <Path d="M4 20c0-4 3.58-7 8-7s8 3 8 7" stroke={Colors.brand[600]} strokeWidth="1.8" strokeLinecap="round" />
                </Svg>
              </View>
              <Text style={[styles.title, { color: theme.text.primary }]}>Tell us about yourself</Text>
              <Text style={[styles.subtitle, { color: theme.text.muted }]}>
                We'll automatically suggest deductible expenses that match your work situation — saving you hours every tax season.
              </Text>
            </View>

            {/* 2-column grid */}
            <View style={styles.grid}>
              {PROFILES.map(p => {
                const active = selected === p.id
                const iconColor = active ? Colors.brand[600] : theme.text.secondary
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.card,
                      {
                        width: CARD_W,
                        backgroundColor: active
                          ? Colors.brand[600] + "0e"
                          : theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.025)",
                        borderColor: active ? Colors.brand[600] : theme.border,
                        borderWidth: active ? 1.5 : 1,
                      },
                    ]}
                    activeOpacity={0.72}
                    onPress={() => setSelected(p.id)}
                  >
                    {/* Checkmark badge */}
                    {active && (
                      <View style={[styles.checkBadge, { backgroundColor: Colors.brand[600] }]}>
                        <CheckIcon color="#fff" />
                      </View>
                    )}

                    {/* Icon container */}
                    <View style={[styles.iconWrap, {
                      backgroundColor: active ? Colors.brand[600] + "18" : (theme.isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)"),
                    }]}>
                      <p.Icon color={iconColor} />
                    </View>

                    <Text style={[styles.cardLabel, { color: active ? Colors.brand[600] : theme.text.primary }]}>
                      {p.label}
                    </Text>
                    <Text style={[styles.cardSub, { color: theme.text.muted }]}>
                      {p.subtitle}
                    </Text>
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
                  <Text style={[styles.previewHeading, { color: Colors.brand[600] }]}>
                    Possible deductibles for you
                  </Text>
                  <View style={styles.chipRow}>
                    {selectedProfile.deductibles.map(d => (
                      <View key={d} style={[styles.chip, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "28" }]}>
                        <Text style={[styles.chipText, { color: Colors.brand[600] }]}>{d}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={[styles.previewNote, { color: theme.text.muted }]}>
                    You can always adjust these in Settings → Preferences
                  </Text>
                </>
              ) : (
                <Text style={[styles.previewEmpty, { color: theme.text.muted }]}>
                  Select your work situation above to see suggested deductibles
                </Text>
              )}
            </View>

            {/* CTA */}
            <TouchableOpacity
              style={[
                styles.cta,
                { backgroundColor: selected ? Colors.brand[600] : (theme.isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)") },
              ]}
              onPress={handleComplete}
              activeOpacity={0.82}
            >
              <Text style={[styles.ctaText, { color: selected ? "#fff" : theme.text.muted }]}>
                {selected ? "Save & Get Started" : "Select a situation to continue"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => { AsyncStorage.setItem(WORK_PROFILE_KEY, "other"); onComplete("other") }} style={styles.skip}>
              <Text style={[styles.skipText, { color: theme.text.muted }]}>Skip — I'll set this up later in Settings</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 20,
    maxHeight: "92%",
  },
  handleArea: {
    alignItems: "center", paddingTop: 0, paddingBottom: 20,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: "center",
  },

  // Header
  headerArea: {
    marginBottom: 24,
  },
  headerIcon: {
    width: 44, height: 44, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    fontFamily: "SupremeLL-Bold",
    fontSize: 24,
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: "SupremeLL-Regular",
    fontSize: 14,
    lineHeight: 20,
  },

  // Grid
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    paddingBottom: 18,
    position: "relative",
    overflow: "hidden",
  },
  checkBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    width: 44, height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  cardLabel: {
    fontFamily: "SupremeLL-Bold",
    fontSize: 14,
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  cardSub: {
    fontFamily: "SupremeLL-Regular",
    fontSize: 12,
    lineHeight: 16,
  },

  // Deductible preview
  previewBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
    minHeight: 68,
    justifyContent: "center",
  },
  previewHeading: {
    fontFamily: "SupremeLL-Bold",
    fontSize: 12,
    letterSpacing: 0.2,
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 10,
  },
  chip: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  chipText: {
    fontFamily: "SupremeLL-Medium",
    fontSize: 12,
  },
  previewNote: {
    fontFamily: "SupremeLL-Regular",
    fontSize: 11,
    lineHeight: 15,
  },
  previewEmpty: {
    fontFamily: "SupremeLL-Regular",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },

  // CTA
  cta: {
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    marginBottom: 12,
  },
  ctaText: {
    fontFamily: "SupremeLL-Bold",
    fontSize: 15,
  },
  skip: {
    alignItems: "center",
    paddingVertical: 6,
    marginBottom: 4,
  },
  skipText: {
    fontFamily: "SupremeLL-Regular",
    fontSize: 12,
  },
})
