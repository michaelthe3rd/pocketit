import { useRef, useState, useCallback } from "react"
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from "react-native"
import { useRouter, useFocusEffect } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import { useUser, useAuth } from "@clerk/clerk-expo"
import Svg, { Path, Rect, Circle } from "react-native-svg"
import { useReceipts } from "@/hooks/use-receipts"
import { useScanCredits } from "@/hooks/use-scan-credits"
import { PocketItLogo } from "@/components/PocketItLogo"
import { formatCurrency } from "@/lib/utils/currency"
import { Colors } from "@/constants/colors"
import { Spinner } from "@/components/Spinner"
import { Type } from "@/constants/typography"
import { useTheme } from "@/constants/theme"
import { useScrollTabBar } from "@/constants/tab-bar"

const MORNING   = ["Good morning", "Rise and shine", "Morning!", "A fresh start", "Early bird"]
const AFTERNOON = ["Good afternoon", "Hey there", "Afternoon!", "Midday check-in", "Good to see you"]
const EVENING   = ["Good evening", "Evening!", "Hope your day went well", "Winding down?", "Almost there"]
const NIGHT     = ["Working late?", "Burning the midnight oil", "Night owl mode", "Up late, huh?", "Hustle hours"]
const FUN       = ["Let's get your receipts sorted.", "Your money, organized.", "Every receipt counts.", "Tax season? You're covered.", "Keep your finances tidy.", "Ready to track?", "Your financial copilot.", "Receipts sorted, stress reduced.", "Making sense of your spending.", "Built for the grind.", "Your deductibles, handled.", "Every receipt is money back.", "The taxman hates this app.", "Your accountant will thank you.", "Receipts = savings."]

function pickRandom<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }

