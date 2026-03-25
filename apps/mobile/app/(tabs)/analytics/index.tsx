import { useCallback, useEffect, useRef, useState } from "react"
import * as Haptics from "expo-haptics"
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform, ActionSheetIOS, Alert, RefreshControl, Dimensions, TextInput, LayoutAnimation, UIManager } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { WorkProfileModal, PROFILES, WORK_PROFILE_KEY, type WorkProfile } from "@/components/WorkProfileModal"
import { PocketItLogo } from "@/components/PocketItLogo"
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}
import { SafeAreaView } from "react-native-safe-area-context"
import { useFocusEffect, useRouter } from "expo-router"
import Svg, { Path, Circle } from "react-native-svg"
import { useReceipts } from "@/hooks/use-receipts"
import { useCategories } from "@/hooks/use-categories"
import { formatCurrency } from "@/lib/utils/currency"
import { Colors } from "@/constants/colors"
import { PRESET_CATEGORIES } from "@/constants/categories"
import { Spinner } from "@/components/Spinner"
import { usePlan } from "@/constants/plan"
import { Type } from "@/constants/typography"
import { useTheme, type Theme } from "@/constants/theme"
import { useScrollTabBar } from "@/constants/tab-bar"

// Dedicated avatar for AI messages — plain SVG that bottom-aligns in the message row
function AIAvatar() {
  return (
    <Svg width={20} height={24} viewBox="0 6 80 96" fill="none" style={{ alignSelf: "flex-end", marginBottom: -12, flexShrink: 0 }}>
      <Circle cx={26} cy={26} r={18} fill="#8de4b8" fillOpacity={0.75} />
      <Circle cx={26} cy={82} r={18} fill="#245c3c" fillOpacity={0.75} />
      <Circle cx={26} cy={54} r={18} fill="#3eb474" fillOpacity={0.75} />
      <Circle cx={50} cy={36} r={28} fill="#48c47c" fillOpacity={0.84} />
    </Svg>
  )
}

function LockIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <Path d="M7 11V7a5 5 0 0110 0v4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}


function CloseIcon({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  )
}

