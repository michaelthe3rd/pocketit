import { useRef, useEffect } from "react"
import { TouchableOpacity, Animated, Easing, StyleSheet } from "react-native"
import * as Haptics from "expo-haptics"
import { Colors } from "@/constants/colors"

const TRACK_W    = 44
const TRACK_H    = 26
const THUMB_SIZE = 22

interface Props {
  value: boolean
  onValueChange: (v: boolean) => void
  disabled?: boolean
}

export function ToggleSwitch({ value, onValueChange, disabled }: Props) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 190,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    }).start()
  }, [value])

  const trackBg = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ["rgba(120,120,128,0.16)", Colors.brand[600]],
  })

  const thumbLeft = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, TRACK_W - THUMB_SIZE - 2],
  })

  const thumbShadowOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.10, 0.22],
  })

  return (
    <TouchableOpacity
      onPress={() => {
        if (disabled) return
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        onValueChange(!value)
      }}
      activeOpacity={0.9}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Animated.View style={[
        styles.track,
        {
          backgroundColor: trackBg,
          opacity: disabled ? 0.4 : 1,
          borderWidth: 1.5,
          borderColor: anim.interpolate({
            inputRange: [0, 1],
            outputRange: ["rgba(0,0,0,0)", Colors.brand[500]],
          }),
        },
      ]}>
        <Animated.View style={[styles.thumb, { left: thumbLeft, shadowOpacity: thumbShadowOpacity }]} />
      </Animated.View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    justifyContent: "center",
  },
  thumb: {
    position: "absolute",
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 3,
  },
})