function formatResetTime(resetAt: number | null): string {
  if (!resetAt) return ""
  const diffMs = resetAt - Date.now()
  if (diffMs <= 0) return "resetting soon"
  const diffH = Math.floor(diffMs / (1000 * 60 * 60))
  const diffM = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
  if (diffH < 1) return `resets in ${diffM}m`
  if (diffH < 24) return `resets in ${diffH}h ${diffM}m`
  const diffD = Math.floor(diffH / 24)
  const remH = diffH % 24
  if (diffD < 7) return `resets in ${diffD}d ${remH}h`
  const d = new Date(resetAt)
  return `resets ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
}

function getGreeting(): { time: string; fun: string } {
  const h = new Date().getHours()
  const time = h >= 5 && h < 12 ? pickRandom(MORNING)
    : h >= 12 && h < 17 ? pickRandom(AFTERNOON)
    : h >= 17 && h < 21 ? pickRandom(EVENING)
    : pickRandom(NIGHT)
  return { time, fun: pickRandom(FUN) }
}

function CameraIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="12" cy="13" r="3.5" stroke="#fff" strokeWidth="1.6" />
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


export default function DashboardScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { user } = useUser()
  const { isLoaded } = useAuth()
  const { data, loading, refetch } = useReceipts()
  const { planLabel, isPro, credits, resetAt, refetch: fetchCredits } = useScanCredits()
  const isPlus = planLabel === "Plus"
  const isPaid = isPro || isPlus
  const { onScroll, onScrollEndDrag, onMomentumScrollEnd } = useScrollTabBar()
  const greeting = useRef(getGreeting()).current
  const [refreshing, setRefreshing] = useState(false)

  // useFocusEffect fires on initial mount focus too, so no separate useEffect needed.
  // Depends only on isLoaded so it doesn't re-run when refetch identity cycles.
  useFocusEffect(useCallback(() => {
    if (!isLoaded) return
    refetch({ taxYear: new Date().getFullYear(), pageSize: 200 })
    fetchCredits()
  }, [isLoaded]))

  async function onRefresh() {
    setRefreshing(true)
    await Promise.all([
      refetch({ taxYear: new Date().getFullYear(), pageSize: 200 }),
      fetchCredits(),
    ])
    setRefreshing(false)
  }

  const receipts = data?.receipts ?? []
  const totalSpend = receipts.reduce((s, r) => s + parseFloat(String(r.amount)), 0)
  const deductibleSpend = receipts.filter(r => r.isDeductible).reduce((s, r) => s + parseFloat(String(r.amount)), 0)
  const taxYear = new Date().getFullYear()

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <PocketItLogo size={30} isPro={isPro} showText={false} />
          <View style={styles.headerRight}>
            <Text style={[styles.greetingLine, { color: theme.text.secondary }]}>{greeting.time}</Text>
            <View style={styles.greetingRow}>
              <Text style={[styles.greetingName, { color: theme.text.primary }]}>{user?.firstName ?? "there"}</Text>
              {isPro ? (
                <View style={styles.proBadge}>
                  <Text style={[styles.proBadgeText, { color: Colors.brand[500] }]}>PRO</Text>
                </View>
              ) : isPlus ? (
                <View style={[styles.proBadge, styles.plusBadge]}>
                  <Text style={[styles.proBadgeText, { color: Colors.brand[500] }]}>PLUS</Text>
                </View>
              ) : (
                <View style={[styles.proBadge, styles.freeBadge, { borderColor: theme.text.muted }]}>
                  <Text style={[styles.proBadgeText, { color: theme.text.muted }]}>FREE</Text>
                </View>
              )}
            </View>
            <Text style={[styles.greetingFun, { color: theme.text.muted }]}>{greeting.fun}</Text>
          </View>
        </View>

        {/* Free/Plus scan credits warning */}
        {!isPaid && typeof credits === "number" && credits <= 3 && (
          <TouchableOpacity
            style={[styles.creditsBanner, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push("/(tabs)/settings/billing")}
            activeOpacity={0.8}
          >
            <Text style={[styles.creditsBannerText, { color: theme.text.primary }]}>
              {credits === 0 ? "No scans left" : `${credits} scan${credits === 1 ? "" : "s"} left`}
              {resetAt ? <Text style={{ color: theme.text.muted }}> · {formatResetTime(resetAt)}</Text> : null}
              <Text style={{ color: Colors.brand[600] }}> — Upgrade to Pro</Text>
            </Text>
          </TouchableOpacity>
        )}

        {/* Stat chips */}
        <View style={styles.statsRow}>
          {[
            { value: String(data?.total ?? 0), label: "Receipts" },
            { value: formatCurrency(totalSpend), label: `${taxYear} spend` },
            { value: formatCurrency(deductibleSpend), label: "Deductible", accent: true },
          ].map(({ value, label, accent }) => (
            <View key={label} style={[styles.statCard, { backgroundColor: accent ? Colors.brand[600] + "12" : theme.card, borderColor: accent ? Colors.brand[600] + "40" : theme.border }]}>
              <Text style={[styles.statValue, { color: accent ? Colors.brand[600] : theme.text.primary }]}>{value}</Text>
              <Text style={[styles.statLabel, { color: theme.text.muted }]}>{label}</Text>
            </View>
          ))}
        </View>

        {/* Scan CTA */}
        <TouchableOpacity
          style={[styles.scanCard, { backgroundColor: theme.isDark ? "#1c1c1c" : "#2c2c2c" }]}
          onPress={() => router.push("/(tabs)/scan")}
          activeOpacity={0.78}
        >
          <View style={styles.scanIconWrap}>
            <CameraIcon />
          </View>
          <View style={styles.scanText}>
            <Text style={styles.scanTitle}>Scan a receipt</Text>
            <Text style={styles.scanSub}>
              {isPro
                ? "Unlimited scans"
                : isPlus
                  ? `${typeof credits === "number" ? credits : "—"} of 30 scans${resetAt ? ` · ${formatResetTime(resetAt)}` : ""}`
                  : `${typeof credits === "number" ? credits : "—"} of 5 scans${resetAt ? ` · ${formatResetTime(resetAt)}` : ""}`}
            </Text>
          </View>
          <ChevronRight color="rgba(255,255,255,0.35)" />
        </TouchableOpacity>

        {/* Pro export card */}
        {isPaid && (
          <TouchableOpacity
            style={[styles.exportCard, { backgroundColor: theme.card, borderColor: Colors.brand[600] + "44" }]}
            onPress={() => router.push("/(tabs)/analytics")}
            activeOpacity={0.8}
          >
            <View style={styles.exportLeft}>
              <Text style={[styles.exportTitle, { color: theme.text.primary }]}>Tax Report Ready</Text>
              <Text style={[styles.exportSub, { color: theme.text.muted }]}>View deductible breakdown in Analytics</Text>
            </View>
            <ChevronRight color={Colors.brand[600]} />
          </TouchableOpacity>
        )}

        {/* Recent */}
        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Recent</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/receipts")} hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}>
            <Text style={[styles.seeAll, { color: Colors.brand[600] }]}>See all</Text>
          </TouchableOpacity>
        </View>

        {data === null && loading ? (
          <Spinner isPro={isPaid} style={{ marginTop: 32 }} />
        ) : receipts.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>No receipts yet</Text>
            <Text style={[styles.emptyBody, { color: theme.text.muted }]}>Scan your first receipt to get started</Text>
            <TouchableOpacity
              style={[styles.emptyBtn, { backgroundColor: theme.isDark ? "#2a2a2a" : "#2c2c2c" }]}
              onPress={() => router.push("/(tabs)/scan")}
              activeOpacity={0.8}
            >
              <Text style={styles.emptyBtnText}>Scan now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.list, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {receipts.slice(0, 5).map((r, i) => (
              <TouchableOpacity
                key={r.id}
                style={[styles.row, i < Math.min(receipts.length, 5) - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}
                onPress={() => router.push(`/(tabs)/receipts/${r.id}`)}
                activeOpacity={0.6}
              >
                <View style={styles.rowLeft}>
                  <Text style={[styles.rowMerchant, { color: theme.text.primary }]} numberOfLines={1}>{r.merchant}</Text>
                  <View style={styles.rowMetaRow}>
                    <Text style={[styles.rowMeta, { color: theme.text.muted }]}>
                      {new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </Text>
                    {r.category && (
                      <View style={[styles.catChip, { backgroundColor: r.category.color + "22" }]}>
                        <View style={[styles.catDot, { backgroundColor: r.category.color }]} />
                        <Text style={[styles.catName, { color: r.category.color }]}>{r.category.name}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.rowRight}>
                  <Text style={[styles.rowAmount, { color: theme.text.primary }]}>{formatCurrency(parseFloat(String(r.amount)))}</Text>
                  <ChevronRight color={theme.icon} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 100 },

  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 8, marginBottom: 16 },
  headerRight: { alignItems: "flex-end", gap: 6 },
  greetingLine: { fontFamily: "SupremeLL-Medium", fontSize: 13, lineHeight: 18, marginBottom: 2 },
  greetingRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 0 },
  greetingFun: { ...Type.meta, fontFamily: "SupremeLL-Medium", marginTop: 2 },
  greetingName: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.3, lineHeight: 24 },
  proBadge: {
    backgroundColor: Colors.brand[500] + "20",
    borderWidth: 1,
    borderColor: Colors.brand[500],
    paddingHorizontal: 7, paddingVertical: 3,
    borderRadius: 5,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.brand[500],
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 6,
    elevation: 4,
  },
  proBadgeText: {
    color: Colors.brand[500],
    fontSize: 10,
    fontFamily: "SupremeLL-Bold",
    letterSpacing: 0.5,
    textAlign: "center",
    includeFontPadding: false,
    lineHeight: 14,
  },
  freeBadge: {
    backgroundColor: "transparent",
    borderWidth: 1,
    shadowOpacity: 0,
  },
  plusBadge: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Colors.brand[500],
  },

  creditsBanner: {
    borderRadius: 10, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 10, marginBottom: 14,
  },
  creditsBannerText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },

  statsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  statCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 12 },
  statValue: { ...Type.label, marginBottom: 2 },
  statLabel: { ...Type.meta },

  scanCard: { borderRadius: 16, padding: 16, flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 14 },
  scanIconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  scanText: { flex: 1 },
  scanTitle: { ...Type.label, color: "#fff" },
  scanSub: { ...Type.meta, color: "rgba(255,255,255,0.45)", marginTop: 2 },

  exportCard: { borderRadius: 14, borderWidth: 1, padding: 14, flexDirection: "row", alignItems: "center", marginBottom: 22 },
  exportLeft: { flex: 1 },
  exportTitle: { ...Type.label },
  exportSub: { ...Type.meta, marginTop: 2 },

  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { ...Type.heading },
  seeAll: { ...Type.meta, fontFamily: "SupremeLL-Medium" },

  list: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13 },
  rowLeft: { flex: 1, marginRight: 10 },
  rowMerchant: { ...Type.label },
  rowMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  rowMeta: { ...Type.meta },
  catChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  catDot: { width: 5, height: 5, borderRadius: 2.5 },
  catName: { fontSize: 10, fontFamily: "SupremeLL-Medium" },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  rowAmount: { ...Type.label },

  empty: { borderRadius: 16, borderWidth: 1, paddingVertical: 44, alignItems: "center", paddingHorizontal: 24 },
  emptyTitle: { ...Type.label, marginBottom: 6 },
  emptyBody: { ...Type.body, textAlign: "center", marginBottom: 20, lineHeight: 22 },
  emptyBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 12 },
  emptyBtnText: { ...Type.buttonSm, color: "#fff" },
})
