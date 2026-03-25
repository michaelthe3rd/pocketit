import { useState } from "react"
import { Alert, Linking, View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useRouter } from "expo-router"
import Svg, { Path } from "react-native-svg"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"
import { useTheme } from "@/constants/theme"
import { usePlan } from "@/constants/plan"
import { useScrollTabBar } from "@/constants/tab-bar"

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

function ChevronRight({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

const FREE_FEATURES = [
  "5 scans per month",
  "Basic receipt storage",
  "Manual categorisation",
]

const PLUS_FEATURES = [
  "30 scans per month",
  "Custom categories",
  "Search & filter receipts",
  "Edit receipts",
  "Monthly & category analytics",
  "Deductible totals & tracking",
  "Basic spending insights",
  "1 PDF export per year",
]

const PRO_NEW_FEATURES = [
  "Unlimited scans",
  "Historical year-over-year analytics",
  "Full deductible breakdown & bar chart",
  "Advanced insights (busiest day, top merchant)",
  "Tax summary & deduction analysis",
  "Unlimited CSV + PDF exports",
  "AI assistant",
  "Priority support",
]

type Tier = "free" | "plus" | "pro"
type Period = "monthly" | "annual"
const TIERS: Tier[] = ["free", "plus", "pro"]
const tierIdx = (t: Tier) => TIERS.indexOf(t)

const PRICING = {
  plus: { monthly: 9.95,  annual: 99.50  },
  pro:  { monthly: 27.00, annual: 270.00 },
}

function annualSavings(tier: "plus" | "pro"): number {
  return parseFloat((PRICING[tier].monthly * 12 - PRICING[tier].annual).toFixed(2))
}

function perMonthLabel(tier: "plus" | "pro", period: Period): string {
  return period === "monthly"
    ? `$${PRICING[tier].monthly.toFixed(2)}`
    : `$${(PRICING[tier].annual / 12).toFixed(2)}`
}

function openUpgrade(tier: Tier, period: Period) {
  const webUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"
  Linking.openURL(`${webUrl}/upgrade?tier=${tier}&period=${period}`).catch(() =>
    Alert.alert("Upgrade", "Visit pocketit.ca to upgrade your plan.")
  )
}

function openManage() {
  const webUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"
  Linking.openURL(`${webUrl}/settings`).catch(() =>
    Alert.alert("Manage", "Visit pocketit.ca to manage your subscription.")
  )
}

// ─── Monthly / Annual toggle ──────────────────────────────────────────────────
function BillingToggle({ period, onChange, isDark }: {
  period: Period
  onChange: (p: Period) => void
  isDark: boolean
}) {
  return (
    <View style={[toggleStyles.track, { backgroundColor: isDark ? "#222" : "#efefed" }]}>
      {(["monthly", "annual"] as Period[]).map(p => {
        const active = period === p
        return (
          <TouchableOpacity
            key={p}
            style={[
              toggleStyles.pill,
              active && {
                backgroundColor: isDark ? "#333" : "#fff",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.4 : 0.12,
                shadowRadius: 3,
                elevation: 2,
              },
            ]}
            onPress={() => onChange(p)}
            activeOpacity={0.8}
          >
            <Text style={[
              toggleStyles.label,
              { color: active ? (isDark ? "#fff" : "#111") : (isDark ? "#666" : "#999") },
            ]}>
              {p === "monthly" ? "Monthly" : "Annual"}
            </Text>
            {p === "annual" && (
              <View style={[
                toggleStyles.savingsPill,
                {
                  backgroundColor: Colors.brand[600] + (active ? "22" : "15"),
                  borderColor: Colors.brand[600] + (active ? "55" : "30"),
                },
              ]}>
                <Text style={[toggleStyles.savingsText, { color: Colors.brand[active ? 600 : 500] }]}>
                  2 months free
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

const toggleStyles = StyleSheet.create({
  track: { flexDirection: "row", borderRadius: 14, padding: 3, marginBottom: 16 },
  pill: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 11,
  },
  label: { fontFamily: "SupremeLL-Bold", fontSize: 13, letterSpacing: -0.1 },
  savingsPill: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  savingsText: { fontFamily: "SupremeLL-Bold", fontSize: 10, letterSpacing: 0.2 },
})

// ─── Plan card ───────────────────────────────────────────────────────────────
interface CardProps {
  tier: Tier
  current: Tier
  period: Period
  isDark: boolean
  textPrimary: string
  textMuted: string
  textSecondary: string
  cardBg: string
  borderStrong: string
}

function PlanCard({
  tier, current, period, isDark,
  textPrimary, textMuted, textSecondary, cardBg,
}: CardProps) {
  const isCurrent     = tier === current
  const isPast        = tierIdx(tier) < tierIdx(current)
  const isNext        = tierIdx(tier) === tierIdx(current) + 1
  const isUpgradeable = isNext || (tier === "pro" && current === "free")
  const isProCard     = tier === "pro"
  const hasPrice      = tier !== "free"
  const label         = tier === "free" ? "Free" : tier === "plus" ? "Plus" : "Pro"
  const tierColor     = Colors.brand[600]
  const badgeColor    = Colors.brand[500]

  const borderColor   = isCurrent ? tierColor : isDark ? "#383838" : "#c4c4c0"
  const bgColor       = isCurrent ? tierColor + "0d" : isPast ? (isDark ? "#111111" : "#f6f6f5") : cardBg
  const titleColor    = isCurrent ? tierColor : isPast ? textMuted : textPrimary
  const subtitleColor = isPast ? textMuted : textSecondary
  const checkColor    = isCurrent ? tierColor : isPast ? (isDark ? "#444" : "#c8c8c8") : textMuted

  const priceLine   = !hasPrice ? "Free" : perMonthLabel(tier as "plus" | "pro", period)
  const annualTotal = hasPrice && period === "annual" ? PRICING[tier as "plus" | "pro"].annual : null
  const savings     = hasPrice ? annualSavings(tier as "plus" | "pro") : 0

  return (
    <View style={[
      styles.planCard,
      {
        borderColor,
        backgroundColor: bgColor,
        borderWidth: isCurrent ? (isProCard ? 2 : 1.5) : 1,
        shadowColor: isProCard && isCurrent ? tierColor : "transparent",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: isProCard && isCurrent ? 0.45 : 0,
        shadowRadius: isProCard && isCurrent ? 14 : 0,
        elevation: isProCard && isCurrent ? 8 : 0,
      },
    ]}>

      {/* Top row */}
      <View style={styles.cardTop}>
        <View style={styles.cardTitleGroup}>
          <Text style={[styles.cardLabel, { color: titleColor }]}>{label}</Text>
          {isCurrent && (
            <View style={[styles.badge, {
              borderColor: badgeColor,
              backgroundColor: badgeColor + "20",
              ...(isProCard ? { shadowColor: badgeColor, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 6, elevation: 4 } : {}),
            }]}>
              <Text style={[styles.badgeText, { color: badgeColor, fontFamily: "SupremeLL-Bold" }]}>Current plan</Text>
            </View>
          )}
          {!isCurrent && !isPast && (isNext || (tier === "pro" && current === "free")) && (
            <View style={[styles.badge, {
              borderColor: badgeColor + "80",
              backgroundColor: badgeColor + "10",
              ...(isProCard ? { shadowColor: badgeColor, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.45, shadowRadius: 5, elevation: 3 } : {}),
            }]}>
              <Text style={[styles.badgeText, { color: badgeColor }]}>
                {tier === "pro" ? "Complete Access" : "Recommended"}
              </Text>
            </View>
          )}
        </View>

        {/* Price column */}
        <View style={styles.cardPriceCol}>
          <View style={styles.cardPriceRow}>
            <Text style={[styles.cardPrice, { color: isCurrent ? tierColor : isPast ? textMuted : textPrimary }]}>
              {priceLine}
            </Text>
            {hasPrice && <Text style={[styles.cardPricePer, { color: textMuted }]}>/mo</Text>}
          </View>
          {annualTotal !== null && (
            <Text style={[styles.cardAnnualTotal, { color: textMuted }]}>
              ${annualTotal.toFixed(2)}/yr
            </Text>
          )}
        </View>
      </View>

      {/* Annual savings badge */}
      {hasPrice && period === "annual" && !isPast && (
        <View style={[styles.savingsRow, {
          backgroundColor: Colors.brand[600] + "10",
          borderColor: Colors.brand[600] + "30",
        }]}>
          <Text style={[styles.savingsRowText, { color: Colors.brand[600] }]}>
            Save ${savings.toFixed(2)}/yr · 2 months free
          </Text>
        </View>
      )}

      {/* Divider */}
      <View style={[styles.cardDivider, { backgroundColor: isCurrent ? tierColor + "28" : borderColor + "60" }]} />

      {/* Features */}
      <View style={styles.featureList}>
        {tier === "pro" && (
          <View style={styles.everythingRow}>
            <View style={[styles.everythingPill, { borderColor: isDark ? "#333" : "#d8d8d4" }]}>
              <Text style={[styles.everythingText, { color: textMuted }]}>Everything in Plus, and:</Text>
            </View>
          </View>
        )}
        {(tier === "pro" ? PRO_NEW_FEATURES : tier === "plus" ? PLUS_FEATURES : FREE_FEATURES).map(f => (
          <View key={f} style={styles.featureRow}>
            <CheckIcon color={checkColor} />
            <Text style={[styles.featureText, { color: subtitleColor }]}>{f}</Text>
          </View>
        ))}
      </View>

      {/* Upgrade CTA */}
      {isUpgradeable && (
        <>
          <View style={[styles.ctaDivider, { backgroundColor: tierColor + "28" }]} />
          <TouchableOpacity
            style={[styles.upgradeBtn, { borderColor: tierColor + "50", backgroundColor: tierColor + "10" }]}
            activeOpacity={0.75}
            onPress={() => openUpgrade(tier, period)}
          >
            <View style={styles.upgradeBtnInner}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.upgradeBtnTitle, { color: tierColor }]}>
                  Upgrade to {label}
                </Text>
                {period === "monthly" ? (
                  <Text style={[styles.upgradeBtnSub, { color: tierColor + "99" }]}>
                    {priceLine}/mo · billed monthly · cancel anytime
                  </Text>
                ) : (
                  <Text style={[styles.upgradeBtnSub, { color: tierColor + "99" }]}>
                    ${annualTotal!.toFixed(2)}/yr · saves ${savings.toFixed(2)} · cancel anytime
                  </Text>
                )}
              </View>
              <ChevronRight color={tierColor + "80"} />
            </View>
          </TouchableOpacity>
        </>
      )}
    </View>
  )
}

// ─── Screen ──────────────────────────────────────────────────────────────────
export default function BillingScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { isPro, planLabel } = usePlan()
  const { onScroll } = useScrollTabBar()
  const [period, setPeriod] = useState<Period>("monthly")

  const isPlus = planLabel === "Plus"
  const current: Tier = isPro ? "pro" : isPlus ? "plus" : "free"
  const isPaid = isPro || isPlus

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.navigate("/(tabs)/settings")}
            style={styles.backBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <BackIcon color={theme.icon} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Plan & Billing</Text>
        </View>

        {/* Manage row — paid users */}
        {isPaid && (
          <TouchableOpacity
            style={[styles.manageRow, { backgroundColor: theme.card, borderColor: theme.isDark ? "#303030" : "#e0e0dc" }]}
            activeOpacity={0.7}
            onPress={openManage}
          >
            <View>
              <Text style={[styles.manageTitle, { color: theme.text.primary }]}>Manage subscription</Text>
              <Text style={[styles.manageSub, { color: theme.text.muted }]}>
                {isPro ? "Pro · $27.00/mo" : "Plus · $9.95/mo"} · renews monthly
              </Text>
            </View>
            <Text style={[styles.manageLink, { color: Colors.brand[600] }]}>Manage →</Text>
          </TouchableOpacity>
        )}

        {/* Billing period toggle */}
        <BillingToggle period={period} onChange={setPeriod} isDark={theme.isDark} />

        {/* Plan cards */}
        {TIERS.map(tier => (
          <PlanCard
            key={tier}
            tier={tier}
            current={current}
            period={period}
            isDark={theme.isDark}
            textPrimary={theme.text.primary}
            textMuted={theme.text.muted}
            textSecondary={theme.text.secondary}
            cardBg={theme.card}
            borderStrong={theme.borderStrong}
          />
        ))}

        <Text style={[styles.note, { color: theme.text.muted }]}>
          All prices in CAD. Cancel anytime from your account settings.
        </Text>

        {/* Storage add-on */}
        {isPaid && (
          <View style={[styles.addonCard, { backgroundColor: theme.card, borderColor: theme.isDark ? "#303030" : "#e0e0dc" }]}>
            <View style={styles.addonHeader}>
              <View style={styles.addonTitleRow}>
                <Text style={[styles.addonTitle, { color: theme.text.primary }]}>Extra Storage</Text>
                <View style={[styles.addonBadge, { backgroundColor: Colors.brand[600] + "18", borderColor: Colors.brand[600] + "40" }]}>
                  <Text style={[styles.addonBadgeText, { color: Colors.brand[600] }]}>Plus & Pro Add-on</Text>
                </View>
              </View>
              <View style={styles.addonPriceRow}>
                <Text style={[styles.addonPrice, { color: theme.text.primary }]}>$0.99</Text>
                <Text style={[styles.addonPricePer, { color: theme.text.muted }]}> / 5GB block / mo</Text>
              </View>
              <Text style={[styles.addonDesc, { color: theme.text.muted }]}>
                Each block adds 5GB (~16,000 receipts). Stack as many as you need.
              </Text>
            </View>
            <View style={[styles.addonDivider, { backgroundColor: theme.isDark ? "#282828" : "#ebebea" }]} />
            <View style={styles.addonExamples}>
              {[
                { blocks: 1, gb: "5GB",  receipts: "16,000" },
                { blocks: 2, gb: "10GB", receipts: "33,000" },
                { blocks: 5, gb: "25GB", receipts: "83,000" },
              ].map(({ blocks, gb, receipts }) => (
                <View key={blocks} style={styles.addonExRow}>
                  <Text style={[styles.addonExLabel, { color: theme.text.muted }]}>{blocks} block{blocks > 1 ? "s" : ""}</Text>
                  <View style={styles.addonExValueRow}>
                    <Text style={[styles.addonExGb, { color: theme.text.primary }]}>{gb}</Text>
                    <Text style={[styles.addonExReceipts, { color: theme.text.muted }]}>{receipts} receipts</Text>
                  </View>
                  <Text style={[styles.addonExPrice, { color: Colors.brand[600] }]}>+${(blocks * 0.99).toFixed(2)}/mo</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.addonBtn, { borderColor: Colors.brand[600] + "50", backgroundColor: Colors.brand[600] + "10" }]}
              activeOpacity={0.75}
              onPress={() => Alert.alert("Storage Add-on", "Visit your account settings on the web to add storage blocks.")}
            >
              <Text style={[styles.addonBtnText, { color: Colors.brand[600] }]}>Add Storage Block — $0.99/mo</Text>
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },

  header: {
    flexDirection: "row", alignItems: "center",
    marginLeft: -6, paddingTop: 8, paddingBottom: 24,
  },
  backBtn: { marginRight: 6 },
  headerTitle: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.3 },

  manageRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 16,
  },
  manageTitle: { fontFamily: "SupremeLL-Bold", fontSize: 14, letterSpacing: -0.2, marginBottom: 2 },
  manageSub: { ...Type.meta },
  manageLink: { fontFamily: "SupremeLL-Medium", fontSize: 13 },

  planCard: { borderRadius: 18, padding: 18, marginBottom: 12 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 },
  cardTitleGroup: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1, flexWrap: "wrap" },
  cardLabel: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.4 },
  cardPriceCol: { alignItems: "flex-end" },
  cardPriceRow: { flexDirection: "row", alignItems: "baseline", gap: 1 },
  cardPrice: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.4 },
  cardPricePer: { ...Type.meta },
  cardAnnualTotal: { fontFamily: "SupremeLL-Medium", fontSize: 11, marginTop: 2 },
  cardDivider: { height: 1, marginBottom: 14 },

  savingsRow: {
    alignSelf: "flex-start", borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 5, marginBottom: 12,
  },
  savingsRowText: { fontFamily: "SupremeLL-Bold", fontSize: 11, letterSpacing: 0.1 },

  badge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { fontFamily: "SupremeLL-Medium", fontSize: 10, letterSpacing: 0.3 },

  featureList: { gap: 9 },
  everythingRow: { marginBottom: 4 },
  everythingPill: {
    alignSelf: "flex-start", borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 9, paddingVertical: 4,
  },
  everythingText: { fontFamily: "SupremeLL-Medium", fontSize: 11, letterSpacing: 0.1 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  featureText: { ...Type.meta, flex: 1, lineHeight: 17 },

  ctaDivider: { height: 1, marginTop: 16, marginBottom: 14 },
  upgradeBtn: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14 },
  upgradeBtnInner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  upgradeBtnTitle: { fontFamily: "SupremeLL-Bold", fontSize: 15, letterSpacing: -0.2, marginBottom: 2 },
  upgradeBtnSub: { fontFamily: "SupremeLL-Medium", fontSize: 11 },

  note: { ...Type.meta, textAlign: "center", lineHeight: 18, paddingHorizontal: 8, marginTop: 4, marginBottom: 24 },

  addonCard: { borderWidth: 1, borderRadius: 18, padding: 18, marginBottom: 20 },
  addonHeader: { gap: 6, marginBottom: 14 },
  addonTitleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  addonTitle: { fontFamily: "SupremeLL-Bold", fontSize: 18, letterSpacing: -0.2 },
  addonBadge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  addonBadgeText: { fontFamily: "SupremeLL-Medium", fontSize: 11, letterSpacing: 0.3 },
  addonPriceRow: { flexDirection: "row", alignItems: "baseline" },
  addonPrice: { fontFamily: "SupremeLL-Bold", fontSize: 24, letterSpacing: -0.5 },
  addonPricePer: { ...Type.meta },
  addonDesc: { ...Type.meta, lineHeight: 18 },
  addonDivider: { height: 1, marginBottom: 14 },
  addonExamples: { gap: 10, marginBottom: 16 },
  addonExRow: { flexDirection: "row", alignItems: "center" },
  addonExLabel: { ...Type.meta, width: 54 },
  addonExValueRow: { flex: 1, flexDirection: "row", alignItems: "baseline", gap: 6 },
  addonExGb: { fontFamily: "SupremeLL-Bold", fontSize: 13 },
  addonExReceipts: { ...Type.meta, fontSize: 11 },
  addonExPrice: { fontFamily: "SupremeLL-Bold", fontSize: 13 },
  addonBtn: { borderWidth: 1, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  addonBtnText: { fontFamily: "SupremeLL-Bold", fontSize: 14 },
})
