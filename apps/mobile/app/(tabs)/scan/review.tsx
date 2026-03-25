import { useState, useEffect, useRef, useMemo } from "react"
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Animated, Image, KeyboardAvoidingView,
  Platform, ActionSheetIOS, Modal, StatusBar, PanResponder, Dimensions,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useAuth } from "@clerk/clerk-expo"
import * as ImageManipulator from "expo-image-manipulator"
import Svg, { Path } from "react-native-svg"
import { createApiClient } from "@/lib/api/client"
import { createReceiptApi } from "@/lib/api/receipts"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"
import { useTheme } from "@/constants/theme"
import { useCategories } from "@/hooks/use-categories"
import { PRESET_CATEGORIES } from "@/constants/categories"
import { useScrollTabBar } from "@/constants/tab-bar"
import { usePreferences, CURRENCIES } from "@/constants/preferences"
import * as Haptics from "expo-haptics"
import * as FileSystem from "expo-file-system/legacy"

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"

const { width: SCREEN_W } = Dimensions.get("window")
const HANDLE_SIZE = 36
const MIN_CROP = 80
const BOTTOM_RESERVE = 100  // keep handles above the Cancel/Crop button bar

// ─── Crop Modal ──────────────────────────────────────────────────────────────

function CropModal({
  uri, visible, onClose, onCropped,
}: {
  uri: string; visible: boolean; onClose: () => void; onCropped: (newUri: string) => void
}) {
  const [naturalSize, setNaturalSize] = useState({ w: 1, h: 1 })
  const [containerH, setContainerH] = useState(Dimensions.get("window").height)
  const [applying, setApplying] = useState(false)
  const [crop, setCrop] = useState({ tlX: 0, tlY: 0, brX: 0, brY: 0 })

  const cropRef = useRef(crop)
  const displayRectRef = useRef({ x: 0, y: 0, w: 1, h: 1 })
  const containerHRef = useRef(containerH)

  const displayRect = useMemo(() => {
    const cAspect = SCREEN_W / containerH
    const iAspect = naturalSize.w / naturalSize.h
    let dw: number, dh: number, dx: number, dy: number
    if (iAspect > cAspect) {
      dw = SCREEN_W; dh = SCREEN_W / iAspect; dx = 0; dy = (containerH - dh) / 2
    } else {
      dh = containerH; dw = containerH * iAspect; dx = (SCREEN_W - dw) / 2; dy = 0
    }
    return { x: dx, y: dy, w: dw, h: dh }
  }, [naturalSize, containerH])

  useEffect(() => { displayRectRef.current = displayRect }, [displayRect])
  useEffect(() => { containerHRef.current = containerH }, [containerH])

  useEffect(() => {
    if (!uri) return
    Image.getSize(uri, (w, h) => setNaturalSize({ w, h }), () => {})
  }, [uri])

  useEffect(() => {
    if (displayRect.w < 2) return
    const pad = 0.06
    const next = {
      tlX: displayRect.x + displayRect.w * pad,
      tlY: displayRect.y + displayRect.h * pad,
      brX: displayRect.x + displayRect.w * (1 - pad),
      brY: Math.min(displayRect.y + displayRect.h * (1 - pad), containerH - BOTTOM_RESERVE),
    }
    cropRef.current = next
    setCrop(next)
  }, [displayRect, containerH])

  function clamp(v: number, lo: number, hi: number) { return Math.min(Math.max(v, lo), hi) }

  function moveCrop(patch: Partial<typeof crop>) {
    const next = { ...cropRef.current, ...patch }
    cropRef.current = next
    setCrop({ ...next })
  }

  const tlPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gs) => {
      const d = displayRectRef.current; const { brX, brY } = cropRef.current
      moveCrop({ tlX: clamp(gs.moveX, d.x, brX - MIN_CROP), tlY: clamp(gs.moveY, d.y, brY - MIN_CROP) })
    },
  })).current

  const trPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gs) => {
      const d = displayRectRef.current; const { tlX, brY } = cropRef.current
      moveCrop({ brX: clamp(gs.moveX, tlX + MIN_CROP, d.x + d.w), tlY: clamp(gs.moveY, d.y, brY - MIN_CROP) })
    },
  })).current

  const blPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gs) => {
      const d = displayRectRef.current; const { brX, tlY } = cropRef.current
      const maxBrY = Math.min(d.y + d.h, containerHRef.current - BOTTOM_RESERVE)
      moveCrop({ tlX: clamp(gs.moveX, d.x, brX - MIN_CROP), brY: clamp(gs.moveY, tlY + MIN_CROP, maxBrY) })
    },
  })).current

  const brPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gs) => {
      const d = displayRectRef.current; const { tlX, tlY } = cropRef.current
      const maxBrY = Math.min(d.y + d.h, containerHRef.current - BOTTOM_RESERVE)
      moveCrop({ brX: clamp(gs.moveX, tlX + MIN_CROP, d.x + d.w), brY: clamp(gs.moveY, tlY + MIN_CROP, maxBrY) })
    },
  })).current

  async function handleApply() {
    setApplying(true)
    try {
      const d = displayRectRef.current
      const scaleX = naturalSize.w / d.w
      const scaleY = naturalSize.h / d.h
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [{
          crop: {
            originX: Math.round((crop.tlX - d.x) * scaleX),
            originY: Math.round((crop.tlY - d.y) * scaleY),
            width:   Math.round((crop.brX - crop.tlX) * scaleX),
            height:  Math.round((crop.brY - crop.tlY) * scaleY),
          },
        }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG },
      )
      onCropped(result.uri)
    } catch {
      Alert.alert("Crop failed", "Please try again.")
    } finally {
      setApplying(false)
    }
  }

  const { tlX, tlY, brX, brY } = crop
  const cW = brX - tlX
  const cH = brY - tlY
  const hs = HANDLE_SIZE / 2

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <StatusBar hidden />
      <View
        style={{ flex: 1, backgroundColor: "#000" }}
        onLayout={e => setContainerH(e.nativeEvent.layout.height)}
      >
        <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="contain" />

        {/* Dim outside crop */}
        <View style={{ position: "absolute", top: 0,  left: 0, right: 0, height: tlY, backgroundColor: "rgba(0,0,0,0.6)" }} />
        <View style={{ position: "absolute", top: brY, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.6)" }} />
        <View style={{ position: "absolute", top: tlY, left: 0, width: tlX, height: cH, backgroundColor: "rgba(0,0,0,0.6)" }} />
        <View style={{ position: "absolute", top: tlY, left: brX, right: 0, height: cH, backgroundColor: "rgba(0,0,0,0.6)" }} />

        {/* Crop border */}
        <View style={{ position: "absolute", top: tlY, left: tlX, width: cW, height: cH, borderWidth: 1.5, borderColor: "#fff" }} pointerEvents="none" />

        {/* Grid lines (rule of thirds) */}
        <View style={{ position: "absolute", top: tlY + cH / 3,       left: tlX, width: cW, height: 0.5, backgroundColor: "rgba(255,255,255,0.3)" }} pointerEvents="none" />
        <View style={{ position: "absolute", top: tlY + (cH * 2) / 3, left: tlX, width: cW, height: 0.5, backgroundColor: "rgba(255,255,255,0.3)" }} pointerEvents="none" />
        <View style={{ position: "absolute", top: tlY, left: tlX + cW / 3,       width: 0.5, height: cH, backgroundColor: "rgba(255,255,255,0.3)" }} pointerEvents="none" />
        <View style={{ position: "absolute", top: tlY, left: tlX + (cW * 2) / 3, width: 0.5, height: cH, backgroundColor: "rgba(255,255,255,0.3)" }} pointerEvents="none" />

        {/* TL handle */}
        <View {...tlPan.panHandlers} style={[cs.handle, { top: tlY - hs, left: tlX - hs }]}>
          <View style={[cs.hH, { width: 22, top: hs - 1.5, left: hs }]} />
          <View style={[cs.hV, { height: 22, top: hs, left: hs }]} />
        </View>

        {/* TR handle */}
        <View {...trPan.panHandlers} style={[cs.handle, { top: tlY - hs, left: brX - hs }]}>
          <View style={[cs.hH, { width: 22, top: hs - 1.5, right: hs }]} />
          <View style={[cs.hV, { height: 22, top: hs, right: hs }]} />
        </View>

        {/* BL handle */}
        <View {...blPan.panHandlers} style={[cs.handle, { top: brY - hs, left: tlX - hs }]}>
          <View style={[cs.hH, { width: 22, bottom: hs - 1.5, left: hs }]} />
          <View style={[cs.hV, { height: 22, bottom: hs, left: hs }]} />
        </View>

        {/* BR handle */}
        <View {...brPan.panHandlers} style={[cs.handle, { top: brY - hs, left: brX - hs }]}>
          <View style={[cs.hH, { width: 22, bottom: hs - 1.5, right: hs }]} />
          <View style={[cs.hV, { height: 22, bottom: hs, right: hs }]} />
        </View>

        {/* Bottom bar */}
        <SafeAreaView style={cs.cropBar} edges={["bottom"]}>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={cs.cropCancel}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleApply} disabled={applying} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={[cs.cropApply, applying && { color: "#aaa" }]}>
              {applying ? "Cropping…" : "Crop"}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  )
}

