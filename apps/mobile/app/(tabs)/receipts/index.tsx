import { useRef, useState, useCallback, useMemo } from "react"
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, ScrollView, RefreshControl, Platform, ActionSheetIOS, Alert, ActivityIndicator } from "react-native"
import { useRouter, useFocusEffect } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import Svg, { Path, Circle } from "react-native-svg"
import { useAuth } from "@clerk/clerk-expo"
import { useReceipts } from "@/hooks/use-receipts"
import { useCategories } from "@/hooks/use-categories"
import { formatCurrency } from "@/lib/utils/currency"
import { Colors } from "@/constants/colors"
import { Spinner } from "@/components/Spinner"
import { usePlan } from "@/constants/plan"
import { Type } from "@/constants/typography"
import { useTheme } from "@/constants/theme"
import { useScrollTabBar } from "@/constants/tab-bar"
import { PRESET_CATEGORIES } from "@/constants/categories"

// Stable reference — defined outside component so it's never recreated
const PRESET_CATS = PRESET_CATEGORIES.map(p => ({
  id: p.slug, name: p.name, color: p.color, isTaxDeductible: false, isSystem: true as const,
}))

function ChevronRight({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export default function ReceiptsListScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { isLoaded, isSignedIn } = useAuth()
  const { data, loading, error, refetch } = useReceipts()
  const { categories: apiCategories, refetch: fetchCategories } = useCategories()
  const { onScroll, onScrollEndDrag, onMomentumScrollEnd } = useScrollTabBar()
  const { isPro, planLabel } = usePlan()
  const isPlus = planLabel === "Plus"
  const canSearch = isPro || isPlus
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [sortOrder, setSortOrder] = useState<"date_desc" | "date_asc" | "amount_desc" | "amount_asc">("date_desc")
  const chipsRef = useRef<ScrollView>(null)

  function pickSort() {
    const opts = ["Newest first", "Oldest first", "Price: High to low", "Price: Low to high", "Cancel"]
    const map: Record<number, typeof sortOrder> = { 0: "date_desc", 1: "date_asc", 2: "amount_desc", 3: "amount_asc" }
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: opts, cancelButtonIndex: 4, title: "Sort by" },
        i => { if (i < 4) setSortOrder(map[i]) },
      )
    } else {
      Alert.alert("Sort by", undefined, [
        ...opts.slice(0, 4).map((o, i) => ({ text: o, onPress: () => setSortOrder(map[i]) })),
        { text: "Cancel", style: "cancel" as const },
      ])
    }
  }

  // Fetch on every focus (covers initial mount + returning from scan/review/detail).
  // Guard with isSignedIn to avoid 401s on cold-start before the session is hydrated.
  useFocusEffect(useCallback(() => {
    chipsRef.current?.scrollTo({ x: 0, animated: false })
    if (!isLoaded || !isSignedIn) return
    refetch({ pageSize: 500 })
    fetchCategories()
  }, [isLoaded, isSignedIn]))

  // Stable reference — only recomputes when apiCategories actually changes
  const categories = useMemo(
    () => apiCategories.length > 0 ? apiCategories : PRESET_CATS,
    [apiCategories],
  )

  // Stable sorted array — only recomputes when data, sort, or canSearch changes
  const receipts = useMemo(() => {
    const raw = data?.receipts ?? []
    if (!canSearch) return raw
    return [...raw].sort((a, b) => {
      if (sortOrder === "date_desc") return (b.date ?? 0) - (a.date ?? 0)
      if (sortOrder === "date_asc") return (a.date ?? 0) - (b.date ?? 0)
      if (sortOrder === "amount_desc") return parseFloat(String(b.amount)) - parseFloat(String(a.amount))
      return parseFloat(String(a.amount)) - parseFloat(String(b.amount))
    })
  }, [data?.receipts, canSearch, sortOrder])

  const total = data?.total ?? 0
  const selectedCat = useMemo(
    () => categories.find(c => c.id === selectedCategory) ?? null,
    [categories, selectedCategory],
  )
  const sortLabel = sortOrder === "date_desc" ? "Newest" : sortOrder === "date_asc" ? "Oldest" : sortOrder === "amount_desc" ? "$ High" : "$ Low"

  function handleSearch(text: string) {
    setSearch(text)
    setSelectedCategory(null)
    refetch({ search: text || undefined, pageSize: 500 })
  }

  function handleCategory(categoryId: string | null) {
    setSelectedCategory(categoryId)
    refetch({ categoryId: categoryId ?? undefined, search: search || undefined, pageSize: 500 })
  }

  // Stable renderItem — uses ItemSeparatorComponent for borders so index isn't needed
  const renderItem = useCallback(({ item: r }: { item: typeof receipts[0] }) => {
    const isProcessing = r.status === "processing"
    return (
      <TouchableOpacity
        style={[styles.item, isProcessing && { opacity: 0.6 }]}
        onPress={() => {
          if (isProcessing) return
          router.push({
            pathname: `/(tabs)/receipts/${r.id}` as any,
            params: { data: JSON.stringify(r) },
          })
        }}
        activeOpacity={isProcessing ? 1 : 0.6}
      >
        <View style={styles.itemLeft}>
          <View style={styles.merchantRow}>
            <Text style={[styles.merchant, { color: theme.text.primary }]} numberOfLines={1}>
              {r.merchant}
            </Text>
            {isProcessing && (
              <View style={[styles.processingBadge, { backgroundColor: Colors.brand[600] + "20", borderColor: Colors.brand[600] + "40" }]}>
                <ActivityIndicator size="small" color={Colors.brand[600]} style={{ transform: [{ scale: 0.6 }] }} />
                <Text style={[styles.processingText, { color: Colors.brand[600] }]}>Saving…</Text>
              </View>
            )}
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.meta, { color: theme.text.muted }]}>
              {new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </Text>
            {!isProcessing && r.category && (
              <View style={[styles.catChip, { backgroundColor: r.category.color + "22" }]}>
                <View style={[styles.catDot, { backgroundColor: r.category.color }]} />
                <Text style={[styles.catName, { color: r.category.color }]}>{r.category.name}</Text>
              </View>
            )}
            {!isProcessing && r.isDeductible && (
              <Text style={styles.deductible}>✓ Deductible</Text>
            )}
          </View>
          {!isProcessing && r.notes ? (
            <Text style={[styles.notes, { color: theme.text.muted }]} numberOfLines={1}>{r.notes}</Text>
          ) : null}
        </View>

        <View style={styles.itemRight}>
          <Text style={[styles.amount, { color: isProcessing ? theme.text.muted : theme.text.primary }]}>
            {isProcessing ? "—" : formatCurrency(parseFloat(String(r.amount)), r.currency)}
          </Text>
        </View>

        {!isProcessing && <ChevronRight color={theme.icon} />}
      </TouchableOpacity>
    )
  }, [theme, router])

  const ItemSeparator = useCallback(
    () => <View style={[styles.separator, { backgroundColor: theme.border }]} />,
    [theme.border],
  )

  // Only show the full-screen spinner on initial load (no data yet).
  // While refetching (search/filter), keep showing the current list.
  const showInitialSpinner = data === null && loading && !error

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: theme.text.primary }]}>Receipts</Text>
          {total > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{total}</Text>
            </View>
          )}
        </View>
        {selectedCat && (
          <TouchableOpacity
            onPress={() => handleCategory(null)}
            style={[styles.clearFilter, { borderColor: selectedCat.color + "55", backgroundColor: selectedCat.color + "15" }]}
            activeOpacity={0.7}
          >
            <View style={[styles.clearFilterDot, { backgroundColor: selectedCat.color }]} />
            <Text style={[styles.clearFilterText, { color: selectedCat.color }]}>{selectedCat.name}</Text>
            <Text style={[styles.clearFilterX, { color: selectedCat.color }]}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search */}
      {canSearch ? (
        <View style={[styles.searchWrap, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
            <Circle cx="11" cy="11" r="7" stroke={theme.icon} strokeWidth="2" />
            <Path d="M20 20l-3-3" stroke={theme.icon} strokeWidth="2" strokeLinecap="round" />
          </Svg>
          <TextInput
            style={[styles.searchInput, { color: theme.text.primary }]}
            placeholder="Search receipts…"
            placeholderTextColor={theme.text.muted}
            value={search}
            onChangeText={handleSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={[styles.clearBtn, { color: theme.text.muted }]}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <TouchableOpacity
          style={[styles.searchWrap, { backgroundColor: Colors.brand[600] + "12", borderColor: Colors.brand[600] + "35" }]}
          activeOpacity={0.75}
          onPress={() => router.push("/(tabs)/settings/billing")}
        >
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
            <Circle cx="11" cy="11" r="7" stroke={Colors.brand[600]} strokeWidth="2" />
            <Path d="M20 20l-3-3" stroke={Colors.brand[600]} strokeWidth="2" strokeLinecap="round" />
          </Svg>
          <Text style={{ flex: 1, fontFamily: "SupremeLL-Bold", fontSize: 13, color: Colors.brand[600], paddingVertical: 11 }} numberOfLines={1}>Upgrade to Plus to search →</Text>
        </TouchableOpacity>
      )}

      {/* Category filter chips */}
      <ScrollView
        ref={chipsRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroll}
      >
        {/* All chip */}
        <TouchableOpacity
          style={[
            styles.chip,
            selectedCategory === null
              ? { backgroundColor: theme.dark, borderColor: theme.dark }
              : { backgroundColor: theme.card, borderColor: theme.border },
          ]}
          onPress={() => handleCategory(null)}
          activeOpacity={0.7}
        >
          <Text style={[styles.chipText, { color: selectedCategory === null ? theme.text.inverse : theme.text.muted }]}>
            All
          </Text>
        </TouchableOpacity>

        {/* Sort button — Plus/Pro only */}
        {canSearch && (
          <TouchableOpacity
            style={[styles.chip, { backgroundColor: theme.card, borderColor: theme.border, gap: 4 }]}
            onPress={pickSort}
            activeOpacity={0.7}
          >
            <Svg width={11} height={11} viewBox="0 0 24 24" fill="none">
              <Path d="M3 6h18M6 12h12M9 18h6" stroke={theme.text.muted} strokeWidth="2.2" strokeLinecap="round" />
            </Svg>
            <Text style={[styles.chipText, { color: theme.text.muted }]}>{sortLabel}</Text>
          </TouchableOpacity>
        )}

        {categories.map(cat => {
          const active = selectedCategory === cat.id
          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.chip,
                active
                  ? { backgroundColor: cat.color + "20", borderColor: cat.color }
                  : { backgroundColor: theme.card, borderColor: theme.border },
              ]}
              onPress={() => handleCategory(cat.id)}
              activeOpacity={0.7}
            >
              <View style={[styles.chipDot, { backgroundColor: cat.color, opacity: active ? 1 : 0.7 }]} />
              <Text style={[styles.chipText, { color: active ? cat.color : theme.text.secondary }]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {/* Error banner — shown when fetch failed, stays visible above the list */}
      {error && !loading && (
        <TouchableOpacity
          style={[styles.errorBanner, { backgroundColor: theme.card, borderColor: theme.border }]}
          onPress={() => refetch({ pageSize: 500 })}
          activeOpacity={0.75}
        >
          <Text style={[styles.errorText, { color: theme.text.muted }]} numberOfLines={2}>{error}</Text>
          <Text style={[styles.errorRetry, { color: Colors.brand[600] }]}>Retry</Text>
        </TouchableOpacity>
      )}

      {/* Receipt list — spinner only on first load, never on refetch */}
      {showInitialSpinner ? (
        <Spinner isPro={isPro} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={receipts}
          keyExtractor={r => r.id}
          renderItem={renderItem}
          ItemSeparatorComponent={ItemSeparator}
          contentContainerStyle={[
            styles.listWrap,
            receipts.length > 0 && { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true)
                await Promise.all([
                  refetch({ search: search || undefined, categoryId: selectedCategory ?? undefined, pageSize: 500 }),
                  fetchCategories(),
                ])
                setRefreshing(false)
              }}
              tintColor={theme.text.muted}
            />
          }
          onScroll={onScroll}
          onScrollEndDrag={onScrollEndDrag}
          onMomentumScrollEnd={onMomentumScrollEnd}
          scrollEventThrottle={16}
          ListFooterComponent={null}
          ListEmptyComponent={(
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                {search || selectedCategory ? "No results" : "No receipts yet"}
              </Text>
              <Text style={[styles.emptyBody, { color: theme.text.muted }]}>
                {search || selectedCategory
                  ? "Try a different search or filter"
                  : "Scan your first receipt to get started"}
              </Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 2 },
  title: { ...Type.pageTitle },
  countBadge: {
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 20,
    backgroundColor: Colors.brand[600],
  },
  countText: { fontSize: 11, fontFamily: "SupremeLL-Bold", color: "#fff" },
  clearFilter: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 10, borderWidth: 1,
  },
  clearFilterDot: { width: 7, height: 7, borderRadius: 3.5 },
  clearFilterText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },
  clearFilterX: { ...Type.meta, marginLeft: 2 },

  searchWrap: {
    marginHorizontal: 20, marginBottom: 14,
    flexDirection: "row", alignItems: "center", gap: 9,
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 13,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontFamily: "SupremeLL-Regular", fontSize: 15 },
  clearBtn: { ...Type.meta, paddingLeft: 4 },

  chipsScroll: { marginBottom: 12, flexGrow: 0, height: 38 },
  chips: {
    paddingHorizontal: 20,
    gap: 7,
    flexDirection: "row",
    alignItems: "center",
  },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 11, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1,
  },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  chipText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },

  errorBanner: {
    marginHorizontal: 20, marginBottom: 10,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: 12, borderRadius: 12, borderWidth: 1, gap: 10,
  },
  errorText: { flex: 1, fontSize: 13, fontFamily: "SupremeLL-Regular" },
  errorRetry: { fontSize: 13, fontFamily: "SupremeLL-Medium" },

  listWrap: { marginHorizontal: 20, borderRadius: 16, overflow: "hidden", marginBottom: 100 },
  separator: { height: 1 },
  item: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 9, gap: 8,
  },
  itemLeft: { flex: 1, marginRight: 4 },
  merchantRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  merchant: { fontFamily: "SupremeLL-Medium", fontSize: 14 },
  processingBadge: {
    flexDirection: "row", alignItems: "center", gap: 3,
    paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, borderWidth: 1,
  },
  processingText: { fontSize: 11, fontFamily: "SupremeLL-Medium" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3, flexWrap: "wrap" },
  meta: { ...Type.meta, fontSize: 12 },
  catChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  catDot: { width: 5, height: 5, borderRadius: 2.5 },
  catName: { fontSize: 11, fontFamily: "SupremeLL-Medium" },
  deductible: { fontSize: 11, fontFamily: "SupremeLL-Medium", color: Colors.brand[600] },
  notes: { ...Type.meta, fontSize: 11, marginTop: 3, fontStyle: "italic" },
  itemRight: { alignItems: "flex-end" },
  amount: { fontFamily: "SupremeLL-Medium", fontSize: 14 },

  empty: { paddingVertical: 60, alignItems: "center", paddingHorizontal: 24 },
  emptyTitle: { ...Type.label, marginBottom: 6 },
  emptyBody: { ...Type.body, textAlign: "center" },
})
