import { useEffect, useRef, useState } from "react"
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, Platform, ActionSheetIOS, Image, Modal,
  TextInput, Animated, KeyboardAvoidingView,
} from "react-native"
import * as Haptics from "expo-haptics"
import { useLocalSearchParams, useRouter } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import { useAuth } from "@clerk/clerk-expo"
import Svg, { Path } from "react-native-svg"
import { createApiClient } from "@/lib/api/client"
import { createReceiptApi } from "@/lib/api/receipts"
import type { ReceiptWithCategory } from "@pocketit/types"
import { formatCurrency } from "@/lib/utils/currency"
import { Colors } from "@/constants/colors"
import { useTheme } from "@/constants/theme"
import { usePlan } from "@/constants/plan"
import { useScrollTabBar } from "@/constants/tab-bar"
import { Spinner } from "@/components/Spinner"
import { Type } from "@/constants/typography"
import { useCategories } from "@/hooks/use-categories"
import { PRESET_CATEGORIES } from "@/constants/categories"

type CategoryOption = { id: string; name: string; color: string }

function buildCategoryList(
  apiCategories: Array<{ id: string; name: string; color: string; isTaxDeductible: boolean; isSystem: boolean }>,
): CategoryOption[] {
  if (apiCategories.length > 0) return apiCategories
  return PRESET_CATEGORIES.map(p => ({ id: p.slug, name: p.name, color: p.color }))
}

