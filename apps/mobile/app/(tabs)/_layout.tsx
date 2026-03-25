import { useEffect, useRef, useState } from "react"
import { Tabs } from "expo-router"
import { View, Text, TouchableOpacity, StyleSheet, Animated } from "react-native"
import { StatusBar } from "expo-status-bar"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import Svg, { Path, Rect, Circle } from "react-native-svg"
import { useTheme } from "@/constants/theme"
import * as Haptics from "expo-haptics"
import { Colors } from "@/constants/colors"
import { tabBarVisible, showTabBar } from "@/constants/tab-bar"
import { PlanContext } from "@/constants/plan"
import { useScanCredits } from "@/hooks/use-scan-credits"

function HomeIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M3 11L12 3l9 8V20a1 1 0 01-1 1H4a1 1 0 01-1-1V11z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M9.5 21v-6.5h5V21" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function ReceiptsIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Rect x="4" y="2" width="16" height="20" rx="2" stroke={color} strokeWidth="1.8" />
      <Path d="M8 7h8M8 11h8M8 15h5" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </Svg>
  )
}

function AnalyticsIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M3 4v16h18" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M5 16l4-6 4 3 5-9" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function SettingsIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="1.8" />
      <Path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function ScanIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="12" cy="13" r="4" stroke="#fff" strokeWidth="1.6" />
    </Svg>
  )
}

const TABS = [
  { name: "dashboard/index", label: "Home",     Icon: HomeIcon      },
  { name: "receipts/index",  label: "Receipts", Icon: ReceiptsIcon  },
  { name: "scan/index",      label: null,       Icon: null          },
  { name: "analytics/index",  label: "Analytics", Icon: AnalyticsIcon },
  { name: "settings/index",  label: "Settings", Icon: SettingsIcon  },
]

// Maps any sub-route back to its parent tab index
const ROUTE_TO_TAB: Record<string, number> = {
  "dashboard/index":      0,
  "receipts/index":       1,
  "receipts/[id]":        1,
  "scan/index":           2,
  "analytics/index":      3,
  "settings/index":       4,
  "settings/preferences":   4,
  "settings/categories":    4,
  "settings/billing":       4,
  "settings/work-profile":  4,
  "scan/review":          2,
}