const cs = StyleSheet.create({
  handle: { position: "absolute", width: HANDLE_SIZE, height: HANDLE_SIZE },
  hH: { position: "absolute", height: 3, backgroundColor: "#fff", borderRadius: 2 },
  hV: { position: "absolute", width: 3, backgroundColor: "#fff", borderRadius: 2 },
  cropBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", justifyContent: "space-between",
    paddingHorizontal: 36, paddingVertical: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  cropCancel: { color: "#fff", fontSize: 16, fontFamily: "SupremeLL-Regular" },
  cropApply:  { color: "#fff", fontSize: 16, fontFamily: "SupremeLL-Medium" },
})

// ─── Review Screen ───────────────────────────────────────────────────────────

export default function ReviewScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { getToken } = useAuth()
  const { prefs } = usePreferences()
  const params = useLocalSearchParams<{
    merchant: string; amount: string; date: string; currency: string
    imageKey: string; imageUrl: string; localUri: string
    notes: string; suggestedCategory: string; isDeductible: string
    /** ID of the processing stub created during scan — PATCH it on save, DELETE on cancel */
    processingId: string
  }>()

  const [merchant, setMerchant] = useState(params.merchant ?? "")
  const [amount, setAmount]     = useState(params.amount ?? "")
  const [date, setDate]         = useState(params.date ?? "")
  const [notes, setNotes]       = useState("")
  const [isDeductible, setIsDeductible] = useState(params.isDeductible === "true")
  const toggleAnim = useRef(new Animated.Value(params.isDeductible === "true" ? 1 : 0)).current
  function handleToggle() {
    Haptics.selectionAsync()
    setIsDeductible(v => {
      const next = !v
      Animated.spring(toggleAnim, { toValue: next ? 1 : 0, useNativeDriver: true, speed: 24, bounciness: 0 }).start()
      return next
    })
  }
  const [categoryId, setCategoryId]     = useState<string | null>(null)
  const [saving, setSaving]             = useState(false)
  const [cropModalVisible, setCropModalVisible] = useState(false)
  const [localUri, setLocalUri] = useState(params.localUri || params.imageUrl || null)
  const [imageAspect, setImageAspect] = useState<number | null>(null)
  const originalUri = params.localUri || params.imageUrl || null
  const isCropped = localUri !== originalUri

  const currency = prefs.currency
  // Use plain $ for CAD/USD/AUD/SGD, otherwise use the actual symbol
  const rawSymbol = CURRENCIES.find(c => c.value === currency)?.symbol ?? "$"
  const currencySymbol = ["CAD", "USD", "AUD", "SGD", "MXN"].includes(currency) ? "$" : rawSymbol

  const { categories: apiCategories, refetch: fetchCategories } = useCategories()
  const { onScroll } = useScrollTabBar()
  const scrollRef = useRef<ScrollView>(null)

  useEffect(() => { fetchCategories() }, [])

  useEffect(() => {
    if (!params.suggestedCategory) return
    const allCats = apiCategories.length > 0 ? apiCategories
      : PRESET_CATEGORIES.map(p => ({ id: p.slug, name: p.name, color: p.color, isTaxDeductible: false, isSystem: true }))
    const match = allCats.find(c =>
      c.id === params.suggestedCategory ||
      c.name.toLowerCase().includes(params.suggestedCategory!.toLowerCase())
    )
    if (match) setCategoryId(match.id)
  }, [apiCategories, params.suggestedCategory])

  const allCategories = apiCategories.length > 0
    ? apiCategories
    : PRESET_CATEGORIES.map(p => ({ id: p.slug, name: p.name, color: p.color, isTaxDeductible: false, isSystem: true }))

  const selectedCategory = allCategories.find(c => c.id === categoryId) ?? null

  function pickCategory() {
    const options = ["No Category", ...allCategories.map(c => c.name)]
    const currentIndex = categoryId ? allCategories.findIndex(c => c.id === categoryId) + 1 : 0
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...options, "Cancel"], cancelButtonIndex: options.length, title: "Category" },
        i => { if (i < options.length) setCategoryId(i === 0 ? null : allCategories[i - 1].id) },
      )
    } else {
      Alert.alert("Category", undefined, [
        ...options.map((opt, i) => ({
          text: i === currentIndex ? `✓  ${opt}` : opt,
          onPress: () => setCategoryId(i === 0 ? null : allCategories[i - 1].id),
        })),
        { text: "Cancel", style: "cancel" as const },
      ])
    }
  }

  async function handleSave() {
    if (!merchant.trim()) { Alert.alert("Missing info", "Please enter a merchant name."); return }
    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) { Alert.alert("Missing info", "Please enter a valid amount."); return }

    const isRealCategory = apiCategories.some(c => c.id === categoryId)
    const resolvedCategoryId = (categoryId && isRealCategory) ? categoryId : undefined

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setSaving(true)
    try {
      const token = await getToken()
      const authHeader = token ? `Bearer ${token}` : ""

      // If user cropped the image, upload the cropped version to Supabase
      let finalImageKey = params.imageKey || undefined
      let finalImageUrl = params.imageUrl || undefined
      if (isCropped && localUri) {
        try {
          const uploadUrlRes = await fetch(`${API_BASE_URL}/api/receipts/upload-url`, {
            method: "POST",
            headers: { Authorization: authHeader, "Content-Type": "application/json" },
            body: JSON.stringify({ mimeType: "image/jpeg" }),
          })
          if (uploadUrlRes.ok) {
            const data = await uploadUrlRes.json()
            await FileSystem.uploadAsync(data.uploadUrl, localUri, {
              httpMethod: "PUT",
              headers: { "Content-Type": "image/jpeg" },
              uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
            })
            finalImageKey = data.objectKey
            finalImageUrl = data.imageUrl
          }
        } catch {}
      }

      const client = createApiClient(getToken)
      const api = createReceiptApi(client)
      const receiptPayload = {
        merchant: merchant.trim(),
        amount: parsedAmount,
        currency,
        date: new Date(date).getTime() || Date.now(),
        notes: notes.trim() || undefined,
        isDeductible,
        categoryId: resolvedCategoryId,
        taxYear: new Date().getFullYear(),
        imageKey: finalImageKey,
        imageUrl: finalImageUrl,
        status: "ready" as const,
      } as any

      if (params.processingId) {
        // Update the processing stub to "ready" with the confirmed data
        await api.update(params.processingId, receiptPayload)
      } else {
        await api.create(receiptPayload)
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      router.replace("/(tabs)/receipts")
    } catch (e: any) {
      Alert.alert("Save failed", e?.message ?? "Something went wrong. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={async () => {
                if (params.processingId) {
                  // Clean up the stub so it doesn't linger in the list
                  try {
                    const token = await getToken()
                    await fetch(`${API_BASE_URL}/api/receipts/${params.processingId}`, {
                      method: "DELETE",
                      headers: { Authorization: token ? `Bearer ${token}` : "", "Bypass-Tunnel-Reminder": "true" },
                    })
                  } catch {}
                }
                router.back()
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={[styles.cancel, { color: theme.text.muted }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.title, { color: theme.text.primary }]}>Review Receipt</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Image preview */}
          {localUri ? (
            <>
              <TouchableOpacity
                onPress={() => setCropModalVisible(true)}
                activeOpacity={0.9}
                style={[styles.imageWrap, { borderColor: theme.border, aspectRatio: imageAspect ?? 0.6 }]}
              >
                <Image
                  source={{ uri: localUri }}
                  style={styles.image}
                  resizeMode="contain"
                  onLoad={e => {
                    const { width, height } = e.nativeEvent.source
                    if (width && height) setImageAspect(width / height)
                  }}
                />
                <View style={styles.imageHint}>
                  <Text style={styles.imageHintText}>Tap to crop</Text>
                </View>
                {/* Retake */}
                <TouchableOpacity
                  style={[styles.imageCornerBtn, { right: 10 }]}
                  onPress={() => router.back()}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.imageCornerBtnText}>Retake</Text>
                </TouchableOpacity>
                {/* Revert (only shown after cropping) */}
                {isCropped && (
                  <TouchableOpacity
                    style={[styles.imageCornerBtn, { left: 10 }]}
                    onPress={() => setLocalUri(originalUri)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={styles.imageCornerBtnText}>Revert</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>

              <CropModal
                uri={localUri!}
                visible={cropModalVisible}
                onClose={() => setCropModalVisible(false)}
                onCropped={newUri => {
                  setLocalUri(newUri)
                  setCropModalVisible(false)
                }}
              />
            </>
          ) : null}

          {/* Receipt details */}
          <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>

            <Field label="Merchant" theme={theme}>
              <TextInput
                style={[styles.input, { color: theme.text.primary }]}
                value={merchant}
                onChangeText={setMerchant}
                placeholder="e.g. Starbucks"
                placeholderTextColor={theme.text.muted}
                returnKeyType="next"
              />
            </Field>

            <Field label="Amount" theme={theme}>
              <View style={styles.amountCol}>
                <View style={styles.amountValueRow}>
                  <Text style={[styles.currencySymbol, { color: theme.text.primary }]}>{currencySymbol}</Text>
                  <TextInput
                    style={[styles.amountInput, { color: theme.text.primary }]}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={theme.text.muted}
                  />
                </View>
                <View style={[styles.currencyBadge, { backgroundColor: theme.bgSecondary ?? theme.card, borderColor: theme.border }]}>
                  <Text style={[styles.currencyBadgeText, { color: theme.text.muted }]}>{currency}</Text>
                </View>
              </View>
            </Field>

            <Field label="Date" theme={theme}>
              <TextInput
                style={[styles.input, { color: theme.text.primary }]}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.text.muted}
              />
            </Field>

            <Field label="Category" theme={theme}>
              <TouchableOpacity onPress={pickCategory} activeOpacity={0.7} style={styles.categoryField}>
                {selectedCategory && (
                  <View style={[styles.categoryDot, { backgroundColor: selectedCategory.color }]} />
                )}
                <Text style={[
                  styles.categoryFieldText,
                  { color: selectedCategory ? selectedCategory.color : theme.text.muted },
                ]}>
                  {selectedCategory?.name ?? "None"}
                </Text>
                <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M6 9l6 6 6-6"
                    stroke={selectedCategory ? selectedCategory.color : theme.icon}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </TouchableOpacity>
            </Field>

            <Field label="Notes" theme={theme} last>
              <TextInput
                style={[styles.input, styles.notesInput, { color: theme.text.primary }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Business lunch with client"
                placeholderTextColor={theme.text.muted}
                multiline
                numberOfLines={2}
                returnKeyType="done"
                blurOnSubmit
                onFocus={() => {
                  setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150)
                }}
              />
            </Field>

          </View>

          {/* Deductible toggle */}
          <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.toggleRow}>
              <View>
                <Text style={[styles.toggleLabel, { color: theme.text.primary }]}>Tax Deductible</Text>
                <Text style={[styles.toggleSub, { color: theme.text.muted }]}>Mark as a business expense</Text>
              </View>
              <TouchableOpacity onPress={handleToggle} activeOpacity={0.85}>
                <Animated.View style={[
                  styles.toggleTrack,
                  { backgroundColor: toggleAnim.interpolate({ inputRange: [0, 1], outputRange: [theme.border, Colors.brand[600]] }) },
                ]}>
                  <Animated.View style={[
                    styles.toggleThumb,
                    { transform: [{ translateX: toggleAnim.interpolate({ inputRange: [0, 1], outputRange: [2, 22] }) }] },
                  ]} />
                </Animated.View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: saving ? theme.border : Colors.brand[600] }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}
          >
            <Text style={styles.saveButtonText}>{saving ? "Saving…" : "Save Receipt"}</Text>
          </TouchableOpacity>

        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  )
}

