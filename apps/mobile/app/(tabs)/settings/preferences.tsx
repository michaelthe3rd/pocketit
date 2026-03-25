import { useState, useEffect } from "react"
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, Platform, ActionSheetIOS, Alert } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useRouter } from "expo-router"
import Svg, { Path } from "react-native-svg"
import { useTheme } from "@/constants/theme"
import { useScrollTabBar } from "@/constants/tab-bar"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"
import {
  usePreferences,
  CURRENCIES, DATE_FORMATS, NUMBER_FORMATS, WEEK_STARTS, LANGUAGES, MONTHS,
  type AppPreferences,
} from "@/constants/preferences"

// ─── Icons ────────────────────────────────────────────────────────────────────

function BackIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function ChevronRight({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  const theme = useTheme()
  return <Text style={[styles.sectionLabel, { color: theme.text.muted }]}>{label}</Text>
}

function PrefRow({
  label, value, onPress, last,
}: {
  label: string
  value: string
  onPress: () => void
  last?: boolean
}) {
  const theme = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.6}
      style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: theme.border }]}
    >
      <Text style={[styles.rowLabel, { color: theme.text.primary }]}>{label}</Text>
      <View style={styles.rowRight}>
        <Text style={[styles.rowValue, { color: theme.text.muted }]} numberOfLines={1}>{value}</Text>
        <ChevronRight color={theme.icon} />
      </View>
    </TouchableOpacity>
  )
}

// ─── Picker helper ────────────────────────────────────────────────────────────