function CustomTabBar({ state, navigation }: any) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const pillBottom = Math.max(insets.bottom + 2, 12)

  const activeTabIndex = ROUTE_TO_TAB[state.routes[state.index]?.name] ?? state.index
  const isScanActive = TABS[activeTabIndex]?.name === "scan/index"
  const scanAnim = useRef(new Animated.Value(isScanActive ? 0 : 1)).current

  // Sliding highlight — animate `left` directly to avoid transform/padding coord ambiguity
  const [pillWidth, setPillWidth] = useState(0)
  const highlightLeft = useRef(new Animated.Value(0)).current
  const isFirstLayout = useRef(true)
  const PILL_PAD = 14
  const tabW = pillWidth > 0 ? (pillWidth - PILL_PAD * 2) / TABS.length : 0

  useEffect(() => {
    if (isScanActive) {
      scanAnim.setValue(0)
    } else {
      showTabBar()
      Animated.timing(scanAnim, { toValue: 1, duration: 290, useNativeDriver: true }).start()
    }
  }, [isScanActive])

  useEffect(() => {
    if (tabW === 0 || isScanActive) return
    const targetLeft = PILL_PAD + activeTabIndex * tabW - 7
    if (isFirstLayout.current) {
      highlightLeft.setValue(targetLeft)
      isFirstLayout.current = false
    } else {
      Animated.spring(highlightLeft, {
        toValue: targetLeft,
        useNativeDriver: false,
        tension: 68,
        friction: 10,
      }).start()
    }
  }, [activeTabIndex, tabW])

  const translateY = tabBarVisible.interpolate({ inputRange: [0, 1], outputRange: [160, 0] })
  const scanTranslateY = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [160, 0] })
  const scanOpacity = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] })

  return (
    <Animated.View
      style={[tabStyles.wrapper, { bottom: pillBottom, transform: [{ translateY }, { translateY: scanTranslateY }], opacity: scanOpacity }]}
      pointerEvents={isScanActive ? "none" : "box-none"}
    >
      <View
        style={[tabStyles.pill, { backgroundColor: theme.tabBar.bg, borderColor: theme.tabBar.border, shadowColor: theme.tabBar.glow }]}
        onLayout={e => {
          const w = e.nativeEvent.layout.width
          if (w !== pillWidth) setPillWidth(w)
        }}
      >
        {/* Sliding highlight */}
        {tabW > 0 && !isScanActive && (
          <Animated.View
            pointerEvents="none"
            style={[tabStyles.highlight, { width: tabW + 14, left: highlightLeft }]}
          />
        )}

        {state.routes.map((route: any, index: number) => {
          const tab = TABS[index]
          if (!tab) return null
          const isFocused = activeTabIndex === index
          const isScan = tab.name === "scan/index"

          const onPress = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true })
            if (!event.defaultPrevented) {
              if (!isFocused) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              // Always navigate to the root tab screen so sub-screens are never restored
              navigation.navigate(route.name)
            }
          }

          if (isScan) {
            return (
              <TouchableOpacity key={route.key} style={tabStyles.scanWrap} onPress={onPress} activeOpacity={0.85}>
                <View style={tabStyles.scanCircle}><ScanIcon /></View>
              </TouchableOpacity>
            )
          }

          const color = isFocused ? "#ffffff" : theme.tabBar.inactive
          const { Icon } = tab
          const isReceipts = tab.name === "receipts/index"
          const isAnalytics = tab.name === "analytics/index"
          const isHome = tab.name === "dashboard/index"
          const isSettings = tab.name === "settings/index"
          return (
            <TouchableOpacity key={route.key} style={[tabStyles.tab, isHome && { paddingLeft: 6, paddingRight: 10 }, isReceipts && { paddingLeft: 4, paddingRight: 12 }, isAnalytics && { paddingLeft: 14, paddingRight: 2 }, isSettings && { paddingLeft: 10, paddingRight: 6 }]} onPress={onPress} activeOpacity={0.7}>
              {Icon && <Icon color={color} />}
              <Text style={[tabStyles.label, { color }]}>{tab.label}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </Animated.View>
  )
}

const tabStyles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 20,
    right: 20,
    alignItems: "center",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 40,
    paddingVertical: 7,
    paddingHorizontal: 14,
    width: "100%",
    borderWidth: 1,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 6,
  },
  highlight: {
    position: "absolute",
    top: 5,
    bottom: 5,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.13)",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 28,
  },
  label: {
    fontFamily: "SupremeLL-Medium",
    fontSize: 10,
    letterSpacing: 0.1,
    textAlign: "center",
  },
  scanWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scanCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.brand[600],
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.brand[700],
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 6,
  },
})

export default function TabsLayout() {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const tabBarH = Math.max(insets.bottom + 8, 20) + 58
  const { isPro, planLabel, credits, refetch } = useScanCredits()
  const isPlus = planLabel === "Plus"

  useEffect(() => { refetch() }, [])

  return (
    <PlanContext.Provider value={{ isPro, isPlus, planLabel, credits, refetch }}>
      <StatusBar style={theme.isDark ? "light" : "dark"} />
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          contentStyle: { paddingBottom: tabBarH },
        }}
      >
        <Tabs.Screen name="dashboard/index" />
        <Tabs.Screen name="receipts/index" />
        <Tabs.Screen name="scan/index" />
        <Tabs.Screen name="analytics/index" />
        <Tabs.Screen name="settings/index" />
        <Tabs.Screen name="receipts/[id]" options={{ href: null }} />
        <Tabs.Screen name="settings/preferences" options={{ href: null }} />
        <Tabs.Screen name="settings/categories" options={{ href: null }} />
        <Tabs.Screen name="settings/billing" options={{ href: null }} />
        <Tabs.Screen name="settings/work-profile" options={{ href: null }} />
      </Tabs>
    </PlanContext.Provider>
  )
}