function SendIcon({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M12 19V5M5 12l7-7 7 7" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function ChevronDown({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

// Renders children dimmed behind a floating card overlay — inspired by the "peek behind" pattern
function LockedSection({
  children, label, sublabel, ctaLabel = "Upgrade Plan", onPress, theme,
}: {
  children: React.ReactNode
  label: string
  sublabel: string
  ctaLabel?: string
  onPress: () => void
  theme: Theme
}) {
  return (
    <View style={{ position: "relative", marginBottom: 16 }}>
      {/* Dimmed content preview — clipped to rounded rect, not interactive */}
      <View style={{ borderRadius: 16, overflow: "hidden" }} pointerEvents="none">
        <View style={{ opacity: 0.13 }}>{children}</View>
        <View style={[StyleSheet.absoluteFill, {
          backgroundColor: theme.isDark ? "rgba(0,0,0,0.38)" : "rgba(246,246,248,0.48)",
        }]} />
      </View>

      {/* Floating card — sits above the dimmed area, shadow escapes overflow clip */}
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]} pointerEvents="box-none">
        <View style={[lockedStyles.card, {
          backgroundColor: theme.card,
          borderColor: theme.border,
          shadowColor: theme.isDark ? "#000" : "#9090A0",
        }]}>
          <Text style={[lockedStyles.title, { color: theme.text.primary }]}>Unlock Features</Text>
          <Text style={[lockedStyles.sub, { color: theme.text.muted }]}>{sublabel}</Text>
          <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.82}
            style={[lockedStyles.btn, { backgroundColor: Colors.brand[600] + "12", borderWidth: 1, borderColor: Colors.brand[600] + "40" }]}
          >
            <Text style={[lockedStyles.btnText, { color: Colors.brand[600] }]}>{ctaLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

const lockedStyles = StyleSheet.create({
  card: {
    width: "82%",
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 10,
  },
  title: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.5, textAlign: "center", marginBottom: 10 },
  sub: { ...Type.meta, textAlign: "center", lineHeight: 20, marginBottom: 22, paddingHorizontal: 4, fontSize: 14 },
  btn: { paddingHorizontal: 32, paddingVertical: 13, borderRadius: 13, alignSelf: "stretch", alignItems: "center" },
  btnText: { color: "#fff", fontFamily: "SupremeLL-Bold", fontSize: 15 },
})

const ALL_MONTHS  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
const BAR_COL_W   = 52
const BAR_GAP     = 8
const CURRENT_YEAR = new Date().getFullYear()
const CURRENT_MONTH = new Date().getMonth() // 0-based

function buildYears(): number[] {
  const years: number[] = []
  for (let y = CURRENT_YEAR; y >= CURRENT_YEAR - 4; y--) years.push(y)
  return years
}
const YEARS = buildYears()

export default function AnalyticsScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { data, loading, refetch } = useReceipts()
  const { categories: apiCategories } = useCategories()
  const { onScroll, onScrollEndDrag, onMomentumScrollEnd } = useScrollTabBar()
  const { isPro, planLabel } = usePlan()
  const isPlus = planLabel === "Plus"
  const isPaid = isPro || isPlus

  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR)
  const [centeredMonthIdx, setCenteredMonthIdx] = useState<number>(CURRENT_MONTH)
  const [refreshing, setRefreshing] = useState(false)
  const [focusCount, setFocusCount] = useState(0)
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([])
  const [chatInput, setChatInput] = useState("")
  const [aiExpanded, setAiExpanded] = useState(false)
  const [aiThinking, setAiThinking] = useState(false)
  const [workProfile, setWorkProfile] = useState<WorkProfile | null>(null)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [incomeInput, setIncomeInput] = useState("")

  // Load work profile; show modal if Pro with no profile set
  useEffect(() => {
    AsyncStorage.getItem(WORK_PROFILE_KEY).then(val => {
      if (val) {
        setWorkProfile(val as WorkProfile)
      } else if (isPro) {
        setShowProfileModal(true)
      }
    })
  }, [isPro])

  useEffect(() => {
    AsyncStorage.getItem("@pocketit_income_estimate").then(v => { if (v) setIncomeInput(v) })
  }, [])
  const chatScrollRef = useRef<ScrollView>(null)
  const aiInputRef = useRef<TextInput>(null)

  function expandAI() {
    if (aiExpanded) return
    LayoutAnimation.configureNext({ duration: 260, update: { type: "spring", springDamping: 0.8 }, create: { type: "easeInEaseOut", property: "opacity" } })
    setAiExpanded(true)
    if (chatMessages.length === 0) {
      setChatMessages([{ role: "assistant", text: "Hey! How can I help you today? Ask me anything about your spending, deductibles, or tax savings." }])
    }
    setTimeout(() => aiInputRef.current?.focus(), 120)
  }

  function collapseAI() {
    LayoutAnimation.configureNext({ duration: 220, update: { type: "easeInEaseOut" }, delete: { type: "easeInEaseOut", property: "opacity" } })
    setAiExpanded(false)
    setChatMessages([])
    setChatInput("")
    setAiThinking(false)
  }

  // Count only user messages for the collapsed label
  const userMessageCount = chatMessages.filter(m => m.role === "user").length

  // Plus users are locked to current year — reset if they somehow have a past year selected
  useEffect(() => {
    if (isPlus && !isPro && selectedYear !== CURRENT_YEAR) {
      setSelectedYear(CURRENT_YEAR)
    }
  }, [isPlus, isPro])
  const CHART_VISIBLE_W = Dimensions.get("window").width - 72 // screen - outer padding - card padding
  const centerPad = Math.floor((CHART_VISIBLE_W - BAR_COL_W) / 2)
  const isCurrentYear  = selectedYear === CURRENT_YEAR
  const chartScrollRef = useRef<ScrollView>(null)
  const prevCenteredRef = useRef(centeredMonthIdx)
  useEffect(() => {
    if (centeredMonthIdx !== prevCenteredRef.current) {
      Haptics.selectionAsync()
      prevCenteredRef.current = centeredMonthIdx
    }
  }, [centeredMonthIdx])

  // Refetch + reset scroll every time the tab is focused; collapse AI on blur
  useFocusEffect(useCallback(() => {
    if (isPaid) {
      refetch({ taxYear: selectedYear, pageSize: 200 })
      setCenteredMonthIdx(isCurrentYear ? CURRENT_MONTH : 11)
      setFocusCount(n => n + 1)
    }
    return () => {
      setAiExpanded(false)
      setChatMessages([])
      setChatInput("")
      setAiThinking(false)
    }
  }, [isPaid, selectedYear]))

  // Scroll to appropriate position after data loads or on focus
  useEffect(() => {
    if (!isPaid || loading) return
    const timer = setTimeout(() => {
      const targetIdx = isCurrentYear ? CURRENT_MONTH : 11
      const x = targetIdx * (BAR_COL_W + BAR_GAP)
      chartScrollRef.current?.scrollTo({ x, animated: false })
    }, 80)
    return () => clearTimeout(timer)
  }, [isPro, loading, selectedYear, focusCount])

  function pickYear() {
    const opts = YEARS.map(y => y === CURRENT_YEAR ? `${y} (current)` : String(y))
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...opts, "Cancel"], cancelButtonIndex: opts.length, title: "Select Tax Year" },
        i => { if (i < YEARS.length) { const y = YEARS[i]; setSelectedYear(y); setCenteredMonthIdx(y === CURRENT_YEAR ? CURRENT_MONTH : 11) } },
      )
    } else {
      Alert.alert("Select Tax Year", undefined, [
        ...YEARS.map((y, i) => ({
          text: i === 0 ? `${y} (current)` : String(y),
          onPress: () => { setSelectedYear(y); setCenteredMonthIdx(y === CURRENT_YEAR ? CURRENT_MONTH : 11) },
        })),
        { text: "Cancel", style: "cancel" as const },
      ])
    }
  }

  const receipts = data?.receipts ?? []

  // ── Aggregations ────────────────────────────────────────────────────────────
  const totalSpend    = receipts.reduce((s, r) => s + parseFloat(String(r.amount)), 0)
  const deductible    = receipts.filter(r => r.isDeductible).reduce((s, r) => s + parseFloat(String(r.amount)), 0)
  const nonDeductible = totalSpend - deductible
  const deductiblePct = totalSpend > 0 ? Math.round((deductible / totalSpend) * 100) : 0

  // Monthly — always all 12
  const monthMap: Record<string, number> = {}
  for (const r of receipts) {
    const key = new Date(r.date).toLocaleDateString("en-US", { month: "short" })
    monthMap[key] = (monthMap[key] ?? 0) + parseFloat(String(r.amount))
  }
  const monthData = ALL_MONTHS.map(m => ({ month: m, amount: monthMap[m] ?? 0 }))
  const maxMonth  = Math.max(...monthData.map(m => m.amount), 0.01)

  // By category — always show all 10 presets; merge in real data
  const catMap: Record<string, { amount: number; color: string }> = {}
  for (const p of PRESET_CATEGORIES) {
    catMap[p.name] = { amount: 0, color: p.color }
  }
  for (const r of receipts) {
    const key   = r.category?.name ?? "General"
    const color = r.category?.color ?? catMap[key]?.color ?? theme.text.muted
    if (!catMap[key]) catMap[key] = { amount: 0, color }
    catMap[key].amount += parseFloat(String(r.amount))
  }
  const categories = Object.entries(catMap)
    .map(([name, { amount, color }]) => ({ name, amount, color }))
    .sort((a, b) => b.amount - a.amount)
  const maxCat = Math.max(...categories.map(c => c.amount), 0.01)

  // Spending insights
  const avgReceipt = receipts.length > 0 ? totalSpend / receipts.length : 0
  const biggestReceipt = receipts.reduce((max, r) =>
    parseFloat(String(r.amount)) > parseFloat(String(max?.amount ?? 0)) ? r : max
  , receipts[0] ?? null)
  const monthsWithData = monthData.filter(m => m.amount > 0).length
  const avgMonthlySpend = monthsWithData > 0 ? totalSpend / monthsWithData : 0
  const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]
  const dayCount: Record<number, number> = {}
  for (const r of receipts) {
    const d = new Date(r.date).getDay()
    dayCount[d] = (dayCount[d] ?? 0) + 1
  }
  const busiestDayIdx = Object.entries(dayCount).sort(([,a],[,b]) => b - a)[0]
  const busiestDay = busiestDayIdx ? DAY_NAMES[Number(busiestDayIdx[0])] : null
  const topCategory = categories[0] ?? null

  // ── Pro-only aggregations ─────────────────────────────────────────────────────
  const thisMonthTotal = monthData[CURRENT_MONTH]?.amount ?? 0
  const lastMonthIdx = CURRENT_MONTH > 0 ? CURRENT_MONTH - 1 : 11
  const lastMonthTotal = monthData[lastMonthIdx]?.amount ?? 0
  const spendVelocity = lastMonthTotal > 0
    ? Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100)
    : null
  const estimatedTaxSavings = deductible * 0.25

  // Tax calculator
  const incomeNum = parseFloat(incomeInput.replace(/,/g, "")) || 0
  function getMarginalRate(income: number): number {
    if (income <= 0) return 0
    if (income <= 55867) return 0.15
    if (income <= 111733) return 0.205
    if (income <= 154906) return 0.26
    if (income <= 220000) return 0.29
    return 0.33
  }
  const marginalRate = getMarginalRate(incomeNum)
  const taxableIncomeWithout = Math.max(0, incomeNum - 15705) // basic personal amount
  const taxableIncomeWith    = Math.max(0, incomeNum - 15705 - deductible)
  function calcFederalTax(income: number): number {
    if (income <= 0) return 0
    let tax = 0
    const brackets = [
      [55867, 0.15],
      [55866, 0.205],
      [43173, 0.26],
      [65094, 0.29],
      [Infinity, 0.33],
    ] as [number, number][]
    let remaining = income
    for (const [size, rate] of brackets) {
      const chunk = Math.min(remaining, size)
      tax += chunk * rate
      remaining -= chunk
      if (remaining <= 0) break
    }
    return tax
  }
  const taxWithout = calcFederalTax(taxableIncomeWithout)
  const taxWith    = calcFederalTax(taxableIncomeWith)
  const calcTaxSavings = incomeNum > 0 && deductible > 0 ? taxWithout - taxWith : 0
  const peakMonthEntry = monthData.reduce((mx, m) => m.amount > mx.amount ? m : mx, { month: "", amount: 0 })
  const peakMonth = peakMonthEntry.amount > 0 ? peakMonthEntry.month : null
  const uniqueMerchants = new Set(receipts.map(r => r.merchant).filter(Boolean)).size
  let weekendSpend = 0, weekdaySpend = 0
  for (const r of receipts) {
    const d = new Date(r.date).getDay()
    if (d === 0 || d === 6) weekendSpend += parseFloat(String(r.amount))
    else weekdaySpend += parseFloat(String(r.amount))
  }
  const weekendPct = totalSpend > 0 ? Math.round((weekendSpend / totalSpend) * 100) : 0
  const receiptsThisMonth = receipts.filter(r => {
    const d = new Date(r.date)
    return d.getMonth() === CURRENT_MONTH && d.getFullYear() === CURRENT_YEAR
  }).length
  const avgMonthlyReceipts = monthsWithData > 0 ? Math.round(receipts.length / monthsWithData) : 0
  const topTwoCategories = categories.filter(c => c.amount > 0).slice(0, 2)
  const cat1 = topTwoCategories[0] ?? null
  const cat2 = topTwoCategories[1] ?? null

  // Category-level deductible breakdown (Pro)
  const catDeductibleMap: Record<string, { deductible: number; total: number; color: string }> = {}
  for (const r of receipts) {
    const key   = r.category?.name ?? "General"
    const color = r.category?.color ?? theme.text.muted
    if (!catDeductibleMap[key]) catDeductibleMap[key] = { deductible: 0, total: 0, color }
    catDeductibleMap[key].total += parseFloat(String(r.amount))
    if (r.isDeductible) catDeductibleMap[key].deductible += parseFloat(String(r.amount))
  }
  const catDeductibles = Object.entries(catDeductibleMap)
    .filter(([, v]) => v.deductible > 0)
    .map(([name, v]) => ({ name, deductible: v.deductible, total: v.total, color: v.color, pct: Math.round((v.deductible / v.total) * 100) }))
    .sort((a, b) => b.deductible - a.deductible)

  const workProfileData = PROFILES.find(p => p.id === workProfile) ?? null
  const userDeductibleCatNames = apiCategories.filter(c => c.isTaxDeductible).map(c => c.name)
  const mergedDeductibles = workProfileData
    ? [...new Set([...workProfileData.deductibles, ...userDeductibleCatNames])]
    : userDeductibleCatNames

  function getAIResponse(question: string): string {
    const q = question.toLowerCase()
    if (q.includes("biggest") && (q.includes("categor") || q.includes("expense"))) {
      if (!cat1) return "You haven't logged any receipts yet. Start scanning to get insights!"
      return cat2
        ? `Your biggest expense category is **${cat1.name}** at ${formatCurrency(cat1.amount)}, followed by **${cat2.name}** at ${formatCurrency(cat2.amount)}. Together they account for ${Math.round(((cat1.amount + cat2.amount) / totalSpend) * 100)}% of your total spend.`
        : `Your biggest expense category is **${cat1.name}** at ${formatCurrency(cat1.amount)} — that's 100% of your tracked spending.`
    }
    if (q.includes("tax") || q.includes("saving") || q.includes("deduct")) {
      if (deductible === 0) return "No deductible expenses found yet. Tag receipts as deductible when scanning to start tracking tax savings."
      return `Based on ${formatCurrency(deductible)} in deductible expenses and a ~25% effective tax rate, you could save approximately **${formatCurrency(estimatedTaxSavings)}** in taxes. That's ${deductiblePct}% of your total spend tagged as deductible.`
    }
    if (q.includes("trend") || q.includes("velocity") || q.includes("compar")) {
      if (spendVelocity === null) return `Not enough data to compare months yet — keep logging receipts!`
      const dir = spendVelocity > 0 ? "up" : "down"
      const abs = Math.abs(spendVelocity)
      return `You're spending ${dir} **${abs}%** compared to last month. This month: ${formatCurrency(thisMonthTotal)}, last month: ${formatCurrency(lastMonthTotal)}. ${spendVelocity > 15 ? "Worth reviewing your recent purchases." : spendVelocity < -15 ? "Great job cutting back!" : "Relatively consistent spending."}`
    }
    if (q.includes("when") || q.includes("day") || q.includes("weekend")) {
      if (!busiestDay) return "Not enough receipts yet to determine your spending patterns by day."
      return `Your busiest shopping day is **${busiestDay}**. You spend ${weekendPct}% of your budget on weekends (${formatCurrency(weekendSpend)}) vs ${100 - weekendPct}% on weekdays (${formatCurrency(weekdaySpend)}).`
    }
    if (q.includes("merchant") || q.includes("store") || q.includes("shop")) {
      return uniqueMerchants > 0
        ? `You've shopped at **${uniqueMerchants} unique merchants** this year. Your biggest single purchase was ${biggestReceipt ? `${formatCurrency(parseFloat(String(biggestReceipt.amount)))} at ${biggestReceipt.merchant ?? "an unknown merchant"}` : "not recorded yet"}.`
        : "No merchant data found yet. Make sure merchants are captured when scanning."
    }
    if (q.includes("average") || q.includes("monthly") || q.includes("typical")) {
      return avgMonthlySpend > 0
        ? `Your monthly average spend is **${formatCurrency(avgMonthlySpend)}** across ${monthsWithData} active month${monthsWithData !== 1 ? "s" : ""}. Average receipt size: ${formatCurrency(avgReceipt)}. You log about ${avgMonthlyReceipts} receipt${avgMonthlyReceipts !== 1 ? "s" : ""} per month.`
        : "Not enough data for a monthly average yet."
    }
    // General/fallback
    return totalSpend > 0
      ? `You've spent **${formatCurrency(totalSpend)}** in ${selectedYear} across ${receipts.length} receipts. Top category: ${cat1?.name ?? "—"}. Deductible: ${formatCurrency(deductible)} (${deductiblePct}%). Monthly avg: ${formatCurrency(avgMonthlySpend)}.`
      : "No spending data yet for this year. Start scanning receipts to unlock insights!"
  }

  function sendChat(text: string) {
    const trimmed = text.trim()
    if (!trimmed || aiThinking) return
    const response = getAIResponse(trimmed)
    setChatMessages(prev => [...prev, { role: "user" as const, text: trimmed }])
    setChatInput("")
    setAiThinking(true)
    setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 60)
    setTimeout(() => {
      setAiThinking(false)
      setChatMessages(prev => [...prev, { role: "assistant" as const, text: response }])
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 60)
    }, 620)
  }

  // ── Free paywall ─────────────────────────────────────────────────────────────
  if (!isPaid) {
    const mockBars = [22, 48, 35, 60, 42, 78, 55, 88, 64, 50, 72, 40]
    const mockCats = ["Food & Drink", "Travel", "Software", "Office", "Utilities"]
    const mockAmounts = ["$840", "$620", "$310", "$220", "$180"]
    const mockCatWidths = ["60%", "44%", "34%", "24%", "18%"]
    const mockDeductRows = [
      { label: "Deductible",     value: "$1,890", accent: true },
      { label: "Non-deductible", value: "$1,350", accent: false },
      { label: "% of spend",     value: "58%",    accent: false },
    ]
    const mockDeductCats = [
      { name: "Software", pct: "38%", amt: "$310", color: PRESET_CATEGORIES[2]?.color ?? Colors.brand[600] },
      { name: "Travel",   pct: "28%", amt: "$220", color: PRESET_CATEGORIES[1]?.color ?? Colors.brand[600] },
      { name: "Office",   pct: "20%", amt: "$160", color: PRESET_CATEGORIES[3]?.color ?? Colors.brand[600] },
    ]
    const mockProfileChips = ["Home office", "Internet & phone", "Office supplies", "Desk & equipment"]
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>
        <View style={{ flex: 1, position: "relative" }}>
          {/* Ghost content — non-interactive, dimmed Pro preview */}
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
            pointerEvents="none"
            style={{ opacity: 0.28 }}
          >
            {/* Title + year picker */}
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: theme.text.primary }]}>Analytics</Text>
              <View style={[styles.yearPill, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.yearPillText, { color: theme.text.primary }]}>{CURRENT_YEAR}</Text>
                <ChevronDown color={theme.icon} />
              </View>
            </View>
            <Text style={[styles.subtitle, { color: theme.text.muted }]}>{CURRENT_YEAR} overview</Text>

            {/* AI bar mock */}
            <View style={[aiStyles.bar, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, marginBottom: 16 }]}>
              <View style={aiStyles.collapsedRow}>
                <View style={aiStyles.barIcon}>
                  <PocketItLogo isPro size={24} showText={false} />
                </View>
                <View style={[aiStyles.fakePill, { backgroundColor: theme.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.045)" }]}>
                  <Text style={[aiStyles.fakePillText, { color: theme.text.muted }]}>Ask about your spending…</Text>
                </View>
                <View style={[aiStyles.proBadge, { backgroundColor: Colors.brand[600] + "14", borderColor: Colors.brand[600] + "30" }]}>
                  <Text style={[aiStyles.proBadgeText, { color: Colors.brand[600] }]}>Pro</Text>
                </View>
              </View>
            </View>

            {/* Summary chips */}
            <View style={styles.chips}>
              {[["$3,240","Total Spend"], ["48","Receipts"], ["$1,890","Deductible"]].map(([v, l], i) => (
                <View key={i} style={[styles.chip, {
                  backgroundColor: i === 2 ? Colors.brand[600] + "12" : theme.card,
                  borderColor: i === 2 ? Colors.brand[600] + "35" : theme.border,
                }]}>
                  <Text style={[styles.chipValue, { color: i === 2 ? Colors.brand[600] : theme.text.primary }]}>{v}</Text>
                  <Text style={[styles.chipLabel, { color: i === 2 ? Colors.brand[600] + "99" : theme.text.muted }]}>{l}</Text>
                </View>
              ))}
            </View>

            {/* Monthly spending chart */}
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Monthly Spending</Text>
                <Text style={[styles.centeredAmount, { color: Colors.brand[600] }]}>$840</Text>
              </View>
              <Text style={[styles.cardSub, { color: theme.text.muted }]}>{CURRENT_YEAR}</Text>
              <View style={[styles.barChart, { marginTop: 16 }]}>
                {mockBars.map((h, i) => (
                  <View key={i} style={[styles.barCol, { width: BAR_COL_W }]}>
                    <View style={styles.barColInner}>
                      <View style={[styles.monthBar, { height: h, backgroundColor: i === 10 ? Colors.brand[600] : (theme.isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.18)") }]} />
                    </View>
                    <Text style={[styles.monthLabel, { color: i === 10 ? theme.text.primary : theme.text.muted, fontFamily: i === 10 ? "SupremeLL-Bold" : "SupremeLL-Medium" }]}>{ALL_MONTHS[i]}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* By Category */}
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>By Category</Text>
              <Text style={[styles.cardSub, { color: theme.text.muted }]}>{CURRENT_YEAR}</Text>
              {mockCats.map((name, i) => (
                <View key={i} style={[styles.catRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
                  <View style={styles.catTop}>
                    <Text style={[styles.catName, { color: theme.text.primary }]}>{name}</Text>
                    <Text style={[styles.catAmount, { color: theme.text.secondary }]}>{mockAmounts[i]}</Text>
                  </View>
                  <View style={[styles.catBarTrack, { backgroundColor: theme.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)" }]}>
                    <View style={[styles.catBarFill, { width: mockCatWidths[i], backgroundColor: PRESET_CATEGORIES[i]?.color ?? Colors.brand[600] }]} />
                  </View>
                </View>
              ))}
            </View>

            {/* Deductible Breakdown */}
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Deductible Breakdown</Text>
              <Text style={[styles.cardSub, { color: theme.text.muted }]}>{CURRENT_YEAR}</Text>
              {mockDeductRows.map(({ label, value, accent }, i, arr) => (
                <View key={label} style={[styles.insightRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                  <Text style={[styles.insightRowLabel, { color: theme.text.muted }]}>{label}</Text>
                  <Text style={[styles.insightRowValue, { color: accent ? Colors.brand[600] : theme.text.primary }]}>{value}</Text>
                </View>
              ))}
              <View style={[styles.deductibleBarWrap, { borderTopWidth: 1, borderTopColor: theme.border }]}>
                <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                  <View style={[styles.barFill, { flex: 0.58, backgroundColor: Colors.brand[600] }]} />
                  <View style={[styles.barFill, { flex: 0.42, backgroundColor: "transparent" }]} />
                </View>
                <View style={styles.barLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: Colors.brand[600] }]} />
                    <Text style={[styles.legendText, { color: theme.text.muted }]}>Deductible</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.border }]} />
                    <Text style={[styles.legendText, { color: theme.text.muted }]}>Other</Text>
                  </View>
                </View>
              </View>
              <View style={[styles.deductCatSection, { borderTopColor: theme.border }]}>
                <Text style={[styles.deductCatTitle, { color: theme.text.muted }]}>By category</Text>
                {mockDeductCats.map(({ name, pct, amt, color }) => (
                  <View key={name} style={styles.deductCatRow}>
                    <View style={[styles.deductCatDot, { backgroundColor: color }]} />
                    <Text style={[styles.deductCatName, { color: theme.text.primary }]}>{name}</Text>
                    <Text style={[styles.deductCatPct, { color: theme.text.muted }]}>{pct}</Text>
                    <Text style={[styles.deductCatAmt, { color: Colors.brand[600] }]}>{amt}</Text>
                  </View>
                ))}
              </View>
              {/* Work profile suggestions */}
              <View style={[styles.profileSuggest, { borderTopColor: theme.border, backgroundColor: Colors.brand[600] + "06" }]}>
                <View style={styles.profileSuggestHeader}>
                  <View style={[styles.profileSuggestIconWrap, { backgroundColor: Colors.brand[600] + "15" }]}>
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                      <Path d="M3 10.5L12 4l9 6.5V20a1 1 0 01-1 1H5a1 1 0 01-1-1v-9.5z" stroke={Colors.brand[600]} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      <Path d="M9 21v-7h6v7" stroke={Colors.brand[600]} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.profileSuggestTitle, { color: theme.text.primary }]}>Remote Worker — possible deductibles</Text>
                    <Text style={[styles.profileSuggestSub, { color: theme.text.muted }]}>Based on your work profile</Text>
                  </View>
                </View>
                <View style={styles.profileChips}>
                  {mockProfileChips.map(d => (
                    <View key={d} style={[styles.profileChip, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "30" }]}>
                      <Text style={[styles.profileChipText, { color: Colors.brand[600] }]}>{d}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Floating lock overlay — centered */}
          <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", padding: 24 }]}>
            <View style={[freeStyles.card, { backgroundColor: theme.card, borderColor: theme.isDark ? "#303030" : "#e4e4e0" }]}>
              <View style={[freeStyles.iconWrap, { backgroundColor: Colors.brand[600] + "14", borderColor: Colors.brand[600] + "35" }]}>
                <LockIcon color={Colors.brand[600]} />
              </View>
              <Text style={[freeStyles.title, { color: theme.text.primary }]}>Analytics & Insights</Text>
              <Text style={[freeStyles.body, { color: theme.text.muted }]}>
                See where your money goes — monthly breakdowns, category insights, and deductible tracking.
              </Text>

              {/* Plus tier */}
              <TouchableOpacity
                style={[freeStyles.tierBtn, { backgroundColor: Colors.brand[600] + "12", borderWidth: 1, borderColor: Colors.brand[600] + "35" }]}
                activeOpacity={0.85}
                onPress={() => router.push("/(tabs)/settings/billing")}
              >
                <View style={freeStyles.tierBtnInner}>
                  <Text style={[freeStyles.tierBtnLabel, { color: Colors.brand[600] }]}>Plus</Text>
                  <Text style={[freeStyles.tierBtnSub, { color: Colors.brand[600] + "99" }]}>Monthly & category analytics, deductible tracking</Text>
                </View>
                <Text style={[freeStyles.tierBtnPrice, { color: Colors.brand[600] }]}>$9.95/mo</Text>
              </TouchableOpacity>

              {/* Pro tier */}
              <TouchableOpacity
                style={[freeStyles.tierBtn, { backgroundColor: Colors.brand[600] + "12", borderWidth: 1, borderColor: Colors.brand[600] + "35" }]}
                activeOpacity={0.85}
                onPress={() => router.push("/(tabs)/settings/billing")}
              >
                <View style={freeStyles.tierBtnInner}>
                  <Text style={[freeStyles.tierBtnLabel, { color: Colors.brand[600] }]}>Pro</Text>
                  <Text style={[freeStyles.tierBtnSub, { color: theme.text.muted }]}>Everything in Plus + advanced insights, exports & AI</Text>
                </View>
                <Text style={[freeStyles.tierBtnPrice, { color: Colors.brand[600] }]}>$27.00/mo</Text>
              </TouchableOpacity>

              <Text style={[freeStyles.note, { color: theme.text.muted }]}>Cancel anytime</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
    )
  }

  // ── Pro view ─────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}
        onScroll={onScroll} onScrollEndDrag={onScrollEndDrag} onMomentumScrollEnd={onMomentumScrollEnd} scrollEventThrottle={16}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={async () => {
            setRefreshing(true)
            await refetch({ taxYear: selectedYear, pageSize: 200 })
            setRefreshing(false)
          }} tintColor={theme.text.muted} />
        }>

        {/* Title row with year picker */}
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text.primary }]}>Analytics</Text>
          {isPro && (
            <TouchableOpacity
              style={[styles.yearPill, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={pickYear}
              activeOpacity={0.7}
            >
              <Text style={[styles.yearPillText, { color: theme.text.primary }]}>{selectedYear}</Text>
              <ChevronDown color={theme.icon} />
            </TouchableOpacity>
          )}
        </View>
        <Text style={[styles.subtitle, { color: theme.text.muted }]}>{selectedYear} overview</Text>

        {/* ── AI bar ─────────────────────────────────────────────────────── */}
        {isPro ? (
          <View style={[aiStyles.bar, {
            backgroundColor: Colors.brand[600] + "0d",
            borderColor: aiExpanded ? Colors.brand[600] + "60" : Colors.brand[600] + "35",
            borderWidth: 1.5,
            marginBottom: 16,
          }]}>

            {/* Collapsed state: icon + fake input pill + Pro badge */}
            {!aiExpanded && (
              <TouchableOpacity style={aiStyles.collapsedRow} onPress={expandAI} activeOpacity={0.7}>
                <View style={aiStyles.barIcon}>
                  <PocketItLogo isPro size={24} showText={false} />
                </View>
                <View style={[aiStyles.fakePill, { backgroundColor: Colors.brand[600] + "12", borderWidth: 1, borderColor: Colors.brand[600] + "30" }]}>
                  <Text style={[aiStyles.fakePillText, { color: Colors.brand[600] }]} numberOfLines={1}>
                    {userMessageCount > 0 ? `${userMessageCount} question${userMessageCount > 1 ? "s" : ""} asked` : "Ask about your spending…"}
                  </Text>
                </View>
                <View style={[aiStyles.proBadge, { backgroundColor: Colors.brand[600] + "14", borderColor: Colors.brand[600] + "30" }]}>
                  <Text style={[aiStyles.proBadgeText, { color: Colors.brand[600] }]}>Pro</Text>
                </View>
              </TouchableOpacity>
            )}

            {/* Expanded panel */}
            {aiExpanded && (
              <>
                {/* Header */}
                <View style={aiStyles.expandedHeader}>
                  <View style={aiStyles.barIcon}>
                    <PocketItLogo isPro size={24} showText={false} />
                  </View>
                  <Text style={[aiStyles.expandedTitle, { color: theme.text.primary }]}>Your personal AI assistant</Text>
                  <TouchableOpacity onPress={collapseAI} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={[aiStyles.closeBtn, { backgroundColor: theme.isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)" }]}>
                    <CloseIcon color={theme.text.muted} />
                  </TouchableOpacity>
                </View>

                {/* Suggestion chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[aiStyles.chipsContent, { borderTopColor: theme.border, borderBottomColor: theme.border }]}>
                  {["Biggest expense?", "Tax savings", "Spending trend", "When do I spend most?", "Top merchants", "Monthly avg"].map(q => (
                    <TouchableOpacity
                      key={q}
                      style={[aiStyles.chip, { backgroundColor: Colors.brand[600] + "0d", borderColor: Colors.brand[600] + "30" }]}
                      activeOpacity={0.65}
                      onPress={() => sendChat(q)}
                    >
                      <Text style={[aiStyles.chipText, { color: Colors.brand[600] }]}>{q}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Messages */}
                {(chatMessages.length > 0 || aiThinking) && (
                  <ScrollView ref={chatScrollRef} style={[aiStyles.messagesScroll, { borderTopColor: theme.border }]} showsVerticalScrollIndicator={false} contentContainerStyle={aiStyles.messagesContent}>
                    {chatMessages.map((msg, i) => (
                      <View key={i} style={[aiStyles.msgRow, msg.role === "user" ? aiStyles.msgRowUser : aiStyles.msgRowAssistant]}>
                        {msg.role === "assistant" && <AIAvatar />}

                        <View style={[aiStyles.msgBubble, msg.role === "user"
                          ? { backgroundColor: Colors.brand[600], borderBottomRightRadius: 4 }
                          : { backgroundColor: theme.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)", borderBottomLeftRadius: 4 },
                        ]}>
                          <Text style={[aiStyles.msgText, { color: msg.role === "user" ? "#fff" : theme.text.primary }]}>
                            {msg.text.split(/\*\*(.*?)\*\*/g).map((part, j) =>
                              j % 2 === 1 ? <Text key={j} style={{ fontFamily: "SupremeLL-Bold" }}>{part}</Text> : part
                            )}
                          </Text>
                        </View>
                      </View>
                    ))}
                    {aiThinking && (
                      <View style={[aiStyles.msgRow, aiStyles.msgRowAssistant]}>
                        <AIAvatar />
                        <View style={[aiStyles.msgBubble, { backgroundColor: theme.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)", borderBottomLeftRadius: 4 }]}>
                          <Text style={[aiStyles.msgText, { color: theme.text.muted, letterSpacing: 3 }]}>···</Text>
                        </View>
                      </View>
                    )}
                  </ScrollView>
                )}

                {/* Input row */}
                <View style={[aiStyles.inputRow, { borderTopColor: theme.border }]}>
                  <TextInput
                    ref={aiInputRef}
                    style={[aiStyles.input, { color: theme.text.primary, backgroundColor: theme.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
                    placeholder="Ask about your spending…"
                    placeholderTextColor={theme.text.muted}
                    value={chatInput}
                    onChangeText={setChatInput}
                    onSubmitEditing={() => sendChat(chatInput)}
                    onFocus={expandAI}
                    returnKeyType="send"
                    multiline={false}
                    editable={!aiThinking}
                    autoFocus
                  />
                  <TouchableOpacity
                    style={[aiStyles.sendBtn, { backgroundColor: chatInput.trim() && !aiThinking ? Colors.brand[600] : theme.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }]}
                    activeOpacity={0.75}
                    onPress={() => sendChat(chatInput)}
                    disabled={!chatInput.trim() || aiThinking}
                  >
                    <SendIcon color={chatInput.trim() && !aiThinking ? "#fff" : theme.text.muted} />
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        ) : isPlus ? (
          <TouchableOpacity
            style={[aiStyles.bar, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "35", borderWidth: 1, marginBottom: 16 }]}
            activeOpacity={0.75}
            onPress={() => router.push("/(tabs)/settings/billing")}
          >
            <View style={aiStyles.collapsedRow}>
              <View style={aiStyles.barIcon}>
                <PocketItLogo isPro size={24} showText={false} />
              </View>
              <View style={[aiStyles.fakePill, { backgroundColor: Colors.brand[600] + "12", borderWidth: 1, borderColor: Colors.brand[600] + "35" }]}>
                <Text style={[aiStyles.fakePillText, { color: Colors.brand[600], fontFamily: "SupremeLL-Bold" }]} numberOfLines={1}>Upgrade to Pro to unlock AI →</Text>
              </View>
            </View>
          </TouchableOpacity>
        ) : null}

        <WorkProfileModal
          visible={showProfileModal}
          onComplete={profile => { setWorkProfile(profile); setShowProfileModal(false) }}
        />

        {loading ? (
          <Spinner isPro={isPaid} style={{ marginTop: 48 }} />
        ) : (
          <>
            {/* ── Summary chips ───────────────────────────────────────────── */}
            <View style={styles.chips}>
              {[
                { label: "Total Spend", value: totalSpend > 0 ? formatCurrency(totalSpend) : "—" },
                { label: "Receipts",    value: String(data?.total ?? 0) },
                { label: "Deductible", value: deductible > 0 ? formatCurrency(deductible) : "—", accent: true },
              ].map(({ label, value, accent }) => (
                <View key={label} style={[styles.chip, {
                  backgroundColor: accent ? Colors.brand[600] + "12" : theme.card,
                  borderColor: accent ? Colors.brand[600] + "40" : theme.border,
                }]}>
                  <Text style={[styles.chipValue, { color: accent ? Colors.brand[600] : theme.text.primary }]}>{value}</Text>
                  <Text style={[styles.chipLabel, { color: accent ? Colors.brand[600] + "99" : theme.text.muted }]}>{label}</Text>
                </View>
              ))}
            </View>

            {/* ── Monthly Spending ────────────────────────────────────────── */}
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Monthly Spending</Text>
                {monthData[centeredMonthIdx]?.amount > 0 && (
                  <Text style={[styles.centeredAmount, { color: Colors.brand[600] }]}>
                    {formatCurrency(monthData[centeredMonthIdx].amount)}
                  </Text>
                )}
              </View>
              <Text style={[styles.cardSub, { color: theme.text.muted }]}>{selectedYear}</Text>
              <ScrollView
                ref={chartScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.barChart, { paddingHorizontal: centerPad }]}
                scrollEventThrottle={16}
                snapToInterval={BAR_COL_W + BAR_GAP}
                snapToAlignment="start"
                decelerationRate={0.95}
                onScroll={e => {
                  const x = e.nativeEvent.contentOffset.x
                  const idx = Math.round(x / (BAR_COL_W + BAR_GAP))
                  setCenteredMonthIdx(Math.max(0, Math.min(11, idx)))
                }}
              >
                {monthData.map(({ month, amount }, idx) => {
                  const hasData   = amount > 0
                  const isCentered = idx === centeredMonthIdx
                  const barH      = hasData ? Math.max((amount / maxMonth) * 100, 6) : 0
                  const barColor  = isCentered && hasData
                    ? Colors.brand[600]
                    : theme.isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.18)"
                  return (
                    <View key={month} style={[styles.barCol, { width: BAR_COL_W }]}>
                      <View style={styles.barColInner}>
                        {hasData ? (
                          <View style={[styles.monthBar, { height: barH, backgroundColor: barColor }]} />
                        ) : (
                          <View style={[styles.monthBarEmpty, { backgroundColor: theme.border }]} />
                        )}
                      </View>
                      <Text style={[styles.monthLabel, {
                        color: isCentered ? theme.text.primary : hasData ? theme.text.secondary : theme.text.muted,
                        fontFamily: isCentered ? "SupremeLL-Bold" : "SupremeLL-Medium",
                      }]}>{month}</Text>
                    </View>
                  )
                })}
              </ScrollView>
            </View>

            {/* ── By Category ─────────────────────────────────────────────── */}
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>By Category</Text>
              <Text style={[styles.cardSub, { color: theme.text.muted }]}>{selectedYear}</Text>
              {categories.map(({ name, amount, color }) => (
                <View key={name} style={styles.catRow}>
                  <View style={styles.catTop}>
                    <Text style={[styles.catName, { color: theme.text.primary }]} numberOfLines={1}>{name}</Text>
                    <Text style={[styles.catAmount, { color: amount > 0 ? theme.text.secondary : theme.text.muted }]}>
                      {amount > 0 ? formatCurrency(amount) : "—"}
                    </Text>
                  </View>
                  <View style={[styles.catBarTrack, { backgroundColor: theme.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)" }]}>
                    <View style={[styles.catBarFill, { width: amount > 0 ? `${Math.round((amount / maxCat) * 100)}%` : "0%", backgroundColor: color }]} />
                  </View>
                </View>
              ))}
            </View>

            {/* ── Deductible Breakdown ─────────────────────────────────────── */}
            {isPro ? (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Deductible Breakdown</Text>
                <Text style={[styles.cardSub, { color: theme.text.muted }]}>{selectedYear}</Text>

                {/* Summary rows */}
                {[
                  { label: "Deductible",     value: totalSpend > 0 ? formatCurrency(deductible) : "—", accent: true },
                  { label: "Non-deductible", value: totalSpend > 0 ? formatCurrency(nonDeductible) : "—", accent: false },
                  { label: "% of spend",     value: totalSpend > 0 ? `${deductiblePct}%` : "—", accent: false },
                ].map(({ label, value, accent }, i, arr) => (
                  <View key={label} style={[styles.insightRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                    <Text style={[styles.insightRowLabel, { color: theme.text.primary }]}>{label}</Text>
                    <Text style={[styles.insightRowValue, { color: accent ? Colors.brand[600] : theme.text.primary }]}>{value}</Text>
                  </View>
                ))}

                {/* Visual bar */}
                {totalSpend > 0 && (
                  <View style={[styles.deductibleBarWrap, { borderTopWidth: 1, borderTopColor: theme.border }]}>
                    <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                      <View style={[styles.barFill, { flex: deductible / Math.max(totalSpend, 0.01), backgroundColor: Colors.brand[600] }]} />
                      <View style={[styles.barFill, { flex: nonDeductible / Math.max(totalSpend, 0.01), backgroundColor: "transparent" }]} />
                    </View>
                    <View style={styles.barLegend}>
                      <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: Colors.brand[600] }]} />
                        <Text style={[styles.legendText, { color: theme.text.muted }]}>Deductible</Text>
                      </View>
                      <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: theme.border }]} />
                        <Text style={[styles.legendText, { color: theme.text.muted }]}>Other</Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Category-level deductible breakdown */}
                {catDeductibles.length > 0 && (
                  <View style={[styles.deductCatSection, { borderTopColor: theme.border }]}>
                    <Text style={[styles.deductCatTitle, { color: theme.text.muted }]}>By category</Text>
                    {catDeductibles.map(({ name, deductible: d, color, pct }) => (
                      <View key={name} style={styles.deductCatRow}>
                        <View style={[styles.deductCatDot, { backgroundColor: color }]} />
                        <Text style={[styles.deductCatName, { color: theme.text.primary }]} numberOfLines={1}>{name}</Text>
                        <Text style={[styles.deductCatPct, { color: theme.text.muted }]}>{pct}%</Text>
                        <Text style={[styles.deductCatAmt, { color: Colors.brand[600] }]}>{formatCurrency(d)}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Work profile — extension of this card */}
                {workProfileData ? (
                  <View style={[styles.profileSection, { borderTopColor: theme.border, backgroundColor: Colors.brand[600] + "06" }]}>
                    <View style={styles.profileSuggestHeader}>
                      <View style={[styles.profileSuggestIconWrap, { backgroundColor: Colors.brand[600] + "15" }]}>
                        <workProfileData.Icon color={Colors.brand[600]} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.profileSuggestTitle, { color: theme.text.primary }]}>{workProfileData.label}</Text>
                        <Text style={[styles.profileSuggestSub, { color: theme.text.muted }]}>Possible deductibles for your profile</Text>
                      </View>
                      <TouchableOpacity onPress={() => setShowProfileModal(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={{ fontFamily: "SupremeLL-Medium", fontSize: 11, color: Colors.brand[600] }}>Change</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.profileChips}>
                      {mergedDeductibles.map(d => (
                        <View key={d} style={[styles.profileChip, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "30" }]}>
                          <Text style={[styles.profileChipText, { color: Colors.brand[600] }]}>{d}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.profileSection, { borderTopColor: theme.border }]}
                    onPress={() => setShowProfileModal(true)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.profileSuggestTitle, { color: theme.text.primary }]}>Set up your work profile →</Text>
                    <Text style={[styles.profileSuggestSub, { color: theme.text.muted, marginTop: 3 }]}>Auto-suggest possible deductibles for your situation</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : isPlus ? (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Deductible Breakdown</Text>
                <Text style={[styles.cardSub, { color: theme.text.muted }]}>{selectedYear}</Text>
                {[
                  { label: "Deductible",     value: totalSpend > 0 ? formatCurrency(deductible) : "—" },
                  { label: "Non-deductible", value: totalSpend > 0 ? formatCurrency(nonDeductible) : "—" },
                  { label: "% of spend",     value: totalSpend > 0 ? `${deductiblePct}%` : "—" },
                ].map(({ label, value }, i) => (
                  <View key={label} style={[styles.insightRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                    <Text style={[styles.insightRowLabel, { color: theme.text.primary }]}>{label}</Text>
                    <Text style={[styles.insightRowValue, { color: theme.text.primary }]}>{value}</Text>
                  </View>
                ))}
                {/* Dimmed bar preview */}
                <View style={[styles.deductibleBarWrap, { borderTopWidth: 1, borderTopColor: theme.border, opacity: 0.35 }]} pointerEvents="none">
                  <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                    <View style={[styles.barFill, { flex: 0.42, backgroundColor: Colors.brand[600] }]} />
                    <View style={[styles.barFill, { flex: 0.58, backgroundColor: "transparent" }]} />
                  </View>
                </View>
                {/* Locked Pro rows */}
                <TouchableOpacity
                  onPress={() => router.push("/(tabs)/settings/billing")}
                  activeOpacity={0.75}
                  style={[styles.proLockedBlock, { borderTopColor: theme.border }]}
                >
                  <View style={styles.proLockedHeader}>
                    <Text style={[styles.proLockedTitle, { color: Colors.brand[600] }]}>More with Pro</Text>
                    <Text style={[styles.proLockedCta, { color: Colors.brand[600] }]}>Upgrade →</Text>
                  </View>
                  {["Category-by-category deductible split", "Work profile auto-tagging", "Est. tax savings calculator"].map((feat, i, arr) => (
                    <View key={feat} style={[styles.proLockedRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                      <View style={[styles.insightProAccent, { backgroundColor: Colors.brand[600], opacity: 0.5 }]} />
                      <Text style={[styles.proLockedFeat, { color: theme.text.primary }]}>{feat}</Text>
                    </View>
                  ))}
                </TouchableOpacity>
              </View>
            ) : (
              <LockedSection
                label="Deductible Breakdown"
                sublabel="Tag deductibles, track tax savings, and see where your money goes."
                onPress={() => router.push("/(tabs)/settings/billing")}
                theme={theme}
              >
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, marginBottom: 0 }]}>
                  <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Deductible Breakdown</Text>
                  {["Deductible","Non-deductible","% of spend"].map((label, i) => (
                    <View key={label} style={[styles.insightRow, { borderTopWidth: i > 0 ? 1 : 0, borderTopColor: theme.border }]}>
                      <Text style={[styles.insightRowLabel, { color: theme.text.muted }]}>{label}</Text>
                      <Text style={[styles.insightRowValue, { color: theme.text.primary }]}>{"—"}</Text>
                    </View>
                  ))}
                  <View style={[styles.barTrack, { backgroundColor: theme.border, marginTop: 14 }]}>
                    <View style={[styles.barFill, { flex: 0.6, backgroundColor: Colors.brand[600] }]} />
                  </View>
                </View>
              </LockedSection>
            )}

            {/* ── Spending Insights ────────────────────────────────────────── */}
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Spending Insights</Text>
                  <Text style={[styles.cardSub, { color: theme.text.muted }]}>{selectedYear}</Text>
                </View>
                {isPro && (
                  <View style={[styles.proChip, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "35" }]}>
                    <Text style={[styles.proChipText, { color: Colors.brand[600] }]}>Pro</Text>
                  </View>
                )}
              </View>
              {[
                { label: "Avg. receipt",  value: receipts.length > 0 ? formatCurrency(avgReceipt) : "—" },
                { label: "Monthly avg",   value: avgMonthlySpend > 0 ? formatCurrency(avgMonthlySpend) : "—" },
                { label: "Top category",  value: topCategory?.name ?? "—" },
              ].map(({ label, value }, i, arr) => (
                <View key={label} style={[styles.insightRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                  <Text style={[styles.insightRowLabel, { color: theme.text.primary }]}>{label}</Text>
                  <Text style={[styles.insightRowValue, { color: theme.text.primary }]} numberOfLines={1}>{value}</Text>
                </View>
              ))}
              {isPro ? (
                <>
                  {[
                    {
                      label: "Spend velocity",
                      value: spendVelocity !== null ? `${spendVelocity > 0 ? "+" : ""}${spendVelocity}% vs last month` : "—",
                      color: spendVelocity !== null && spendVelocity > 15 ? "#d97706" : spendVelocity !== null && spendVelocity < -10 ? Colors.brand[600] : undefined,
                    },
                    {
                      label: "Est. tax savings",
                      value: deductible > 0 ? `~${formatCurrency(estimatedTaxSavings)}` : "—",
                      color: deductible > 0 ? Colors.brand[600] : undefined,
                    },
                    { label: "Peak month",      value: peakMonth ?? "—",                                              color: undefined },
                    { label: "Merchants",        value: uniqueMerchants > 0 ? `${uniqueMerchants} unique` : "—",      color: undefined },
                    {
                      label: "Biggest purchase",
                      value: biggestReceipt
                        ? `${formatCurrency(parseFloat(String(biggestReceipt.amount)))}${biggestReceipt.merchant ? `  ·  ${biggestReceipt.merchant}` : ""}`
                        : "—",
                      color: undefined,
                    },
                    {
                      label: "This month",
                      value: receiptsThisMonth > 0 ? `${receiptsThisMonth} receipts  ·  avg ${avgMonthlyReceipts}/mo` : "—",
                      color: undefined,
                    },
                  ].map(({ label, value, color }) => (
                    <View key={label} style={[styles.insightProEntry, { borderTopColor: theme.border }]}>
                      <View style={[styles.insightProAccent, { backgroundColor: Colors.brand[600] }]} />
                      <Text style={[styles.insightRowLabel, { color: theme.text.primary }]}>{label}</Text>
                      <Text style={[styles.insightRowValue, { color: color ?? theme.text.primary }]} numberOfLines={1}>{value}</Text>
                    </View>
                  ))}
                </>
              ) : (
                <TouchableOpacity
                  onPress={() => router.push("/(tabs)/settings/billing")}
                  activeOpacity={0.75}
                  style={[styles.proLockedBlock, { borderTopColor: theme.border }]}
                >
                  <View style={styles.proLockedHeader}>
                    <Text style={[styles.proLockedTitle, { color: Colors.brand[600] }]}>More with Pro</Text>
                    <Text style={[styles.proLockedCta, { color: Colors.brand[600] }]}>Upgrade →</Text>
                  </View>
                  {["Spend velocity & trends", "Est. tax savings", "Top merchants & more"].map((feat, i, arr) => (
                    <View key={feat} style={[styles.proLockedRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                      <View style={[styles.insightProAccent, { backgroundColor: Colors.brand[600], opacity: 0.5 }]} />
                      <Text style={[styles.proLockedFeat, { color: theme.text.primary }]}>{feat}</Text>
                    </View>
                  ))}
                </TouchableOpacity>
              )}
            </View>

            {/* ── Tax Savings Calculator (Pro / locked for Plus) ───────── */}
            {(isPro || isPlus) && (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.cardHeaderRow}>
                  <View>
                    <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Tax Savings Calculator</Text>
                    <Text style={[styles.cardSub, { color: theme.text.muted }]}>Based on your tracked deductibles</Text>
                  </View>
                  <View style={[styles.proChip, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "35" }]}>
                    <Text style={[styles.proChipText, { color: Colors.brand[600] }]}>Pro</Text>
                  </View>
                </View>

                {isPro ? (
                  <>
                    {/* Income input */}
                    <View style={[styles.taxInputWrap, { borderColor: incomeInput ? Colors.brand[600] + "60" : theme.border, backgroundColor: theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.025)" }]}>
                      <Text style={[styles.taxInputPrefix, { color: theme.text.muted }]}>$</Text>
                      <TextInput
                        style={[styles.taxInput, { color: theme.text.primary }]}
                        placeholder="Enter your annual income"
                        placeholderTextColor={theme.text.muted}
                        keyboardType="numeric"
                        value={incomeInput}
                        onChangeText={v => {
                          setIncomeInput(v)
                          AsyncStorage.setItem("@pocketit_income_estimate", v)
                        }}
                        returnKeyType="done"
                      />
                      {incomeInput.length > 0 && (
                        <TouchableOpacity onPress={() => { setIncomeInput(""); AsyncStorage.removeItem("@pocketit_income_estimate") }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <Text style={{ color: theme.text.muted, fontSize: 13 }}>✕</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <Text style={[styles.taxInputNote, { color: theme.text.muted }]}>
                      Estimates based on Canadian federal tax brackets. Not financial advice.
                    </Text>

                    {/* Results */}
                    {incomeNum > 0 ? (
                      <>
                        {[
                          { label: "Annual income",       value: formatCurrency(incomeNum),         color: undefined },
                          { label: "Tracked deductibles", value: deductible > 0 ? formatCurrency(deductible) : "—", color: deductible > 0 ? Colors.brand[600] : undefined },
                          { label: "Marginal tax rate",   value: incomeNum > 0 ? `${Math.round(marginalRate * 100)}%` : "—", color: undefined },
                          { label: "Tax without deductions", value: taxableIncomeWithout > 0 ? formatCurrency(taxWithout) : "—", color: undefined },
                          { label: "Tax with deductions",    value: taxableIncomeWith > 0 ? formatCurrency(taxWith) : "—",    color: calcTaxSavings > 0 ? Colors.brand[600] : undefined },
                        ].map(({ label, value, color }, i, arr) => (
                          <View key={label} style={[styles.insightRow, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                            <Text style={[styles.insightRowLabel, { color: theme.text.muted }]}>{label}</Text>
                            <Text style={[styles.insightRowValue, { color: color ?? theme.text.primary }]}>{value}</Text>
                          </View>
                        ))}

                        {/* Savings highlight */}
                        {calcTaxSavings > 0 && (
                          <View style={[styles.taxSavingsHighlight, { backgroundColor: Colors.brand[600] + "0e", borderColor: Colors.brand[600] + "30" }]}>
                            <View>
                              <Text style={[styles.taxSavingsLabel, { color: theme.text.muted }]}>Estimated federal tax savings</Text>
                              <Text style={[styles.taxSavingsAmount, { color: Colors.brand[600] }]}>{formatCurrency(calcTaxSavings)}</Text>
                            </View>
                            <View style={[styles.taxSavingsBadge, { backgroundColor: Colors.brand[600] + "18", borderColor: Colors.brand[600] + "30" }]}>
                              <Text style={[styles.taxSavingsBadgeText, { color: Colors.brand[600] }]}>
                                {Math.round((calcTaxSavings / taxWithout) * 100)}% less tax
                              </Text>
                            </View>
                          </View>
                        )}
                      </>
                    ) : (
                      <View style={styles.taxEmptyState}>
                        <Text style={[styles.taxEmptyText, { color: theme.text.muted }]}>
                          Enter your estimated annual income above to see how much your tracked deductibles could save you at tax time.
                        </Text>
                      </View>
                    )}
                  </>
                ) : (
                  /* Plus: locked preview */
                  <TouchableOpacity
                    onPress={() => router.push("/(tabs)/settings/billing")}
                    activeOpacity={0.75}
                    style={[styles.proLockedBlock, { borderTopColor: theme.border }]}
                  >
                    <View style={[styles.taxInputWrap, { borderColor: theme.border, backgroundColor: theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.025)", opacity: 0.4 }]} pointerEvents="none">
                      <Text style={[styles.taxInputPrefix, { color: theme.text.muted }]}>$</Text>
                      <Text style={[styles.taxInput, { color: theme.text.muted }]}>Enter your annual income</Text>
                    </View>
                    <View style={styles.proLockedHeader}>
                      <Text style={[styles.proLockedTitle, { color: Colors.brand[600] }]}>Upgrade to Pro to unlock</Text>
                      <Text style={[styles.proLockedCta, { color: Colors.brand[600] }]}>Upgrade →</Text>
                    </View>
                    <Text style={[styles.taxInputNote, { color: theme.text.muted }]}>
                      See how much your tracked deductibles save you at tax time.
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* ── Export ───────────────────────────────────────────────────── */}
            {isPro || isPlus ? (
              <TouchableOpacity
                style={[styles.exportBtn, { backgroundColor: theme.card, borderColor: Colors.brand[600] + "40" }]}
                activeOpacity={0.8}
                onPress={() => router.push("/(tabs)/settings")}
              >
                <Text style={[styles.exportBtnText, { color: Colors.brand[600] }]}>
                  {isPro ? `Export ${selectedYear} tax report as CSV` : `Export ${selectedYear} tax report · 1 per year`}
                </Text>
              </TouchableOpacity>
            ) : (
              <LockedSection
                label="Export Tax Report"
                sublabel="Plus includes 1 export per year. Upgrade to Pro for unlimited CSV and PDF exports."
                onPress={() => router.push("/(tabs)/settings/billing")}
                theme={theme}
              >
                <TouchableOpacity
                  style={[styles.exportBtn, { backgroundColor: theme.card, borderColor: Colors.brand[600] + "40", marginBottom: 0 }]}
                  activeOpacity={1}
                >
                  <Text style={[styles.exportBtnText, { color: Colors.brand[600] }]}>Export {selectedYear} tax report as CSV</Text>
                </TouchableOpacity>
              </LockedSection>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 140 },

  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 8, marginBottom: 2 },
  title:    { ...Type.pageTitle },
  subtitle: { ...Type.meta, marginBottom: 20 },

  yearPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  yearPillText: { fontFamily: "SupremeLL-Medium", fontSize: 13 },

  chips: { flexDirection: "row", gap: 8, marginBottom: 16 },
  chip: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 13, alignItems: "center" },
  chipValue: { ...Type.label, marginBottom: 3 },
  chipLabel: { ...Type.meta },

  card: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 16 },
  cardHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  cardTitle: { ...Type.label },
  cardSub:   { ...Type.meta, marginBottom: 16 },
  cardBadge: { fontFamily: "SupremeLL-Medium", fontSize: 13 },

  barChart: { flexDirection: "row", alignItems: "flex-end", gap: BAR_GAP, paddingBottom: 4 },
  barCol: { alignItems: "center", gap: 6 },
  barColInner: { height: 100, justifyContent: "flex-end", alignItems: "center", width: "100%" },
  monthBar: { width: "100%", borderRadius: 8 },
  centeredAmount: { fontFamily: "SupremeLL-Bold", fontSize: 15 },
  monthBarEmpty: { width: "50%", height: 3, borderRadius: 2 },
  monthLabel: { fontSize: 11 },

  catRow: { paddingVertical: 7 },
  catTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 },
  catName: { ...Type.meta, fontFamily: "SupremeLL-Medium", flex: 1, marginRight: 12 },
  catAmount: { fontFamily: "SupremeLL-Medium", fontSize: 11 },
  catBarTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  catBarFill: { height: 6, borderRadius: 3 },

  barTrack: { flexDirection: "row", height: 10, borderRadius: 6, overflow: "hidden", marginVertical: 14 },
  barFill: {},
  barLegend: { flexDirection: "row", gap: 16, flexWrap: "wrap" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...Type.meta },

  emptyCard: { paddingVertical: 12, alignItems: "center" },
  emptyCardText: { ...Type.meta },

  sectionLabel: { fontFamily: "SupremeLL-Bold", fontSize: 13, letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 12, marginLeft: 2 },
  sectionList: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, marginBottom: 20 },

  deductibleBarWrap: { paddingVertical: 12 },

  insightRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 12,
  },
  insightRowLabel: { ...Type.body, fontFamily: "SupremeLL-Medium", flex: 1 },
  insightRowValue: { ...Type.body, fontFamily: "SupremeLL-Medium", textAlign: "right", flexShrink: 0, maxWidth: "55%" },


  exportBtn: { borderRadius: 14, borderWidth: 1, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  exportBtnText: { fontFamily: "SupremeLL-Medium", fontSize: 14 },


  insightProRow: { flexDirection: "row", alignItems: "center", gap: 10 },

  // Deductible Pro extras
  deductCatSection: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 10,
  },
  deductCatTitle: {
    fontFamily: "SupremeLL-Medium",
    fontSize: 11,
    letterSpacing: 0.3,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  deductCatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deductCatDot: { width: 8, height: 8, borderRadius: 4 },
  deductCatName: { flex: 1, fontFamily: "SupremeLL-Medium", fontSize: 13 },
  deductCatPct: { fontFamily: "SupremeLL-Regular", fontSize: 12 },
  deductCatAmt: { fontFamily: "SupremeLL-Bold", fontSize: 13, minWidth: 60, textAlign: "right" },

  profileSuggest: {
    borderTopWidth: 1,
    marginHorizontal: -16,
    marginBottom: -16,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  profileSection: {
    borderTopWidth: 1,
    marginTop: 12,
    marginHorizontal: -16,
    marginBottom: -16,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 20,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
  },
  profileSuggestHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  profileSuggestIconWrap: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  profileSuggestTitle: { fontFamily: "SupremeLL-Bold", fontSize: 13 },
  profileSuggestSub: { fontFamily: "SupremeLL-Regular", fontSize: 11, marginTop: 1 },
  profileChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  profileChip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  profileChipText: { fontFamily: "SupremeLL-Medium", fontSize: 11 },

  // Tax calculator
  taxInputWrap: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 2,
    marginBottom: 8,
  },
  taxInputPrefix: { fontFamily: "SupremeLL-Bold", fontSize: 16 },
  taxInput: { flex: 1, paddingVertical: 11, fontFamily: "SupremeLL-Regular", fontSize: 15 },
  taxInputNote: { fontFamily: "SupremeLL-Regular", fontSize: 11, lineHeight: 15, marginBottom: 14 },
  taxSavingsHighlight: {
    marginTop: 6, borderRadius: 14, borderWidth: 1, padding: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  taxSavingsLabel: { fontFamily: "SupremeLL-Regular", fontSize: 11, marginBottom: 3 },
  taxSavingsAmount: { fontFamily: "SupremeLL-Bold", fontSize: 22, letterSpacing: -0.4 },
  taxSavingsBadge: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5 },
  taxSavingsBadgeText: { fontFamily: "SupremeLL-Bold", fontSize: 12 },
  taxEmptyState: { paddingVertical: 20, alignItems: "center" },
  taxEmptyText: { fontFamily: "SupremeLL-Regular", fontSize: 13, lineHeight: 19, textAlign: "center" },

  // Plus locked block
  proLockedBlock: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 0,
  },
  proLockedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  proLockedTitle: { flex: 1, fontFamily: "SupremeLL-Bold", fontSize: 13 },
  proLockedCta: { fontFamily: "SupremeLL-Bold", fontSize: 12 },
  proLockedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
  },
  proLockedFeat: { fontFamily: "SupremeLL-Regular", fontSize: 13, flex: 1 },

  insightProEntry: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  insightProAccent: {
    width: 2.5,
    height: 16,
    borderRadius: 2,
    opacity: 0.55,
  },

  proChip: {
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  proChipText: {
    fontFamily: "SupremeLL-Bold",
    fontSize: 10,
    letterSpacing: 0.3,
  },
})

const aiStyles = StyleSheet.create({
  bar: { borderRadius: 16, overflow: "hidden" },

  // Collapsed row
  collapsedRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13, paddingVertical: 10 },
  barIcon: { width: 28, height: 34, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  fakePill: { flex: 1, borderRadius: 22, paddingHorizontal: 13, paddingVertical: 9 },
  fakePillText: { fontFamily: "SupremeLL-Regular", fontSize: 13 },
  proBadge: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 7, paddingVertical: 3, flexShrink: 0 },
  proBadgeText: { fontFamily: "SupremeLL-Bold", fontSize: 10, letterSpacing: 0.3 },

  // Expanded header
  expandedHeader: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13, paddingVertical: 11 },
  expandedTitle: { flex: 1, fontFamily: "SupremeLL-Medium", fontSize: 13 },
  closeBtn: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" },

  // Chips
  chipsContent: { paddingHorizontal: 12, paddingVertical: 10, gap: 7, flexDirection: "row", borderTopWidth: 1, borderBottomWidth: 1 },
  chip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontFamily: "SupremeLL-Medium", fontSize: 12 },

  // Messages
  messagesScroll: { maxHeight: 280, borderTopWidth: 0 },
  messagesContent: { paddingHorizontal: 13, paddingTop: 12, paddingBottom: 20, gap: 14 },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 7 },
  msgRowUser: { justifyContent: "flex-end" },
  msgRowAssistant: { justifyContent: "flex-start" },

  msgBubble: { maxWidth: "80%", borderRadius: 14, paddingHorizontal: 13, paddingVertical: 9 },
  msgText: { fontFamily: "SupremeLL-Regular", fontSize: 13, lineHeight: 20 },

  // Input
  inputRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 10, gap: 8, borderTopWidth: 1 },
  input: { flex: 1, borderRadius: 22, paddingHorizontal: 13, paddingVertical: 9, fontFamily: "SupremeLL-Regular", fontSize: 13 },
  sendBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },

  // Plus locked
})

const freeStyles = StyleSheet.create({
  card: {
    borderRadius: 20, borderWidth: 1,
    padding: 24, alignItems: "center", gap: 0,
    shadowColor: "#000", shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.10, shadowRadius: 24, elevation: 8,
  },
  iconWrap: {
    width: 48, height: 48, borderRadius: 24, borderWidth: 1,
    alignItems: "center", justifyContent: "center", marginBottom: 14,
  },
  title: { fontFamily: "SupremeLL-Bold", fontSize: 18, letterSpacing: -0.4, textAlign: "center", marginBottom: 8 },
  body: { ...Type.body, textAlign: "center", lineHeight: 21, marginBottom: 20 },
  tierBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 13, borderRadius: 13,
    marginBottom: 10, alignSelf: "stretch",
  },
  tierBtnOutline: { backgroundColor: "transparent", borderWidth: 1 },
  tierBtnInner: { flex: 1, marginRight: 10 },
  tierBtnLabel: { color: "#fff", fontFamily: "SupremeLL-Bold", fontSize: 14, marginBottom: 2 },
  tierBtnSub: { color: "rgba(255,255,255,0.72)", fontFamily: "SupremeLL-Regular", fontSize: 11, lineHeight: 15 },
  tierBtnPrice: { color: "#fff", fontFamily: "SupremeLL-Bold", fontSize: 13 },
  note: { ...Type.meta, textAlign: "center", marginTop: 2 },
})
