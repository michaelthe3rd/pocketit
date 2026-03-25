import { useRef, useCallback } from "react"
import { Animated } from "react-native"

export const tabBarVisible = new Animated.Value(1)

let _barState: "shown" | "hidden" | "animating-hide" | "animating-show" = "shown"
let _lastHideTime = 0

export function hideTabBar() {
  if (_barState === "hidden" || _barState === "animating-hide" || _barState === "animating-show") return
  _barState = "animating-hide"
  _lastHideTime = Date.now()
  tabBarVisible.stopAnimation()
  Animated.timing(tabBarVisible, {
    toValue: 0, useNativeDriver: true, duration: 120,
  }).start(() => { _barState = "hidden" })
}

export function showTabBar() {
  if (_barState === "shown" || _barState === "animating-show") return
  if (Date.now() - _lastHideTime < 400) return
  _barState = "animating-show"
  tabBarVisible.stopAnimation()
  Animated.timing(tabBarVisible, {
    toValue: 1, useNativeDriver: true, duration: 120,
  }).start(() => { _barState = "shown" })
}

export function useScrollTabBar() {
  const lastY = useRef(0)
  const contentH = useRef(0)
  const layoutH = useRef(0)

  const onScroll = useCallback((e: any) => {
    const y = e.nativeEvent.contentOffset.y
    const dy = y - lastY.current
    lastY.current = y

    if (e.nativeEvent.contentSize?.height) contentH.current = e.nativeEvent.contentSize.height
    if (e.nativeEvent.layoutMeasurement?.height) layoutH.current = e.nativeEvent.layoutMeasurement.height

    // Ignore when at or past the bottom — prevents bounce triggering show
    const atBottom = contentH.current > 0 && y + layoutH.current >= contentH.current - 8
    if (atBottom) return

    if (y < 30) { showTabBar(); return }
    if (dy < -4) { showTabBar(); return }
    if (dy > 10) { hideTabBar() }
  }, [])

  return { onScroll, onScrollEndDrag: undefined, onMomentumScrollEnd: undefined }
}
