import { useState, useEffect } from "react"
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ScrollView, Linking, TextInput, Image,
  Platform, ActionSheetIOS,
} from "react-native"
import { useAuth, useUser } from "@clerk/clerk-expo"
import AsyncStorage from "@react-native-async-storage/async-storage"
import * as FileSystem from "expo-file-system"
import * as Sharing from "expo-sharing"
import * as Haptics from "expo-haptics"
import { downloadReceiptsCsv } from "@/lib/api/exports"
import { createApiClient } from "@/lib/api/client"
import { SafeAreaView } from "react-native-safe-area-context"
import * as ImagePicker from "expo-image-picker"
import { useRouter } from "expo-router"
import Svg, { Path } from "react-native-svg"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"
import { useTheme, useThemeMode, type ThemeMode } from "@/constants/theme"
import { useScrollTabBar } from "@/constants/tab-bar"
import { usePlan } from "@/constants/plan"
import { ToggleSwitch } from "@/components/ToggleSwitch"

const APP_VERSION = "1.0.0"

function ChevronRight({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

function SectionLabel({ label }: { label: string }) {
  const theme = useTheme()
  return <Text style={[styles.sectionLabel, { color: theme.text.muted }]}>{label}</Text>
}

function SettingsRow({
  label, sublabel, onPress, right, danger, last,
}: {
  label: string
  sublabel?: string
  onPress?: () => void
  right?: React.ReactNode
  danger?: boolean
  last?: boolean
}) {
  const theme = useTheme()
  const inner = (
    <View style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
      <View style={styles.rowLeft}>
        <Text style={[styles.rowLabel, { color: danger ? Colors.error : theme.text.primary }]}>{label}</Text>
        {sublabel ? <Text style={[styles.rowSublabel, { color: theme.text.muted }]}>{sublabel}</Text> : null}
      </View>
      {right ?? (onPress && !danger ? <ChevronRight color={theme.icon} /> : null)}
    </View>
  )
  if (onPress) return <TouchableOpacity onPress={onPress} activeOpacity={0.6}>{inner}</TouchableOpacity>
  return inner
}

export default function SettingsScreen() {
  const theme = useTheme()
  const { mode, setMode } = useThemeMode()
  const { signOut, getToken } = useAuth()
  const { onScroll, onScrollEndDrag, onMomentumScrollEnd } = useScrollTabBar()
  const { user } = useUser()
  const router = useRouter()
  const { isPro, planLabel, refetch: refetchPlan } = usePlan()
  const [pushEnabled, setPushEnabled] = useState(true)
  const [emailEnabled, setEmailEnabled] = useState(true)
  const [hasExported, setHasExported] = useState(false)

  useEffect(() => {
    if (!user?.id) return
    AsyncStorage.getItem(`@pocketit/exported/${user.id}`).then(val => {
      if (val === "true") setHasExported(true)
    })
  }, [user?.id])

  // Profile editing
  const [editing, setEditing] = useState(false)
  const [editFirst, setEditFirst] = useState(user?.firstName ?? "")
  const [editLast, setEditLast] = useState(user?.lastName ?? "")
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join("").toUpperCase() || "?"
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ")

  const appearanceOptions: { label: string; value: ThemeMode }[] = [
    { label: "System", value: "system" },
    { label: "Light", value: "light" },
    { label: "Dark", value: "dark" },
  ]

  function startEditing() {
    setEditFirst(user?.firstName ?? "")
    setEditLast(user?.lastName ?? "")
    setEditing(true)
  }

  async function handleSaveProfile() {
    setSaving(true)
    try {
      await user?.update({
        firstName: editFirst.trim() || undefined,
        lastName: editLast.trim() || undefined,
      })
      setEditing(false)
    } catch (e: any) {
      const msg = e?.errors?.[0]?.longMessage ?? e?.errors?.[0]?.message ?? "Failed to save profile"
      Alert.alert("Error", msg)
    } finally {
      setSaving(false)
    }
  }

  async function pickAndUploadPhoto(source: "camera" | "library") {
    const pickerResult = source === "camera"
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: "images" as const,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: "images" as const,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        })

    if (pickerResult.canceled || !pickerResult.assets[0]) return
    const asset = pickerResult.assets[0]

    setUploadingPhoto(true)
    try {
      await user?.setProfileImage({
        file: {
          uri: asset.uri,
          type: asset.mimeType ?? "image/jpeg",
          name: "profile.jpg",
        } as any,
      })
    } catch (e: any) {
      Alert.alert("Error", e?.errors?.[0]?.message ?? "Failed to update photo")
    } finally {
      setUploadingPhoto(false)
    }
  }

  function handleChangePhoto() {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Take Photo", "Choose from Library", "Cancel"],
          cancelButtonIndex: 2,
        },
        i => {
          if (i === 0) pickAndUploadPhoto("camera")
          else if (i === 1) pickAndUploadPhoto("library")
        },
      )
    } else {
      Alert.alert("Change Photo", undefined, [
        { text: "Take Photo",           onPress: () => pickAndUploadPhoto("camera")  },
        { text: "Choose from Library",  onPress: () => pickAndUploadPhoto("library") },
        { text: "Cancel", style: "cancel" },
      ])
    }
  }

  function handleSignOut() {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); signOut() } },
    ])
  }

  const [deletingAccount, setDeletingAccount] = useState(false)

  function handleDeleteAccount() {
    Alert.alert(
      "Are you sure?",
      "This will permanently delete your account, all receipts, and all data. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, continue",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Final confirmation",
              "Your account will be permanently deleted. There is no way to recover your data after this.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete Forever",
                  style: "destructive",
                  onPress: async () => {
                    setDeletingAccount(true)
                    try {
                      const { createApiClient } = await import("@/lib/api/client")
                      const client = createApiClient(getToken)
                      await client.del("/api/user")
                      await signOut()
                    } catch {
                      setDeletingAccount(false)
                      Alert.alert("Error", "Failed to delete account. Please try again.")
                    }
                  },
                },
              ]
            )
          },
        },
      ]
    )
  }

  const [exporting, setExporting] = useState(false)
  const [devPlanLoading, setDevPlanLoading] = useState(false)

  async function handleExport() {
    if (!isPro && hasExported) {
      Alert.alert(
        "Export limit reached",
        "Free accounts include one lifetime export. Upgrade to Pro for unlimited CSV exports.",
        [
          { text: "Not now", style: "cancel" },
          { text: "Upgrade to Pro", onPress: () => router.push("/(tabs)/settings/billing") },
        ]
      )
      return
    }

    const year = new Date().getFullYear()
    Alert.alert(
      "Export Receipts",
      `Export all ${year} receipts as a CSV file?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Export",
          onPress: async () => {
            setExporting(true)
            try {
              const csv = await downloadReceiptsCsv(getToken, year)
              const path = `${FileSystem.cacheDirectory}pocketit-receipts-${year}.csv`
              await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 })
              await Sharing.shareAsync(path, { mimeType: "text/csv", dialogTitle: "Save Receipts CSV" })
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
              if (!isPro && user?.id) {
                await AsyncStorage.setItem(`@pocketit/exported/${user.id}`, "true")
                setHasExported(true)
              }
            } catch (e: any) {
              if (e?.message === "UPGRADE_REQUIRED") {
                Alert.alert("Pro required", "Upgrade to Pro for unlimited CSV exports.")
              } else {
                Alert.alert("Export failed", "Could not export receipts. Please try again.")
              }
            } finally {
              setExporting(false)
            }
          },
        },
      ]
    )
  }

  async function setDevPlan(plan: "FREE" | "PLUS" | "PRO") {
    setDevPlanLoading(true)
    try {
      const client = createApiClient(getToken)
      await client.post("/api/dev/set-plan", { plan })
      // Clear cached plan so the app reflects the new tier immediately
      await AsyncStorage.removeItem("pocketit:plan_context")
      await refetchPlan()
    } catch (e) {
      console.warn("Dev plan set failed", e)
    } finally {
      setDevPlanLoading(false)
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.title, { color: theme.text.primary }]}>Settings</Text>

        {/* Profile card */}
        <View style={[styles.profileCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Tappable avatar with camera overlay */}
          <TouchableOpacity onPress={handleChangePhoto} activeOpacity={0.8} style={styles.avatarWrap}>
            {user?.imageUrl ? (
              <Image source={{ uri: user.imageUrl }} style={styles.avatarImg} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: theme.dark }]}>
                <Text style={[styles.avatarText, { color: theme.text.inverse }]}>{initials}</Text>
              </View>
            )}
            <View style={styles.avatarOverlay}>
              <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
                <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M12 13m-3 0a3 3 0 106 0 3 3 0 00-6 0" stroke="#fff" strokeWidth="1.8" />
              </Svg>
            </View>
          </TouchableOpacity>

          {editing ? (
            <View style={styles.editForm}>
              <View style={styles.editRow}>
                <TextInput
                  style={[styles.editInput, { color: theme.text.primary, borderBottomColor: theme.border, flex: 1 }]}
                  value={editFirst}
                  onChangeText={setEditFirst}
                  placeholder="First"
                  placeholderTextColor={theme.text.muted}
                />
                <TextInput
                  style={[styles.editInput, { color: theme.text.primary, borderBottomColor: theme.border, flex: 1 }]}
                  value={editLast}
                  onChangeText={setEditLast}
                  placeholder="Last"
                  placeholderTextColor={theme.text.muted}
                />
              </View>
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={[styles.editBtn, { borderColor: theme.border }]}
                  onPress={() => setEditing(false)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.editBtnText, { color: theme.text.muted }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.editBtn, styles.editBtnSave, { opacity: saving ? 0.6 : 1 }]}
                  onPress={handleSaveProfile}
                  disabled={saving}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.editBtnText, { color: "#fff" }]}>{saving ? "Saving…" : "Save"}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: theme.text.primary }]}>{fullName || "Your Account"}</Text>
              <Text style={[styles.profileEmail, { color: theme.text.muted }]} numberOfLines={1}>
                {user?.emailAddresses[0]?.emailAddress}
              </Text>
            </View>
          )}

          {!editing && (
            <TouchableOpacity onPress={startEditing} activeOpacity={0.7} style={styles.editIconBtn}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke={theme.text.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke={theme.text.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>
          )}
        </View>

        {/* Plan & Billing */}
        <SectionLabel label="Plan" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SettingsRow
            label="Plan & Billing"
            sublabel="View your plan, pricing, and manage subscription"
            onPress={() => router.push("/(tabs)/settings/billing")}
            last
          />
        </View>

        {/* Preferences */}
        <SectionLabel label="Preferences" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SettingsRow
            label="App Preferences"
            sublabel="Currency, date format, tax year & more"
            onPress={() => router.push("/(tabs)/settings/preferences")}
          />
          <SettingsRow
            label="Categories"
            sublabel="Manage receipt categories and colours"
            onPress={() => router.push("/(tabs)/settings/categories")}
          />
          <SettingsRow
            label="Pro Profile"
            sublabel={isPro ? "Auto-tag deductibles for your work situation" : "Pro — deductible intelligence for your work"}
            onPress={() => router.push("/pro-profile")}
            last
          />
        </View>

        {/* Notifications */}
        <SectionLabel label="Notifications" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SettingsRow
            label="Push Notifications"
            sublabel="Scan confirmations and reminders"
            right={<ToggleSwitch value={pushEnabled} onValueChange={setPushEnabled} />}
          />
          <SettingsRow
            label="Email Summaries"
            sublabel="Weekly spending digest"
            last
            right={<ToggleSwitch value={emailEnabled} onValueChange={setEmailEnabled} />}
          />
        </View>

        {/* Appearance */}
        <SectionLabel label="Appearance" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <Text style={[styles.rowLabel, { color: theme.text.primary }]}>Theme</Text>
            <View style={[styles.segmented, { borderColor: theme.border }]}>
              {appearanceOptions.map(({ label, value }) => (
                <TouchableOpacity
                  key={value}
                  onPress={() => setMode(value)}
                  style={[styles.segment, mode === value && { backgroundColor: theme.dark }]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.segmentText, { color: mode === value ? theme.text.inverse : theme.text.muted }]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Data */}
        <SectionLabel label="Data" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SettingsRow
            label={exporting ? "Exporting…" : "Export Receipts"}
            sublabel={!isPro && hasExported ? "1 export used — upgrade for unlimited" : "Download as CSV"}
            onPress={exporting ? undefined : handleExport}
            last
          />
        </View>

        {/* Support */}
        <SectionLabel label="Support" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SettingsRow label="Help Center" onPress={() => Linking.openURL("https://pocketit.app/help")} />
          <SettingsRow label="Send Feedback" onPress={() => Linking.openURL("mailto:feedback@pocketit.app")} />
          <SettingsRow label="Rate PocketIt" onPress={() => {}} last />
        </View>

        {/* About */}
        <SectionLabel label="About" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SettingsRow label="Terms of Service" onPress={() => Linking.openURL("https://pocketit.app/terms")} />
          <SettingsRow label="Privacy Policy" onPress={() => Linking.openURL("https://pocketit.app/privacy")} />
          <SettingsRow label="Version" sublabel={APP_VERSION} last />
        </View>

        {/* Session */}
        <SectionLabel label="Session" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SettingsRow label="Sign Out" onPress={handleSignOut} danger last />
        </View>

        {/* Danger Zone */}
        <SectionLabel label="Danger Zone" />
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: Colors.error + "55" }]}>
          <SettingsRow
            label={deletingAccount ? "Deleting…" : "Delete Account"}
            sublabel="Permanently erases all your data — cannot be undone"
            onPress={deletingAccount ? undefined : handleDeleteAccount}
            danger
            last
          />
        </View>

        {user?.primaryEmailAddress?.emailAddress === "michaelhwang2006@gmail.com" && (
          <>
            <SectionLabel label="Dev Tools" />
            <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {(["FREE", "PLUS", "PRO"] as const).map((p, i, arr) => {
                const isActive = planLabel.toUpperCase() === p
                return (
                  <SettingsRow
                    key={p}
                    label={`${p.charAt(0) + p.slice(1).toLowerCase()} plan`}
                    sublabel={isActive ? "Active" : `Switch to ${p.charAt(0) + p.slice(1).toLowerCase()}`}
                    last={i === arr.length - 1}
                    right={
                      <TouchableOpacity
                        onPress={() => setDevPlan(p)}
                        disabled={devPlanLoading || isActive}
                        style={{
                          paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
                          backgroundColor: isActive ? Colors.brand[600] : theme.border,
                          opacity: devPlanLoading ? 0.5 : 1,
                        }}
                      >
                        <Text style={{ fontFamily: "SupremeLL-Medium", fontSize: 12, color: isActive ? "#fff" : theme.text.primary }}>
                          {isActive ? "Active" : "Set"}
                        </Text>
                      </TouchableOpacity>
                    }
                  />
                )
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 120 },
  title: { ...Type.pageTitle, paddingTop: 8, marginBottom: 20 },

  profileCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 28,
  },
  avatarWrap: { position: "relative", flexShrink: 0 },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: "center", justifyContent: "center",
  },
  avatarImg: { width: 48, height: 48, borderRadius: 24 },
  avatarOverlay: {
    position: "absolute", bottom: 0, right: 0,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { ...Type.label },
  profileInfo: { flex: 1 },
  profileName: { ...Type.label },
  profileEmail: { ...Type.meta, marginTop: 2 },
  editIconBtn: { padding: 4 },

  editForm: { flex: 1, gap: 8 },
  editRow: { flexDirection: "row", gap: 8 },
  editInput: {
    fontSize: 15,
    fontFamily: "SupremeLL-Medium",
    paddingVertical: 6,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
  },
  editActions: { flexDirection: "row", gap: 8, marginTop: 2 },
  editBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 10,
    borderWidth: 1, alignItems: "center",
  },
  editBtnSave: { backgroundColor: Colors.brand[600], borderColor: Colors.brand[600] },
  editBtnText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },

  sectionLabel: { ...Type.overline, marginBottom: 8, marginLeft: 4 },
  section: { borderWidth: 1, borderRadius: 16, overflow: "hidden", marginBottom: 28 },

  row: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14,
  },
  rowLeft: { flex: 1, marginRight: 12 },
  rowLabel: { ...Type.body, fontFamily: "SupremeLL-Medium" },
  rowSublabel: { ...Type.meta, marginTop: 2 },

  segmented: { flexDirection: "row", borderRadius: 10, borderWidth: 1, overflow: "hidden" },
  segment: { paddingHorizontal: 12, paddingVertical: 6 },
  segmentText: { ...Type.meta, fontFamily: "SupremeLL-Medium" },
})
