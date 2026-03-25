import { useSignIn } from "@clerk/clerk-expo"
import { useState } from "react"
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native"
import { useRouter } from "expo-router"
import Svg, { Path, Circle } from "react-native-svg"
import { Colors } from "@/constants/colors"
import { Type } from "@/constants/typography"
import { useTheme } from "@/constants/theme"
import { SafeAreaView } from "react-native-safe-area-context"
import { PocketItLogo } from "@/components/PocketItLogo"

function EyeIcon({ color, off }: { color: string; off?: boolean }) {
  return off ? (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  ) : (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2" />
    </Svg>
  )
}

function clerkError(e: unknown): string {
  if (e && typeof e === "object") {
    if ("errors" in e) {
      const errs = (e as { errors: Array<{ longMessage?: string; message?: string }> }).errors
      return errs[0]?.longMessage ?? errs[0]?.message ?? "Sign in failed"
    }
    if ("message" in e && typeof (e as { message: unknown }).message === "string") {
      return (e as { message: string }).message
    }
  }
  return "Sign in failed"
}

export default function SignInScreen() {
  const { signIn, setActive, isLoaded } = useSignIn()
  const router = useRouter()
  const theme = useTheme()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [mfaCode, setMfaCode] = useState("")
  const [pendingMfa, setPendingMfa] = useState(false)
  const [mfaStrategy, setMfaStrategy] = useState<"totp" | "phone_code" | "email_code">("totp")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  async function handleSignIn() {
    if (!isLoaded) return
    setLoading(true)
    setError("")
    try {
      let result = await signIn.create({ identifier: email.trim(), password })

      if (result.status === "needs_first_factor") {
        result = await signIn.attemptFirstFactor({ strategy: "password", password })
      }

      if (result.status === "needs_second_factor") {
        const factors = result.supportedSecondFactors ?? []
        const hasEmail = factors.some((f: { strategy: string }) => f.strategy === "email_code")
        const hasPhone = factors.some((f: { strategy: string }) => f.strategy === "phone_code")
        const hasTotp  = factors.some((f: { strategy: string }) => f.strategy === "totp")

        if (hasEmail) {
          await signIn.prepareSecondFactor({ strategy: "email_code" })
          setMfaStrategy("email_code")
        } else if (hasPhone) {
          await signIn.prepareSecondFactor({ strategy: "phone_code" })
          setMfaStrategy("phone_code")
        } else if (hasTotp) {
          setMfaStrategy("totp")
        } else {
          setError("MFA is required but no supported method was found.")
          return
        }
        setPendingMfa(true)
        return
      }

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId })
        router.replace("/(tabs)/dashboard")
      } else {
        setError(`Sign in incomplete (${result.status}). Please try again.`)
      }
    } catch (e) {
      setError(clerkError(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleMfa() {
    if (!isLoaded) return
    setLoading(true)
    setError("")
    try {
      const result = await signIn.attemptSecondFactor({ strategy: mfaStrategy, code: mfaCode })
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId })
        router.replace("/(tabs)/dashboard")
      } else {
        setError(`Verification incomplete (${result.status}). Please try again.`)
      }
    } catch (e) {
      setError(clerkError(e))
    } finally {
      setLoading(false)
    }
  }

  if (pendingMfa) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[styles.container, { backgroundColor: theme.bg }]}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
      >
        <SafeAreaView style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.inner}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={styles.logoWrap}>
              <PocketItLogo size={40} textColor={theme.text.primary} />
            </View>
            <Text style={[styles.title, { color: theme.text.primary }]}>
              {mfaStrategy === "totp" ? "Authenticator code" : "Check your " + (mfaStrategy === "phone_code" ? "phone" : "email")}
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.muted }]}>
              {mfaStrategy === "totp"
                ? "Enter the 6-digit code from your authenticator app"
                : `We sent a 6-digit code to `}
              {mfaStrategy !== "totp" && (
                <Text style={{ color: theme.text.primary, fontFamily: "SupremeLL-Medium" }}>{email}</Text>
              )}
            </Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <Text style={[styles.label, { color: theme.text.secondary }]}>Verification Code</Text>
              <TextInput
                style={[styles.input, styles.codeInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text.primary }]}
                placeholder="000000"
                placeholderTextColor={theme.text.muted}
                value={mfaCode}
                onChangeText={setMfaCode}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                textAlign="center"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
              />
            </View>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.dark }, loading && styles.buttonDisabled]}
              onPress={handleMfa}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Text style={[styles.buttonText, { color: theme.text.inverse }]}>{loading ? "Verifying…" : "Verify"}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkRow} onPress={() => { setPendingMfa(false); setMfaCode(""); setError("") }}>
              <Text style={[styles.linkText, { color: theme.text.muted }]}>
                <Text style={styles.linkBold}>← Back</Text>
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    )
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[styles.container, { backgroundColor: theme.bg }]}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
    >
      <SafeAreaView style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.inner}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.logoWrap}>
            <PocketItLogo size={40} textColor={theme.text.primary} />
          </View>

          <Text style={[styles.title, { color: theme.text.primary }]}>Welcome back</Text>
          <Text style={[styles.subtitle, { color: theme.text.muted }]}>Sign in to your account</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <Text style={[styles.label, { color: theme.text.secondary }]}>Email</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text.primary }]}
              placeholder="you@example.com"
              placeholderTextColor={theme.text.muted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              textContentType="username"
              autoComplete="email"
              returnKeyType="next"
            />

            <Text style={[styles.label, { color: theme.text.secondary }]}>Password</Text>
            <View style={[styles.inputRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <TextInput
                style={[styles.inputInner, { color: theme.text.primary, backgroundColor: theme.card }]}
                placeholder="••••••••"
                placeholderTextColor={theme.text.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                textContentType="password"
                autoComplete="current-password"
                returnKeyType="done"
                onSubmitEditing={handleSignIn}
              />
              <TouchableOpacity onPress={() => setShowPassword(v => !v)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                <EyeIcon color={theme.icon} off={showPassword} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.dark }, loading && styles.buttonDisabled]}
            onPress={handleSignIn}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={[styles.buttonText, { color: theme.text.inverse }]}>{loading ? "Signing in…" : "Sign In"}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkRow} onPress={() => router.push("/(auth)/sign-up")}>
            <Text style={[styles.linkText, { color: theme.text.muted }]}>
              Don't have an account?{" "}
              <Text style={styles.linkBold}>Sign up</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  inner: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 24, paddingBottom: 48 },
  logoWrap: { alignItems: "center", marginBottom: 32, marginTop: 16 },
  title: { ...Type.pageTitle, textAlign: "center", marginBottom: 6 },
  subtitle: { ...Type.body, textAlign: "center", marginBottom: 28, lineHeight: 22 },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderWidth: 1, borderColor: "#fecaca",
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 16,
  },
  errorText: { ...Type.meta, color: Colors.error, lineHeight: 20 },
  form: { marginBottom: 20 },
  label: { ...Type.meta, fontFamily: "SupremeLL-Medium", marginBottom: 7, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    marginBottom: 14, fontFamily: "SupremeLL-Regular", fontSize: 15,
  },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 16, marginBottom: 14,
  },
  inputInner: {
    flex: 1, paddingVertical: 14,
    fontFamily: "SupremeLL-Regular", fontSize: 15,
    backgroundColor: "transparent",
  },
  codeInput: { fontFamily: "SupremeLL-Medium", fontSize: 28, letterSpacing: 4, paddingVertical: 18 },
  button: {
    borderRadius: 12,
    paddingVertical: 15, alignItems: "center",
  },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { ...Type.button },
  linkRow: { marginTop: 22, alignItems: "center" },
  linkText: { ...Type.body },
  linkBold: { color: Colors.brand[600], fontFamily: "SupremeLL-Medium" },
})
