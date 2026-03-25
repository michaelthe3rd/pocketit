import { useRef, useState } from "react"
import {
  View, Text, Modal, TouchableOpacity,
  StyleSheet, PanResponder, useWindowDimensions,
} from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { useTheme } from "@/constants/theme"
import { Colors } from "@/constants/colors"

// ─── Math ─────────────────────────────────────────────────────────────────────

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0, g = 0, b = 0
  if      (h < 60)  { r = c; g = x }
  else if (h < 120) { r = x; g = c }
  else if (h < 180) { g = c; b = x }
  else if (h < 240) { g = x; b = c }
  else if (h < 300) { r = x; b = c }
  else              { r = c; b = x }
  const hex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, "0")
  return `#${hex(r)}${hex(g)}${hex(b)}`
}

function hueColor(h: number): string {
  return hsvToHex(h, 1, 1)
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  visible: boolean
  onConfirm: (hex: string) => void
  onCancel: () => void
}

const THUMB = 20
const HUE_H = 22

export function ColorPickerModal({ visible, onConfirm, onCancel }: Props) {
  const theme = useTheme()
  const { width: winWidth } = useWindowDimensions()
  const panelSize = winWidth - 88 // modal has 44px horizontal padding each side

  const [hue, setHue] = useState(150)
  const [sat, setSat] = useState(0.75)
  const [val, setVal] = useState(0.85)

  const panelW = useRef(panelSize)
  const hueW   = useRef(panelSize)

  const currentHex  = hsvToHex(hue, sat, val)
  const pureHue     = hueColor(hue)

  const panelPR = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder:  () => true,
    onPanResponderGrant: (e) => updatePanel(e.nativeEvent.locationX, e.nativeEvent.locationY),
    onPanResponderMove:  (e) => updatePanel(e.nativeEvent.locationX, e.nativeEvent.locationY),
  })).current

  const huePR = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder:  () => true,
    onPanResponderGrant: (e) => updateHue(e.nativeEvent.locationX),
    onPanResponderMove:  (e) => updateHue(e.nativeEvent.locationX),
  })).current

  function updatePanel(x: number, y: number) {
    setSat(Math.max(0, Math.min(1, x / panelW.current)))
    setVal(Math.max(0, Math.min(1, 1 - y / panelW.current)))
  }

  function updateHue(x: number) {
    setHue(Math.max(0, Math.min(359, (x / hueW.current) * 360)))
  }

  const thumbLeft = sat * panelSize - THUMB / 2
  const thumbTop  = (1 - val) * panelSize - THUMB / 2
  const hueLeft   = (hue / 360) * panelSize - THUMB / 2

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: theme.card }]}>

          <Text style={[styles.title, { color: theme.text.primary }]}>Choose Color</Text>

          {/* SV panel */}
          <View
            style={[styles.panel, { width: panelSize, height: panelSize }]}
            onLayout={e => { panelW.current = e.nativeEvent.layout.width }}
            {...panelPR.panHandlers}
          >
            <LinearGradient
              colors={["#ffffff", pureHue]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={["transparent", "#000000"]}
              start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.thumb, {
              left: thumbLeft, top: thumbTop,
              borderColor: val > 0.4 ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            }]} />
          </View>

          {/* Hue bar */}
          <View
            style={[styles.hueBar, { width: panelSize }]}
            onLayout={e => { hueW.current = e.nativeEvent.layout.width }}
            {...huePR.panHandlers}
          >
            <LinearGradient
              colors={["#ff0000","#ffff00","#00ff00","#00ffff","#0000ff","#ff00ff","#ff0000"]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[StyleSheet.absoluteFill, { borderRadius: HUE_H / 2 }]}
            />
            <View style={[styles.hueThumb, { left: hueLeft }]} />
          </View>

          {/* Preview */}
          <View style={styles.previewRow}>
            <View style={[styles.previewSwatch, { backgroundColor: currentHex }]} />
            <Text style={[styles.previewHex, { color: theme.text.secondary }]}>
              {currentHex.toUpperCase()}
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.btn, { borderColor: theme.border, borderWidth: 1 }]}
              onPress={onCancel}
              activeOpacity={0.7}
            >
              <Text style={[styles.btnText, { color: theme.text.secondary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: Colors.brand[600] }]}
              onPress={() => onConfirm(currentHex)}
              activeOpacity={0.85}
            >
              <Text style={[styles.btnText, { color: "#fff" }]}>Use Color</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  sheet: {
    width: "90%",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    gap: 16,
  },
  title: {
    fontFamily: "SupremeLL-Bold",
    fontSize: 17,
    letterSpacing: -0.2,
    alignSelf: "flex-start",
  },

  panel: {
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
  },
  thumb: {
    position: "absolute",
    width: THUMB, height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 2,
    backgroundColor: "transparent",
  },

  hueBar: {
    height: HUE_H,
    borderRadius: HUE_H / 2,
    position: "relative",
    overflow: "visible",
  },
  hueThumb: {
    position: "absolute",
    top: (HUE_H - THUMB) / 2,
    width: THUMB, height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 2.5,
    borderColor: "#fff",
    backgroundColor: "transparent",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
  },

  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    alignSelf: "flex-start",
  },
  previewSwatch: {
    width: 36, height: 36,
    borderRadius: 18,
  },
  previewHex: {
    fontFamily: "SupremeLL-Medium",
    fontSize: 15,
    letterSpacing: 0.5,
  },

  actions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: {
    fontFamily: "SupremeLL-Medium",
    fontSize: 14,
  },
})
