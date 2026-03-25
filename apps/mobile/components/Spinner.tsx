import { useEffect, useRef } from "react"
import { Animated, Easing, View } from "react-native"
import Svg, { Path } from "react-native-svg"

interface Props {
  isPro?: boolean
  color?: string
  size?: number
  style?: any
}

export function Spinner({ isPro = false, color, size = 32, style }: Props) {
  const spin = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 750,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    )
    loop.start()
    return () => loop.stop()
  }, [])

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] })
  const strokeColor = color ?? (isPro ? "#3eb474" : "#9ca3af")

  // 270° arc: start at top (12 o'clock), sweep clockwise to 9 o'clock
  const r = (size - 5) / 2
  const cx = size / 2
  const cy = size / 2
  const arcPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`

  return (
    <View style={[{ alignItems: "center", justifyContent: "center" }, style]}>
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Path
            d={arcPath}
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  )
}