function ChevronDown({ color }: { color: string }) {
  return (
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
      <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export default function ReceiptDetailScreen() {
  const { id, data: rawData } = useLocalSearchParams<{ id: string; data?: string }>()
  const router = useRouter()
  const theme = useTheme()
  const { onScroll } = useScrollTabBar()
  const { isPro, planLabel } = usePlan()
  const { getToken } = useAuth()
  const { categories: apiCategories, refetch: fetchCategories } = useCategories()

  // Decode full receipt passed from list — instant display, no network call needed
  const preloaded: ReceiptWithCategory | null = rawData ? (() => { try { return JSON.parse(rawData) } catch { return null } })() : null

  const [receipt, setReceipt] = useState<ReceiptWithCategory | null>(preloaded)
  const [loading, setLoading] = useState(!preloaded)
  const [selectedCategory, setSelectedCategory] = useState<CategoryOption | null>(
    preloaded?.category ? { id: preloaded.category.id, name: preloaded.category.name, color: preloaded.category.color } : null
  )
  const [updatingCategory, setUpdatingCategory] = useState(false)
  const [imageModalVisible, setImageModalVisible] = useState(false)

  const [editing, setEditing] = useState(false)
  const [editMerchant, setEditMerchant] = useState(preloaded?.merchant ?? "")
  const [editAmount, setEditAmount] = useState(String(preloaded?.amount ?? ""))
  const [editNotes, setEditNotes] = useState(preloaded?.notes ?? "")
  const [editDate, setEditDate] = useState(
    preloaded?.date ? new Date(preloaded.date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : ""
  )
  const [editDeductible, setEditDeductible] = useState(preloaded?.isDeductible ?? false)
  const [imageAspect, setImageAspect] = useState<number | null>(null)
  const deleteAnim = useRef(new Animated.Value(1)).current
  const pulseAnim = useRef(new Animated.Value(0)).current
  const toggleAnim = useRef(new Animated.Value(preloaded?.isDeductible ? 1 : 0)).current
  const scrollRef = useRef<ScrollView>(null)

  const displayMerchant = receipt?.merchant ?? ""
  const displayAmount = parseFloat(String(receipt?.amount ?? 0))
  const displayCurrency = receipt?.currency ?? "CAD"
  const displayDate = receipt?.date ?? 0
  const displayImageUrl = receipt?.imageUrl ?? undefined

  function loadReceipt() {
    if (!id) return
    const client = createApiClient(getToken)
    const api = createReceiptApi(client)
    api.get(id).then(r => {
      setReceipt(r)
      setEditMerchant(r.merchant ?? "")
      setEditAmount(String(r.amount ?? ""))
      setEditNotes(r.notes ?? "")
      setEditDate(r.date ? new Date(r.date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "")
      setEditDeductible(r.isDeductible ?? false)
      toggleAnim.setValue(r.isDeductible ? 1 : 0)
      if (r.category) {
        setSelectedCategory({ id: r.category.id, name: r.category.name, color: r.category.color })
      }
    }).finally(() => setLoading(false))
  }

  useEffect(() => {
    const next: ReceiptWithCategory | null = rawData ? (() => { try { return JSON.parse(rawData) } catch { return null } })() : null
    setReceipt(next)
    setLoading(!next)
    setEditing(false)
    setImageAspect(null)
    setEditMerchant(next?.merchant ?? "")
    setEditAmount(String(next?.amount ?? ""))
    setEditNotes(next?.notes ?? "")
    setEditDate(next?.date ? new Date(next.date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "")
    setEditDeductible(next?.isDeductible ?? false)
    toggleAnim.setValue(next?.isDeductible ? 1 : 0)
    setSelectedCategory(next?.category ? { id: next.category.id, name: next.category.name, color: next.category.color } : null)
    fetchCategories()
    // Only hit the network if we don't have preloaded data
    if (!next) loadReceipt()
  }, [id])

  useEffect(() => {
    if (editing) {
      const loop = Animated.loop(Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1100, useNativeDriver: false }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 1100, useNativeDriver: false }),
      ]))
      loop.start()
      return () => loop.stop()
    } else {
      pulseAnim.setValue(0)
    }
  }, [editing])

  const allCategories = buildCategoryList(apiCategories)

  function pickCategory() {
    const options = ["No Category", ...allCategories.map(c => c.name)]
    const currentIndex = selectedCategory
      ? allCategories.findIndex(c => c.id === selectedCategory.id) + 1
      : 0

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...options, "Cancel"], cancelButtonIndex: options.length, title: "Category" },
        async i => {
          if (i >= options.length) return
          await applyCategory(i === 0 ? null : allCategories[i - 1])
        },
      )
    } else {
      Alert.alert("Category", undefined, [
        ...options.map((opt, i) => ({
          text: i === currentIndex ? `✓  ${opt}` : opt,
          onPress: async () => applyCategory(i === 0 ? null : allCategories[i - 1]),
        })),
        { text: "Cancel", style: "cancel" as const },
      ])
    }
  }

  async function applyCategory(chosen: CategoryOption | null) {
    Haptics.selectionAsync()
    const previous = selectedCategory
    setSelectedCategory(chosen)
    if (!id) return
    setUpdatingCategory(true)
    try {
      const client = createApiClient(getToken)
      const api = createReceiptApi(client)
      await api.update(id, { categoryId: chosen?.id ?? null } as any)
    } catch {
      setSelectedCategory(previous)
      Alert.alert("Error", "Failed to update category")
    } finally {
      setUpdatingCategory(false)
    }
  }

  function cancelEdit() {
    setEditing(false)
    setEditMerchant(receipt?.merchant ?? "")
    setEditAmount(String(receipt?.amount ?? ""))
    setEditNotes(receipt?.notes ?? "")
    setEditDate(receipt?.date ? new Date(receipt.date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "")
    setEditDeductible(receipt?.isDeductible ?? false)
    toggleAnim.setValue(receipt?.isDeductible ? 1 : 0)
  }

  async function handleSave() {
    if (!id) return
    try {
      const client = createApiClient(getToken)
      const api = createReceiptApi(client)
      await api.update(id, {
        merchant: editMerchant,
        amount: parseFloat(editAmount),
        notes: editNotes || undefined,
        date: editDate ? new Date(editDate).getTime() : undefined,
        isDeductible: editDeductible,
      } as any)
      setEditing(false)
      setLoading(true)
      loadReceipt()
    } catch {
      Alert.alert("Error", "Failed to save changes")
    }
  }

  async function handleDelete() {
    Alert.alert("Delete Receipt", "Are you sure?", [
      { text: "Cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
          Animated.parallel([
            Animated.timing(deleteAnim, { toValue: 0, duration: 260, useNativeDriver: true }),
          ]).start(async () => {
            const client = createApiClient(getToken)
            const api = createReceiptApi(client)
            await api.delete(id!)
            router.replace("/(tabs)/receipts")
          })
        },
      },
    ])
  }

  if (loading) return <Spinner isPro={isPro} style={{ flex: 1 }} />
  if (!receipt) return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.bg }}>
      <Text style={{ color: theme.text.primary }}>Not found</Text>
    </View>
  )

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <Animated.View style={{ flex: 1, opacity: deleteAnim, transform: [{ scale: deleteAnim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={20}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.inner} onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled">

        {/* Header row */}
        <View style={styles.headerRow}>
          {editing ? (
            <TouchableOpacity onPress={cancelEdit} style={styles.back}>
              <Text style={[styles.backText, { color: theme.text.muted }]}>Cancel</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => router.replace("/(tabs)/receipts")} style={[styles.back, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={{ marginTop: 1 }}>
                <Path d="M15 18l-6-6 6-6" stroke={theme.text.primary} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <Text style={[styles.backText, { color: theme.text.primary }]}>Receipts</Text>
            </TouchableOpacity>
          )}
        </View>

        {displayImageUrl && (
          <>
            <TouchableOpacity
              onPress={() => setImageModalVisible(true)}
              activeOpacity={0.9}
              style={styles.imageCard}
            >
              <Image
                source={{ uri: displayImageUrl }}
                style={[styles.receiptImage, imageAspect ? { aspectRatio: imageAspect } : {}]}
                resizeMode="contain"
                onLoad={e => {
                  const { width, height } = e.nativeEvent.source
                  if (width && height) setImageAspect(width / height)
                }}
              />
              <View style={styles.imageHint}>
                <Text style={styles.imageHintText}>Tap to view full receipt</Text>
              </View>
            </TouchableOpacity>

            <Modal
              visible={imageModalVisible}
              transparent
              animationType="fade"
              onRequestClose={() => setImageModalVisible(false)}
              statusBarTranslucent
            >
              <SafeAreaView style={styles.modalOverlay} edges={["top", "bottom"]}>
                <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
                  <TouchableOpacity
                    style={styles.modalClose}
                    onPress={() => setImageModalVisible(false)}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Text style={[styles.modalCloseText, { color: theme.text.muted }]}>✕</Text>
                  </TouchableOpacity>
                  <ScrollView
                    maximumZoomScale={4}
                    minimumZoomScale={1}
                    showsHorizontalScrollIndicator={false}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.modalScroll}
                    bouncesZoom
                  >
                    <Image
                      source={{ uri: displayImageUrl }}
                      style={styles.modalImage}
                      resizeMode="contain"
                    />
                  </ScrollView>
                </View>
              </SafeAreaView>
            </Modal>
          </>
        )}

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            {editing ? (
              <Animated.View style={[styles.pulseField, { flex: 1, marginRight: 8, backgroundColor: pulseAnim.interpolate({ inputRange: [0,1], outputRange: ["rgba(120,120,120,0)", "rgba(120,120,120,0.08)"] }) }]}>
                <TextInput style={[styles.merchant, { color: theme.text.primary, paddingVertical: 2 }]}
                  value={editMerchant} onChangeText={setEditMerchant} placeholder="Merchant" placeholderTextColor={theme.text.muted} />
              </Animated.View>
            ) : (
              <Text style={[styles.merchant, { color: theme.text.primary }]}>{displayMerchant}</Text>
            )}
            {editing ? (
              <Animated.View style={[styles.pulseField, { backgroundColor: pulseAnim.interpolate({ inputRange: [0,1], outputRange: ["rgba(120,120,120,0)", "rgba(120,120,120,0.08)"] }) }]}>
                <TextInput style={[styles.amount, { color: theme.text.primary, textAlign: "right", paddingVertical: 2 }]}
                  value={editAmount} onChangeText={setEditAmount} keyboardType="numeric" placeholder="0.00" placeholderTextColor={theme.text.muted} />
              </Animated.View>
            ) : (
              <Text style={[styles.amount, { color: theme.text.primary }]}>{formatCurrency(displayAmount, displayCurrency)}</Text>
            )}
          </View>

          {editing ? (
            <Animated.View style={[styles.pulseField, { alignSelf: "flex-start", marginBottom: 12, backgroundColor: pulseAnim.interpolate({ inputRange: [0,1], outputRange: ["rgba(120,120,120,0)", "rgba(120,120,120,0.08)"] }) }]}>
              <TextInput style={[styles.date, { color: theme.text.muted, marginBottom: 0, paddingVertical: 2 }]}
                value={editDate} onChangeText={setEditDate}
                placeholder="e.g. March 22, 2026" placeholderTextColor={theme.text.muted} />
            </Animated.View>
          ) : (
            <Text style={[styles.date, { color: theme.text.muted }]}>
              {displayDate ? new Date(displayDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "—"}
            </Text>
          )}

          {editing ? (
            <TouchableOpacity onPress={() => {
              const next = !editDeductible
              setEditDeductible(next)
              Animated.spring(toggleAnim, { toValue: next ? 1 : 0, useNativeDriver: true, speed: 24, bounciness: 0 }).start()
              Haptics.selectionAsync()
            }} activeOpacity={0.8} style={styles.deductibleRow}>
              <Text style={[styles.deductibleLabel, { color: theme.text.primary }]}>Tax Deductible</Text>
              <Animated.View style={[styles.toggleTrack, { backgroundColor: toggleAnim.interpolate({ inputRange: [0,1], outputRange: [theme.border, Colors.brand[600]] }) }]}>
                <Animated.View style={[styles.toggleThumb, { transform: [{ translateX: toggleAnim.interpolate({ inputRange: [0,1], outputRange: [2, 22] }) }] }]} />
              </Animated.View>
            </TouchableOpacity>
          ) : receipt?.isDeductible ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>✓ Tax Deductible</Text>
            </View>
          ) : null}

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.meta}>
            <View style={[styles.metaRow, { alignItems: "center" }]}>
              <Text style={[styles.metaLabel, { color: theme.text.muted }]}>Category</Text>
              <TouchableOpacity onPress={pickCategory} activeOpacity={0.7} disabled={updatingCategory}
                style={[styles.categoryBtn, selectedCategory
                  ? { backgroundColor: selectedCategory.color + "20", borderColor: selectedCategory.color + "55" }
                  : { backgroundColor: theme.bgSecondary ?? theme.card, borderColor: theme.border }]}>
                {selectedCategory && <View style={[styles.categoryDot, { backgroundColor: selectedCategory.color }]} />}
                <Text style={[styles.categoryBtnText, { color: selectedCategory ? selectedCategory.color : theme.text.muted }]}>
                  {updatingCategory ? "Saving…" : (selectedCategory?.name ?? "None")}
                </Text>
                <ChevronDown color={selectedCategory ? selectedCategory.color : theme.text.muted} />
              </TouchableOpacity>
            </View>
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: theme.text.muted }]}>Tax Year</Text>
              <Text style={[styles.metaValue, { color: theme.text.primary }]}>{receipt?.taxYear ?? "—"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: theme.text.muted }]}>Notes</Text>
              {editing ? (
                <Animated.View style={[styles.pulseField, { flex: 1, backgroundColor: pulseAnim.interpolate({ inputRange: [0,1], outputRange: ["rgba(120,120,120,0)", "rgba(120,120,120,0.08)"] }) }]}>
                  <TextInput style={[styles.metaValue, { color: theme.text.primary, textAlign: "right", flexShrink: 1 }]}
                    value={editNotes} onChangeText={setEditNotes} placeholder="Add a note…"
                    placeholderTextColor={theme.text.muted} multiline
                    onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150)} />
                </Animated.View>
              ) : (
                <Text style={[styles.metaValue, { color: theme.text.primary }]}>{receipt?.notes ?? "—"}</Text>
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.editReceiptBtn, { backgroundColor: editing ? Colors.brand[600] : theme.card, borderColor: editing ? Colors.brand[600] : theme.border }]}
          onPress={editing ? handleSave : () => setEditing(true)}
        >
          <Text style={[styles.editReceiptText, { color: editing ? "#fff" : theme.text.primary }]}>
            {editing ? "Save Changes" : "Edit Receipt"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.deleteBtn, editing && { borderColor: theme.border }]} onPress={editing ? cancelEdit : handleDelete}>
          <Text style={[styles.deleteText, editing && { color: theme.text.muted }]}>
            {editing ? "Cancel" : "Delete Receipt"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
      </Animated.View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { padding: 16, paddingBottom: 100 },

  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  back: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingLeft: 8, paddingRight: 14, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1,
  },
  backText: { fontFamily: "SupremeLL-Medium", fontSize: 14 },
  editBtn: {},
  editBtnText: { ...Type.label },

  card: { borderRadius: 20, padding: 20, borderWidth: 1 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  merchant: { ...Type.heading, flex: 1, marginRight: 8 },
  amount: { fontSize: 22, fontFamily: "SupremeLL-Bold" },


  date: { fontSize: 15, fontFamily: "SupremeLL-Regular", marginBottom: 12 },
  pulseField: { borderRadius: 8 },
  deductibleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  deductibleLabel: { fontFamily: "SupremeLL-Medium", fontSize: 14 },
  toggleTrack: { width: 46, height: 26, borderRadius: 13, justifyContent: "center" },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  badge: {
    backgroundColor: Colors.brand[50], borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4,
    alignSelf: "flex-start", marginBottom: 12,
  },
  badgeText: { color: Colors.brand[600], fontSize: 12, fontFamily: "SupremeLL-Medium" },
  divider: { height: 1, marginBottom: 16 },
  meta: { gap: 12 },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  metaLabel: { ...Type.meta },
  metaValue: { ...Type.body, fontFamily: "SupremeLL-Medium" },

  categoryBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 10, borderWidth: 1,
  },
  categoryDot: { width: 8, height: 8, borderRadius: 4 },
  categoryBtnText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },

  imageCard: {
    borderRadius: 16, overflow: "hidden", marginBottom: 16,
    alignSelf: "center", width: "72%",
  },
  receiptImage: { width: "100%", height: undefined },
  imageHint: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
    paddingVertical: 6, alignItems: "center",
  },
  imageHintText: { color: "#fff", fontSize: 12, fontFamily: "SupremeLL-Medium" },

  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center", paddingHorizontal: 16, paddingVertical: 12,
  },
  modalBox: {
    borderRadius: 20, overflow: "hidden",
    maxHeight: "90%",
  },
  modalClose: {
    position: "absolute", top: 12, right: 12, zIndex: 10,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  modalCloseText: { fontSize: 14, fontFamily: "SupremeLL-Medium" },
  modalScroll: { alignItems: "center" },
  modalImage: { width: "100%", aspectRatio: 0.55 },

  editReceiptBtn: {
    marginTop: 20, borderWidth: 1,
    borderRadius: 14, paddingVertical: 14, alignItems: "center",
  },
  editReceiptText: { fontFamily: "SupremeLL-Medium", fontSize: 15 },
  deleteBtn: {
    marginTop: 10, borderWidth: 1, borderColor: "#fca5a5",
    borderRadius: 14, paddingVertical: 14, alignItems: "center",
  },
  deleteText: { color: Colors.error, ...Type.label },
})
