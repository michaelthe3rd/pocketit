import { useState, useEffect } from "react"
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, ActivityIndicator,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useRouter } from "expo-router"
import { useAuth } from "@clerk/clerk-expo"
import AsyncStorage from "@react-native-async-storage/async-storage"
import Svg, { Path } from "react-native-svg"
import { useTheme } from "@/constants/theme"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"
import { usePlan } from "@/constants/plan"
import { useScrollTabBar } from "@/constants/tab-bar"
import { useCategories } from "@/hooks/use-categories"
import { createApiClient } from "@/lib/api/client"
import { createCategoryApi } from "@/lib/api/categories"
import { PRESET_CATEGORIES, CATEGORY_COLORS } from "@/constants/categories"
import { ColorPickerModal } from "@/components/ColorPickerModal"

const HIDDEN_PRESETS_KEY = "@pocketit/hidden_presets"
const CUSTOM_COLORS_KEY = "@pocketit/custom_colors"

// ─── Icons ────────────────────────────────────────────────────────────────────

function BackIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function PlusIcon({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  )
}

function XIcon({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  )
}

function LockIcon({ color, size = 13 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <Path d="M7 11V7a5 5 0 0110 0v4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

async function loadHidden(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(HIDDEN_PRESETS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

async function saveHidden(slugs: string[]) {
  await AsyncStorage.setItem(HIDDEN_PRESETS_KEY, JSON.stringify(slugs))
}

async function loadCustomColors(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_COLORS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

async function saveCustomColors(colors: string[]) {
  await AsyncStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(colors))
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function CategoriesScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { isPro, isPlus } = usePlan()
  const canEditCategories = isPro || isPlus
  const { getToken } = useAuth()
  const { onScroll } = useScrollTabBar()
  const { categories, loading, refetch } = useCategories()

  const [hiddenPresets, setHiddenPresets] = useState<string[]>([])
  const [showForm, setShowForm] = useState(false)
  const [newName, setNewName] = useState("")
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[5])
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Custom colors state
  const [customColors, setCustomColors] = useState<string[]>([])
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [editingColors, setEditingColors] = useState(false)

  useEffect(() => {
    loadHidden().then(setHiddenPresets)
    loadCustomColors().then(setCustomColors)
    if (canEditCategories) refetch()
  }, [canEditCategories])

  const visiblePresets = PRESET_CATEGORIES.filter(p => !hiddenPresets.includes(p.slug))
  const customCategories = categories.filter(c => !c.isSystem)
  const hasHidden = hiddenPresets.length > 0

  // Compute the set of colors already in use (excluding the currently selected newColor)
  const usedColors = new Set<string>([
    ...visiblePresets.map(p => p.color),
    ...customCategories.map(c => c.color),
  ])
  // Remove the currently selected color so the user can re-pick it
  usedColors.delete(newColor)

  // All colors shown in the grid: presets + custom
  const allSwatchColors = [...CATEGORY_COLORS, ...customColors]

  function handlePickerConfirm(hex: string) {
    const next = [...customColors, hex]
    setCustomColors(next)
    saveCustomColors(next)
    setNewColor(hex)
    setShowColorPicker(false)
  }

  function handleDeleteCustomColor(color: string) {
    const categoryUsingIt = customCategories.find(c => c.color === color)
      ?? visiblePresets.find(p => p.color === color)
    if (categoryUsingIt) {
      Alert.alert(
        "Color in use",
        `A category is using this color. Remove it anyway?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove", style: "destructive",
            onPress: async () => {
              const next = customColors.filter(c => c !== color)
              setCustomColors(next)
              await saveCustomColors(next)
              if (newColor === color) setNewColor(CATEGORY_COLORS[5])
            },
          },
        ],
      )
    } else {
      const next = customColors.filter(c => c !== color)
      setCustomColors(next)
      saveCustomColors(next)
      if (newColor === color) setNewColor(CATEGORY_COLORS[5])
    }
  }

  function confirmDeletePreset(slug: string, name: string) {
    Alert.alert(
      `Remove "${name}"?`,
      "This preset will be hidden from your categories. You can restore it anytime with Reset to Defaults.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove", style: "destructive",
          onPress: async () => {
            const next = [...hiddenPresets, slug]
            setHiddenPresets(next)
            await saveHidden(next)
          },
        },
      ],
    )
  }

  function confirmReset() {
    Alert.alert(
      "Reset to Defaults?",
      "All hidden presets will be restored.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset", style: "destructive",
          onPress: async () => {
            setHiddenPresets([])
            await saveHidden([])
          },
        },
      ],
    )
  }

  async function handleCreate() {
    const name = newName.trim()
    if (!name) return
    setSaving(true)
    try {
      const client = createApiClient(getToken)
      const api = createCategoryApi(client)
      await api.create({ name, slug: slugify(name), color: newColor })
      setNewName("")
      setNewColor(CATEGORY_COLORS[5])
      setEditingColors(false)
      setShowForm(false)
      await refetch()
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Failed to create category")
    } finally {
      setSaving(false)
    }
  }

  function confirmDeleteCustom(id: string, name: string) {
    Alert.alert(
      `Delete "${name}"?`,
      "Receipts in this category will become uncategorised.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete", style: "destructive",
          onPress: async () => {
            setDeletingId(id)
            try {
              const client = createApiClient(getToken)
              const api = createCategoryApi(client)
              await api.delete(id)
              await refetch()
            } catch (e: any) {
              Alert.alert("Error", e?.message ?? "Failed to delete category")
            } finally {
              setDeletingId(null)
            }
          },
        },
      ],
    )
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>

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
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Categories</Text>
        </View>

        {/* ── Presets ───────────────────────────────────────────────────── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionLabel, { color: theme.text.muted, marginBottom: 0 }]}>PRESETS</Text>
          {canEditCategories && hasHidden && (
            <TouchableOpacity onPress={confirmReset} activeOpacity={0.7}>
              <Text style={[styles.resetText, { color: Colors.brand[600] }]}>Reset to Defaults</Text>
            </TouchableOpacity>
          )}
        </View>

        {canEditCategories ? (
          // ── Plus/Pro: presets are deletable ─────────────────────────
          visiblePresets.length > 0 ? (
            <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {visiblePresets.map((cat, i) => (
                <View
                  key={cat.slug}
                  style={[
                    styles.catRow,
                    i < visiblePresets.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                  ]}
                >
                  <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                  <Text style={[styles.catName, { color: theme.text.primary }]}>{cat.name}</Text>
                  <TouchableOpacity
                    onPress={() => confirmDeletePreset(cat.slug, cat.name)}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <XIcon color={theme.text.muted} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.emptyCustom, { borderColor: theme.border, marginBottom: 28 }]}>
              <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>All presets hidden</Text>
              <TouchableOpacity onPress={confirmReset} activeOpacity={0.7} style={{ marginTop: 6 }}>
                <Text style={[styles.emptyBody, { color: Colors.brand[600] }]}>Tap to restore defaults</Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          // ── Free: presets are locked ─────────────────────────────────
          <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border, opacity: 0.7 }]}>
            {PRESET_CATEGORIES.map((cat, i) => (
              <View
                key={cat.slug}
                style={[
                  styles.catRow,
                  i < PRESET_CATEGORIES.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                ]}
              >
                <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                <Text style={[styles.catName, { color: theme.text.secondary }]}>{cat.name}</Text>
                <LockIcon color={theme.text.muted} />
              </View>
            ))}
          </View>
        )}

        {/* ── My Categories: Pro management / Free upgrade ──────────────── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionLabel, { color: theme.text.muted, marginBottom: 0 }]}>MY CATEGORIES</Text>
          {canEditCategories && !showForm && (
            <TouchableOpacity
              onPress={() => setShowForm(true)}
              style={[styles.addBtn, { backgroundColor: Colors.brand[600] }]}
              activeOpacity={0.8}
            >
              <PlusIcon color="#fff" />
              <Text style={styles.addBtnText}>New</Text>
            </TouchableOpacity>
          )}
        </View>

        {canEditCategories ? (
          <>
            {/* New-category inline form */}
            {showForm && (
              <View style={[styles.formSection, styles.formCard, { backgroundColor: theme.card, borderColor: Colors.brand[600] + "55" }]}>
                <Text style={[styles.formLabel, { color: theme.text.muted }]}>NAME</Text>
                <TextInput
                  style={[styles.nameInput, { color: theme.text.primary, borderColor: theme.border, backgroundColor: theme.bg }]}
                  placeholder="e.g. Client Meals"
                  placeholderTextColor={theme.text.muted}
                  value={newName}
                  onChangeText={setNewName}
                  autoFocus
                  maxLength={32}
                  returnKeyType="done"
                />

                <View style={styles.colorLabelRow}>
                  <Text style={[styles.formLabel, { color: theme.text.muted, marginTop: 14 }]}>COLOR</Text>
                  {customColors.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setEditingColors(e => !e)}
                      hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                      style={{ marginTop: 14 }}
                    >
                      <Text style={[styles.editColorsBtn, { color: Colors.brand[600] }]}>
                        {editingColors ? "Done" : "Edit"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
                <View style={styles.colorGrid}>
                  {/* Preset + custom color swatches */}
                  {allSwatchColors.map((c, idx) => {
                    const isUsed = usedColors.has(c)
                    const isCustom = idx >= CATEGORY_COLORS.length
                    const isSelected = newColor === c
                    return (
                      <View key={`${c}-${idx}`} style={styles.swatchWrapper}>
                        <TouchableOpacity
                          onPress={() => { if (!isUsed) setNewColor(c) }}
                          activeOpacity={isUsed ? 1 : 0.8}
                          style={[
                            styles.colorSwatch,
                            { backgroundColor: c, opacity: isUsed ? 0.3 : 1 },
                            isSelected && styles.colorSwatchSelected,
                          ]}
                        >
                          {isSelected && (
                            <View style={styles.colorCheck}>
                              <Svg width={10} height={10} viewBox="0 0 24 24" fill="none">
                                <Path d="M20 6L9 17l-5-5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                              </Svg>
                            </View>
                          )}
                        </TouchableOpacity>
                        {isCustom && editingColors && (
                          <TouchableOpacity
                            style={styles.deleteBadge}
                            onPress={() => handleDeleteCustomColor(c)}
                            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                          >
                            <Text style={styles.deleteBadgeText}>×</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )
                  })}

                  {/* "+" swatch to open color picker */}
                  <TouchableOpacity
                    onPress={() => setShowColorPicker(true)}
                    activeOpacity={0.7}
                    style={[styles.colorSwatch, styles.addColorSwatch, { borderColor: theme.border }]}
                  >
                    <Text style={[styles.addColorPlus, { color: theme.text.muted }]}>+</Text>
                  </TouchableOpacity>
                </View>

                {/* Preview */}
                <View style={[styles.preview, { backgroundColor: newColor + "18", borderColor: newColor + "44" }]}>
                  <View style={[styles.colorDot, { backgroundColor: newColor }]} />
                  <Text style={[styles.previewName, { color: newColor }]}>
                    {newName.trim() || "Category name"}
                  </Text>
                </View>

                <View style={styles.formActions}>
                  <TouchableOpacity
                    style={[styles.formBtn, { borderColor: theme.borderStrong }]}
                    onPress={() => {
                      setShowForm(false)
                      setNewName("")
                      setNewColor(CATEGORY_COLORS[5])
                      setEditingColors(false)
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.formBtnText, { color: theme.text.secondary }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.formBtn, styles.formBtnSave,
                      { backgroundColor: Colors.brand[600], opacity: saving || !newName.trim() ? 0.5 : 1 },
                    ]}
                    onPress={handleCreate}
                    disabled={saving || !newName.trim()}
                    activeOpacity={0.8}
                  >
                    {saving
                      ? <ActivityIndicator size="small" color="#fff" />
                      : <Text style={[styles.formBtnText, { color: "#fff" }]}>Add Category</Text>
                    }
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Custom category list */}
            {loading ? (
              <ActivityIndicator color={Colors.brand[600]} style={{ marginTop: 24 }} />
            ) : customCategories.length > 0 ? (
              <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                {customCategories.map((cat, i) => (
                  <View
                    key={cat.id}
                    style={[
                      styles.catRow,
                      i < customCategories.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                    ]}
                  >
                    <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
                    <Text style={[styles.catName, { color: theme.text.primary, flex: 1 }]}>{cat.name}</Text>
                    <TouchableOpacity
                      onPress={() => confirmDeleteCustom(cat.id, cat.name)}
                      activeOpacity={0.7}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      disabled={deletingId === cat.id}
                    >
                      {deletingId === cat.id
                        ? <ActivityIndicator size="small" color={theme.text.muted} />
                        : <XIcon color={theme.text.muted} />
                      }
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : !showForm ? (
              <View style={[styles.emptyCustom, { borderColor: theme.border }]}>
                <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>No custom categories yet</Text>
                <Text style={[styles.emptyBody, { color: theme.text.muted }]}>Tap New to create your first one</Text>
              </View>
            ) : null}
          </>
        ) : (
          /* ── Free: custom categories upgrade banner ───────────────────── */
          <View style={[styles.upgradeBanner, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.upgradeIconWrap, { backgroundColor: Colors.brand[600] + "18" }]}>
              <LockIcon color={Colors.brand[600]} size={20} />
            </View>
            <Text style={[styles.upgradeTitle, { color: theme.text.primary }]}>Unlock Categories</Text>
            <Text style={[styles.upgradeBody, { color: theme.text.muted }]}>
              Upgrade to Plus to hide presets and create custom categories with your own names and colors.
            </Text>
            <TouchableOpacity
              style={[styles.upgradeBtn, { backgroundColor: Colors.brand[600] + "12", borderWidth: 1, borderColor: Colors.brand[600] + "35" }]}
              activeOpacity={0.85}
              onPress={() => router.push("/(tabs)/settings/billing")}
            >
              <Text style={[styles.upgradeBtnText, { color: Colors.brand[600] }]}>Upgrade to Plus</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={[styles.note, { color: theme.text.muted }]}>
          Categories appear as colour-coded chips on your receipts list and can be used to filter and organise your expenses.
        </Text>

      </ScrollView>

      <ColorPickerModal
        visible={showColorPicker}
        onConfirm={handlePickerConfirm}
        onCancel={() => setShowColorPicker(false)}
      />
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
  headerTitle: { fontFamily: "SupremeLL-Bold", fontSize: 20, letterSpacing: -0.3 },

  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },

  sectionLabel: { ...Type.overline, marginBottom: 8, marginLeft: 4 },
  sectionHeaderRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginBottom: 8, paddingRight: 4,
  },
  resetText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },
  section: { borderWidth: 1, borderRadius: 16, overflow: "hidden", marginBottom: 28 },
  formSection: { borderRadius: 16, marginBottom: 28 },

  catRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 13,
  },
  colorDot: { width: 12, height: 12, borderRadius: 6, flexShrink: 0 },
  catName: { ...Type.body, fontFamily: "SupremeLL-Medium", flex: 1 },

  addBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
  },
  addBtnText: { color: "#fff", fontFamily: "SupremeLL-Medium", fontSize: 13 },

  formCard: { borderWidth: 1.5, marginBottom: 16, padding: 16 },
  formLabel: { ...Type.overline, marginBottom: 8 },
  colorLabelRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  editColorsBtn: { fontFamily: "SupremeLL-Medium", fontSize: 13, marginBottom: 8 },
  nameInput: {
    fontFamily: "SupremeLL-Regular", fontSize: 15,
    borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 11,
  },

  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingVertical: 2 },

  swatchWrapper: {
    position: "relative",
    width: 30,
    height: 30,
  },

  colorSwatch: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: "center", justifyContent: "center",
  },
  colorSwatchSelected: {
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 4, elevation: 4,
  },
  colorCheck: { alignItems: "center", justifyContent: "center" },

  deleteBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBadgeText: {
    color: "#fff",
    fontSize: 9,
    lineHeight: 13,
    fontWeight: "700",
  },

  addColorSwatch: {
    backgroundColor: "transparent",
    borderStyle: "dashed",
    borderWidth: 1.5,
  },
  addColorPlus: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: "300",
  },

  preview: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginTop: 14, padding: 10, borderRadius: 10, borderWidth: 1,
  },
  previewName: { fontFamily: "SupremeLL-Medium", fontSize: 14 },
  formActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  formBtn: {
    flex: 1, paddingVertical: 11, borderRadius: 11,
    borderWidth: 1, alignItems: "center",
  },
  formBtnSave: { borderWidth: 0 },
  formBtnText: { fontFamily: "SupremeLL-Medium", fontSize: 14 },

  emptyCustom: {
    borderWidth: 1, borderRadius: 16, borderStyle: "dashed",
    paddingVertical: 32, alignItems: "center",
  },
  emptyTitle: { ...Type.label, marginBottom: 4 },
  emptyBody: { ...Type.meta },

  upgradeBanner: {
    borderWidth: 1, borderRadius: 16,
    padding: 20, alignItems: "center", marginBottom: 28, gap: 8,
  },
  upgradeIconWrap: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  upgradeTitle: { ...Type.label, textAlign: "center" },
  upgradeBody: { ...Type.body, textAlign: "center", lineHeight: 20 },
  upgradeBtn: {
    marginTop: 8, paddingHorizontal: 28, paddingVertical: 12,
    borderRadius: 12, alignItems: "center",
  },
  upgradeBtnText: { color: "#fff", fontFamily: "SupremeLL-Bold", fontSize: 14 },

  note: {
    ...Type.meta, textAlign: "center",
    paddingHorizontal: 8, lineHeight: 18, marginTop: 4,
  },
})