function Field({ label, children, theme, last = false }: {
  label: string; children: React.ReactNode; theme: any; last?: boolean
}) {
  return (
    <View style={[styles.field, !last && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
      <Text style={[styles.fieldLabel, { color: theme.text.muted }]}>{label}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  flex:   { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 100 },

  header:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 16 },
  cancel:   { ...Type.body },
  title:    { ...Type.label },
  saveBtn:  { ...Type.label, fontFamily: "SupremeLL-Medium" },

  imageWrap: {
    borderRadius: 14, borderWidth: 1, overflow: "hidden",
    marginBottom: 16, alignSelf: "center", width: "72%",
    backgroundColor: "transparent",
  },
  image: { width: "100%", height: "100%" },
  imageHint: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
    paddingVertical: 6, alignItems: "center",
  },
  imageHintText: { color: "#fff", fontSize: 12, fontFamily: "SupremeLL-Medium" },
  imageCornerBtn: {
    position: "absolute", top: 10,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999,
  },
  imageCornerBtnText: { color: "#fff", fontSize: 12, fontFamily: "SupremeLL-Medium" },

  section:    { borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 16 },
  field:      { paddingHorizontal: 16, paddingVertical: 12 },
  fieldLabel: { ...Type.meta, fontFamily: "SupremeLL-Medium", marginBottom: 4 },
  input:      { ...Type.body, paddingVertical: 2 },
  notesInput: { minHeight: 40 },

  amountCol:         { alignItems: "center", gap: 6, paddingVertical: 4 },
  currencyBadge:     { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  currencyBadgeText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },
  amountValueRow:    { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  currencySymbol:    { fontSize: 28, fontFamily: "SupremeLL-Medium", lineHeight: 34 },
  amountInput:       { fontSize: 28, fontFamily: "SupremeLL-Regular", lineHeight: 34, minWidth: 80, paddingTop: 0, paddingBottom: 0, paddingLeft: 4, paddingRight: 0 },

  categoryField:    { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 2 },
  categoryDot:      { width: 8, height: 8, borderRadius: 4 },
  categoryFieldText:{ ...Type.body, fontFamily: "SupremeLL-Medium", flex: 1 },

  saveButton: {
    borderRadius: 16, paddingVertical: 16,
    alignItems: "center", marginTop: 16, marginBottom: 8,
  },
  saveButtonText: { color: "#fff", fontFamily: "SupremeLL-Bold", fontSize: 16 },

  toggleRow:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  toggleLabel: { ...Type.body, fontFamily: "SupremeLL-Medium" },
  toggleSub:   { ...Type.meta, marginTop: 2 },
  toggleTrack: { width: 46, height: 26, borderRadius: 13, justifyContent: "center" },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
})
