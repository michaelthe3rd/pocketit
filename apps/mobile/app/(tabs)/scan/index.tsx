import { useState, useRef } from "react"
import {
  View, Text, TouchableOpacity, StyleSheet, Image,
  Alert, Dimensions,
} from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { useRouter } from "expo-router"
import { CameraView, useCameraPermissions, FlashMode } from "expo-camera"
import * as ImagePicker from "expo-image-picker"
import Svg, { Path, Rect, Polygon } from "react-native-svg"
import { useUpload, type ScanResult } from "@/hooks/use-upload"
import * as Haptics from "expo-haptics"
import { Spinner } from "@/components/Spinner"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"

function CloseIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  )
}

function GalleryIcon() {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="3" width="18" height="18" rx="3" stroke="#fff" strokeWidth="1.7" />
      <Path d="M3 15l5-5 4 4 3-3 6 6" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M15.5 8.5a1 1 0 100-2 1 1 0 000 2z" fill="#fff" />
    </Svg>
  )
}

function FlashOnIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Polygon points="13,2 3,14 12,14 11,22 21,10 12,10" fill="#fff" />
    </Svg>
  )
}

function FlashOffIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Polygon points="13,2 3,14 12,14 11,22 21,10 12,10" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
      <Path d="M3 3l18 18" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  )
}

const CORNER = 28
const THICKNESS = 3
const BRACKET_COLOR = "rgba(255,255,255,0.85)"
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window")

