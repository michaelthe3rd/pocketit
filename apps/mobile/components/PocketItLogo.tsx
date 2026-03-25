import { useEffect, useRef } from "react"
import { Animated, Easing, View, Text, StyleSheet } from "react-native"
import Svg, { Circle } from "react-native-svg"

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

const FREE_COLORS = { a: "#b0b0bc", b: "#68687a", c: "#787888", d: "#3f3f46" }
const PRO_COLORS  = { a: "#8de4b8", b: "#3eb474", c: "#48c47c", d: "#245c3c" }

const BASE_R  = [18, 18, 18, 28]
const EXPAND  = [3, 2.5, 3, 4]
const BASE_OP = [0.75, 0.75, 0.75, 0.84]

interface Props {
  isPro?: boolean
  size?: number
  showText?: boolean
  textColor?: string
  animated?: boolean
}

export function PocketItLogo({ isPro = false, size = 40, showText = true, textColor = "#111111", animated = false }: Props) {
  const { a, b, c, d } = PRO_COLORS
  const iconH = size * (96 / 80)

  const anims = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ]

  useEffect(() => {
    if (!animated) return
    const loops: Animated.CompositeAnimation[] = []
    const timers: ReturnType<typeof setTimeout>[] = []

    anims.forEach((anim, i) => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
          Animated.timing(anim, { toValue: 0, duration: 950, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        ])
      )
      loops.push(loop)
      timers.push(setTimeout(() => loop.start(), i * 280))
    })

    return () => {
      loops.forEach(l => l.stop())
      timers.forEach(t => clearTimeout(t))
    }
  }, [animated])

  const radii   = anims.map((anim, i) => anim.interpolate({ inputRange: [0, 1], outputRange: [BASE_R[i], BASE_R[i] + EXPAND[i]] }))
  const opacities = anims.map((anim, i) => anim.interpolate({ inputRange: [0, 1], outputRange: [BASE_OP[i], 1.0] }))

  return (
    <View style={styles.row}>
      <Svg width={size} height={iconH} viewBox="0 6 80 96" fill="none">
        {animated ? (
          <>
            <AnimatedCircle cx={26} cy={26} r={radii[0]}   fill={a} fillOpacity={opacities[0]} />
            <AnimatedCircle cx={26} cy={82} r={radii[1]}   fill={d} fillOpacity={opacities[1]} />
            <AnimatedCircle cx={26} cy={54} r={radii[2]}   fill={b} fillOpacity={opacities[2]} />
            <AnimatedCircle cx={50} cy={36} r={radii[3]}   fill={c} fillOpacity={opacities[3]} />
          </>
        ) : (
          <>
            <Circle cx={26} cy={26} r={BASE_R[0]} fill={a} fillOpacity={BASE_OP[0]} />
            <Circle cx={26} cy={82} r={BASE_R[1]} fill={d} fillOpacity={BASE_OP[1]} />
            <Circle cx={26} cy={54} r={BASE_R[2]} fill={b} fillOpacity={BASE_OP[2]} />
            <Circle cx={50} cy={36} r={BASE_R[3]} fill={c} fillOpacity={BASE_OP[3]} />
          </>
        )}
      </Svg>
      {showText && (
        <Text style={[styles.text, { color: textColor, fontSize: size * 0.6 }]}>PocketIt</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  text: { fontFamily: "SupremeLL-BoldItalic", letterSpacing: -0.5 },
})