function showPicker(title: string, options: string[], current: number, onSelect: (i: number) => void) {
  if (Platform.OS === "ios") {
    ActionSheetIOS.showActionSheetWithOptions(
      { options: [...options, "Cancel"], cancelButtonIndex: options.length, title },
      i => { if (i < options.length) onSelect(i) },
    )
  } else {
    Alert.alert(
      title,
      undefined,
      [
        ...options.map((opt, i) => ({
          text: i === current ? `✓  ${opt}` : opt,
          onPress: () => onSelect(i),
        })),
        { text: "Cancel", style: "cancel" as const },
      ],
    )
  }
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function PreferencesScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { prefs, update, loaded } = usePreferences()
  const { onScroll } = useScrollTabBar()

  const [draft, setDraft] = useState<AppPreferences>(prefs)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Sync draft once prefs load from AsyncStorage
  useEffect(() => {
    if (loaded) setDraft(prefs)
  }, [loaded])

  if (!loaded) return <View style={[styles.container, { backgroundColor: theme.bg }]} />

  const hasChanges =
    draft.currency           !== prefs.currency           ||
    draft.dateFormat         !== prefs.dateFormat         ||
    draft.numberFormat       !== prefs.numberFormat       ||
    draft.taxYearStartMonth  !== prefs.taxYearStartMonth  ||
    draft.weekStartsOn       !== prefs.weekStartsOn       ||
    draft.language           !== prefs.language

  function patch(p: Partial<AppPreferences>) {
    setSaved(false)
    setDraft(prev => ({ ...prev, ...p }))
  }

  async function handleSave() {
    setSaving(true)
    await update(draft)
    setSaving(false)
    setSaved(true)
    // Brief "Saved" flash then navigate back
    setTimeout(() => router.navigate("/(tabs)/settings"), 800)
  }

  function handleBack() {
    if (hasChanges) {
      Alert.alert(
        "Unsaved changes",
        "You have unsaved changes. Do you want to discard them?",
        [
          { text: "Keep Editing", style: "cancel" },
          { text: "Discard",      style: "destructive", onPress: () => router.navigate("/(tabs)/settings") },
        ],
      )
    } else {
      router.navigate("/(tabs)/settings")
    }
  }

  // ─── Derived display values ──────────────────────────────────────────────

  const currencyObj = CURRENCIES.find(c => c.value === draft.currency)    ?? CURRENCIES[0]
  const dateObj     = DATE_FORMATS.find(d => d.value === draft.dateFormat) ?? DATE_FORMATS[0]
  const numberObj   = NUMBER_FORMATS.find(n => n.value === draft.numberFormat) ?? NUMBER_FORMATS[0]
  const weekObj     = WEEK_STARTS.find(w => w.value === draft.weekStartsOn)    ?? WEEK_STARTS[0]
  const langObj     = LANGUAGES.find(l => l.value === draft.language)          ?? LANGUAGES[0]

  // ─── Pickers (update draft, not prefs) ──────────────────────────────────

  function pickCurrency() {
    const opts = CURRENCIES.map(c => `${c.symbol}  ${c.value} — ${c.label}`)
    const current = CURRENCIES.findIndex(c => c.value === draft.currency)
    showPicker("Currency", opts, current, i => patch({ currency: CURRENCIES[i].value }))
  }

  function pickDateFormat() {
    const opts = DATE_FORMATS.map(d => `${d.label}  (${d.example})`)
    const current = DATE_FORMATS.findIndex(d => d.value === draft.dateFormat)
    showPicker("Date Format", opts, current, i => patch({ dateFormat: DATE_FORMATS[i].value }))
  }

  function pickNumberFormat() {
    const opts = NUMBER_FORMATS.map(n => n.label)
    const current = NUMBER_FORMATS.findIndex(n => n.value === draft.numberFormat)
    showPicker("Number Format", opts, current, i => patch({ numberFormat: NUMBER_FORMATS[i].value }))
  }

  function pickTaxYearMonth() {
    const current = draft.taxYearStartMonth - 1
    showPicker("Tax Year Start Month", MONTHS, current, i => patch({ taxYearStartMonth: i + 1 }))
  }

  function pickWeekStart() {
    const opts = WEEK_STARTS.map(w => w.label)
    const current = WEEK_STARTS.findIndex(w => w.value === draft.weekStartsOn)
    showPicker("Week Starts On", opts, current, i => patch({ weekStartsOn: WEEK_STARTS[i].value }))
  }

  function pickLanguage() {
    const opts = LANGUAGES.map(l => `${l.native}  (${l.label})`)
    const current = LANGUAGES.findIndex(l => l.value === draft.language)
    showPicker("Language", opts, current, i => patch({ language: LANGUAGES[i].value }))
  }

  // ─── Save button label ───────────────────────────────────────────────────

  const saveLabel = saving ? "Saving…" : saved ? "Saved" : "Save"
  const saveActive = hasChanges && !saving && !saved

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <BackIcon color={theme.icon} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>App Preferences</Text>
        </View>

        {/* Regional */}
        <SectionLabel label="Regional" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <PrefRow
            label="Currency"
            value={`${currencyObj.symbol}  ${currencyObj.value}`}
            onPress={pickCurrency}
          />
          <PrefRow
            label="Date Format"
            value={dateObj.label}
            onPress={pickDateFormat}
          />
          <PrefRow
            label="Number Format"
            value={numberObj.value}
            onPress={pickNumberFormat}
            last
          />
        </View>

        {/* Tax & Calendar */}
        <SectionLabel label="Tax & Calendar" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <PrefRow
            label="Tax Year Starts"
            value={MONTHS[draft.taxYearStartMonth - 1]}
            onPress={pickTaxYearMonth}
          />
          <PrefRow
            label="Week Starts On"
            value={weekObj.label}
            onPress={pickWeekStart}
            last
          />
        </View>

        {/* Localization */}
        <SectionLabel label="Localization" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <PrefRow
            label="Language"
            value={langObj.native}
            onPress={pickLanguage}
            last
          />
        </View>

        {/* Save button */}
        <TouchableOpacity
          onPress={saveActive ? handleSave : undefined}
          activeOpacity={0.8}
          disabled={!saveActive}
          style={[
            styles.saveBtn,
            saveActive
              ? { backgroundColor: Colors.brand[600] }
              : { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border },
          ]}
        >
          <Text style={[
            styles.saveBtnText,
            { color: saveActive ? "#fff" : theme.text.muted },
          ]}>
            {saveLabel}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.note, { color: theme.text.muted }]}>
          Currency and date format affect how receipts and reports are displayed. Language changes apply on next app restart.
        </Text>

      </ScrollView>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: -6,
    paddingTop: 8,
    paddingBottom: 28,
  },
  backBtn: { marginRight: 6, padding: 0 },
  headerTitle: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.3, flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },

  sectionLabel: { ...Type.overline, marginBottom: 8, marginLeft: 4 },
  section: { borderWidth: 1, borderRadius: 16, overflow: "hidden", marginBottom: 28 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLabel: { ...Type.body, fontFamily: "SupremeLL-Medium", flex: 1 },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0, maxWidth: "50%" },
  rowValue: { ...Type.body, textAlign: "right" },

  saveBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginBottom: 20,
  },
  saveBtnText: {
    fontFamily: "SupremeLL-Medium",
    fontSize: 15,
  },

  note: {
    ...Type.meta,
    textAlign: "center",
    paddingHorizontal: 8,
    lineHeight: 18,
    marginBottom: 12,
  },

})