export default function ScanScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { scanning, scan } = useUpload()
  const [permission, requestPermission] = useCameraPermissions()
  const [flash, setFlash] = useState<FlashMode>("off")
  const [preview, setPreview] = useState<string | null>(null)
  const cameraRef = useRef<CameraView>(null)


  async function processImage(uri: string) {
    setPreview(uri)
    try {
      const result = await scan(uri, "image/jpeg")
      router.push({
        pathname: "/(tabs)/scan/review",
        params: {
          merchant:          result.merchant ?? "",
          amount:            String(result.amount ?? ""),
          date:              result.date ?? "",
          currency:          result.currency ?? "CAD",
          imageKey:          result.imageKey ?? "",
          imageUrl:          result.imageUrl ?? "",
          localUri:          uri,
          notes:             result.notes ?? "",
          suggestedCategory: result.suggestedCategory ?? "",
          isDeductible:      result.isDeductible ? "true" : "false",
          processingId:      result.processingId ?? "",
        },
      })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Scan failed"
      if (msg === "SCAN_LIMIT_REACHED") {
        Alert.alert("Scan limit reached", "Upgrade to Pro for unlimited scans.", [
          { text: "Upgrade", onPress: () => router.push("/(tabs)/settings/billing") },
          { text: "Cancel", style: "cancel" },
        ])
      } else {
        Alert.alert("Error", msg)
      }
      setPreview(null)
    }
  }

  async function handleCapture() {
    if (!cameraRef.current) return
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 })
      if (photo?.uri) processImage(photo.uri)
    } catch {
      Alert.alert("Capture failed", "Try choosing from your photo library instead.")
    }
  }

  async function pickFromGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images" as const,
      quality: 0.85,
      allowsEditing: true,
      aspect: [3, 5],
    })
    if (!result.canceled && result.assets[0]) processImage(result.assets[0].uri)
  }

  // Permission flow
  if (!permission) {
    return <View style={styles.permFull} />
  }

  if (!permission.granted) {
    return (
      <View style={styles.permFull}>
        <Text style={styles.permTitle}>Camera access needed</Text>
        <Text style={styles.permBody}>Allow camera access to scan receipts instantly.</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission} activeOpacity={0.8}>
          <Text style={styles.permBtnText}>Allow Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.permAlt} onPress={pickFromGallery} activeOpacity={0.7}>
          <Text style={styles.permAltText}>Choose from Library</Text>
        </TouchableOpacity>
      </View>
    )
  }

  // Preview / scanning state
  if (preview) {
    return (
      <View style={styles.previewFull}>
        <Image source={{ uri: preview }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        {scanning && (
          <View style={styles.scanningOverlay}>
            <Spinner color="#fff" size={44} />
            <Text style={styles.scanningText}>Reading receipt…</Text>
          </View>
        )}
      </View>
    )
  }

  // Compute scan box bounds based on actual screen / safe area
  const topBarH = insets.top + 56          // safe area + top buttons
  const bottomCtrlH = insets.bottom + 120  // controls + safe area
  const availableH = SCREEN_H - topBarH - bottomCtrlH
  const boxMarginH = 36
  const boxW = SCREEN_W - boxMarginH * 2
  const boxH = Math.min(boxW * 2.2, availableH - 8)
  const boxTop = topBarH + 8
  const boxLeft = boxMarginH

  // Live camera
  return (
    <View style={styles.full}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        flash={flash}
      />

      {/* Top bar: back button + flash */}
      <SafeAreaView style={styles.topBar} edges={["top"]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <CloseIcon />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={() => setFlash(f => f === "off" ? "on" : "off")} activeOpacity={0.7}>
          {flash === "on" ? <FlashOnIcon /> : <FlashOffIcon />}
        </TouchableOpacity>
      </SafeAreaView>

      {/* Corner brackets — dynamically positioned */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* TL */}
        <View style={[styles.corner, { top: boxTop, left: boxLeft }]}>
          <View style={[styles.cornerH, { width: CORNER }]} />
          <View style={[styles.cornerV, { height: CORNER }]} />
        </View>
        {/* TR */}
        <View style={[styles.corner, { top: boxTop, left: boxLeft + boxW - CORNER, alignItems: "flex-end" }]}>
          <View style={[styles.cornerH, { width: CORNER }]} />
          <View style={[styles.cornerV, { height: CORNER }]} />
        </View>
        {/* BL */}
        <View style={[styles.corner, { top: boxTop + boxH - CORNER, left: boxLeft, justifyContent: "flex-end" }]}>
          <View style={[styles.cornerH, { width: CORNER }]} />
          <View style={[styles.cornerV, { height: CORNER }]} />
        </View>
        {/* BR */}
        <View style={[styles.corner, { top: boxTop + boxH - CORNER, left: boxLeft + boxW - CORNER, alignItems: "flex-end", justifyContent: "flex-end" }]}>
          <View style={[styles.cornerH, { width: CORNER }]} />
          <View style={[styles.cornerV, { height: CORNER }]} />
        </View>
      </View>

      {/* Bottom controls */}
      <SafeAreaView style={styles.bottomBar} edges={["bottom"]}>
        <View style={styles.hintWrap}>
          <Text style={styles.hintText}>Point camera at a receipt</Text>
        </View>
        <View style={styles.controls}>
          <TouchableOpacity style={styles.sideBtn} onPress={pickFromGallery} activeOpacity={0.7}>
            <GalleryIcon />
            <Text style={styles.sideBtnLabel}>Library</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.captureOuter} onPress={handleCapture} activeOpacity={0.85}>
            <View style={styles.captureInner} />
          </TouchableOpacity>

          <View style={styles.sideBtn} />
        </View>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  full: { flex: 1, backgroundColor: "#000" },

  // Permission
  permFull: {
    flex: 1, backgroundColor: "#000",
    alignItems: "center", justifyContent: "center",
    paddingHorizontal: 32,
  },
  permTitle: { ...Type.heading, color: "#fff", textAlign: "center", marginBottom: 10 },
  permBody:  { ...Type.body, color: "rgba(255,255,255,0.5)", textAlign: "center", marginBottom: 32 },
  permBtn: {
    backgroundColor: Colors.brand[600],
    paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: 14, marginBottom: 14,
  },
  permBtnText: { ...Type.button, color: "#fff" },
  permAlt:  { paddingVertical: 10 },
  permAltText: { ...Type.body, color: "rgba(255,255,255,0.45)" },

  // Top bar
  topBar: {
    position: "absolute", top: 0, left: 0, right: 0,
    flexDirection: "row", justifyContent: "space-between",
    paddingHorizontal: 16, paddingTop: 4,
    zIndex: 10,
  },
  iconBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center", justifyContent: "center",
  },

  // Corner brackets
  corner: { position: "absolute", width: CORNER, height: CORNER },
  cornerH: { position: "absolute", height: THICKNESS, backgroundColor: BRACKET_COLOR, borderRadius: 2 },
  cornerV: { position: "absolute", width: THICKNESS, backgroundColor: BRACKET_COLOR, borderRadius: 2 },

  // Bottom
  bottomBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingBottom: 8,
  },
  hintWrap: { alignItems: "center", marginBottom: 20 },
  hintText: {
    ...Type.meta,
    color: "#fff",
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 18, paddingVertical: 8,
    borderRadius: 999,
    overflow: "hidden",
    fontFamily: "SupremeLL-Medium",
  },

  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 44,
  },
  sideBtn: { alignItems: "center", gap: 6, width: 60 },
  sideBtnLabel: { ...Type.meta, color: "rgba(255,255,255,0.7)", fontFamily: "SupremeLL-Medium" },

  captureOuter: {
    width: 76, height: 76, borderRadius: 38,
    borderWidth: 4, borderColor: "rgba(255,255,255,0.5)",
    alignItems: "center", justifyContent: "center",
  },
  captureInner: {
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: Colors.brand[600],
  },

  // Preview
  previewFull: { flex: 1, backgroundColor: "#000" },
  scanningOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center", justifyContent: "center", gap: 14,
  },
  scanningText: { ...Type.label, color: "#fff" },
})
