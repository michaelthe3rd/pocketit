import { useSignUp } from "@clerk/clerk-expo"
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

function ScanIcon({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="12" cy="13" r="3.5" stroke={color} strokeWidth="1.6" />
    </Svg>
  )
}

function TagIcon({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M7 7h.01" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  )
}

function ChartIcon({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M18 20V10M12 20V4M6 20v-6" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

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

const BENEFITS = [
  { Icon: ScanIcon,  text: "Scan receipts in seconds" },
  { Icon: TagIcon,   text: "Deductibles found automatically" },
  { Icon: ChartIcon, text: "Tax time? You're already ready." },
]

function clerkError(e: unknown): string {
  if (e && typeof e === "object") {
    if ("errors" in e) {
      const errs = (e as { errors: Array<{ longMessage?: string; message?: string }> }).errors
      return errs[0]?.longMessage ?? errs[0]?.message ?? "Sign up failed"
    }
    if ("message" in e && typeof (e as { message: unknown }).message === "string") {
      return (e as { message: string }).message
    }
  }
  return "Sign up failed"
}

const REQUIREMENTS = [
  { id: "length",  label: "8+ characters",    test: (p: string) => p.length >= 8 },
  { id: "upper",   label: "Uppercase letter",  test: (p: string) => /[A-Z]/.test(p) },
  { id: "lower",   label: "Lowercase letter",  test: (p: string) => /[a-z]/.test(p) },
  { id: "number",  label: "Number",            test: (p: string) => /[0-9]/.test(p) },
  { id: "special", label: "Special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
]

function strengthColor(met: number): string {
  if (met <= 1) return "#ef4444"
  if (met === 2) return "#f97316"
  if (met === 3) return "#eab308"
  if (met === 4) return "#84cc16"
  return Colors.brand[600]
}

function PasswordStrength({ password }: { password: string }) {
  const theme = useTheme()
  if (!password) return null

  const results = REQUIREMENTS.map(r => ({ ...r, met: r.test(password) }))
  const metCount = results.filter(r => r.met).length
  const color = strengthColor(metCount)

  return (
    <View style={strengthStyles.wrap}>
      {/* Strength bar */}
      <View style={strengthStyles.barRow}>
        {REQUIREMENTS.map((r, i) => (
          <View
            key={r.id}
            style={[
              strengthStyles.segment,
              { backgroundColor: i < metCount ? color : theme.border },
            ]}
          />
        ))}
      </View>

      {/* Requirements */}
      <View style={strengthStyles.reqGrid}>
        {results.map(r => (
          <View key={r.id} style={strengthStyles.reqRow}>
            <Text style={[strengthStyles.reqDot, { color: r.met ? Colors.brand[600] : theme.text.muted }]}>
              {r.met ? "✓" : "○"}
            </Text>
            <Text style={[strengthStyles.reqLabel, { color: r.met ? theme.text.secondary : theme.text.muted }]}>
              {r.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}

export default function SignUpScreen() {
  const { signUp, setActive, isLoaded } = useSignUp()
  const router = useRouter()
  const theme = useTheme()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [code, setCode] = useState("")
  const [pendingVerification, setPendingVerification] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(true)
  const [showConfirm, setShowConfirm] = useState(true)

  const metCount = REQUIREMENTS.filter(r => r.test(password)).length
  const isPasswordStrong = metCount === REQUIREMENTS.length
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword
  const canSubmit = isPasswordStrong && passwordsMatch && email.trim().length > 0

  async function handleSignUp() {
    if (!isLoaded || !canSubmit) return
    setLoading(true)
    setError("")
    try {
      await signUp.create({ emailAddress: email.trim(), password })
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" })
      setPendingVerification(true)
    } catch (e) {
      setError(clerkError(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify() {
    if (!isLoaded) return
    setLoading(true)
    setError("")
    try {
      const result = await signUp.attemptEmailAddressVerification({ code })
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId })
        router.replace("/(tabs)/dashboard")
      } else {
        setError("Verification incomplete. Please try again.")
      }
    } catch (e) {
      setError(clerkError(e))
    } finally {
      setLoading(false)
    }
  }

  if (pendingVerification) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[styles.container, { backgroundColor: theme.bg }]}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
      >
        <SafeAreaView style={styles.flex}>
          <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
            <View style={styles.logoWrap}>
              <PocketItLogo size={40} textColor={theme.text.primary} />
            </View>
            <Text style={[styles.title, { color: theme.text.primary }]}>Check your email</Text>
            <Text style={[styles.subtitle, { color: theme.text.muted }]}>
              We sent a 6-digit code to{"\n"}
              <Text style={{ color: theme.text.primary, fontFamily: "SupremeLL-Medium" }}>{email}</Text>
            </Text>

            {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

            <View style={styles.form}>
              <Text style={[styles.label, { color: theme.text.secondary }]}>Verification Code</Text>
              <TextInput
                style={[styles.input, styles.codeInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text.primary }]}
                placeholder="000000"
                placeholderTextColor={theme.text.muted}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                textAlign="center"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
              />
            </View>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: Colors.brand[600] }, loading && styles.buttonDisabled]}
              onPress={handleVerify}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Text style={styles.buttonText}>{loading ? "Verifying…" : "Verify Email"}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkRow} onPress={() => setPendingVerification(false)}>
              <Text style={[styles.linkText, { color: theme.text.muted }]}>
                <Text style={styles.linkBold}>← Back</Text>
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    )
  }

  const confirmBorderColor = confirmPassword.length === 0
    ? theme.border
    : passwordsMatch ? Colors.brand[600] + "80" : "#fca5a5"

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[styles.container, { backgroundColor: theme.bg }]}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
    >
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>

          {/* Hero */}
          <View style={styles.logoWrap}>
            <PocketItLogo size={40} textColor={theme.text.primary} />
          </View>
          <Text style={[styles.headline, { color: theme.text.primary }]}>
            Stop leaving tax money{"\n"}on the table.
          </Text>
          <View style={styles.benefits}>
            {BENEFITS.map(({ Icon, text }) => (
              <View key={text} style={styles.benefitRow}>
                <View style={[styles.benefitIcon, { backgroundColor: Colors.brand[600] + "14" }]}>
                  <Icon color={Colors.brand[600]} />
                </View>
                <Text style={[styles.benefitText, { color: theme.text.secondary }]}>{text}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.formTitle, { color: theme.text.primary }]}>Create your account</Text>

          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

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
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="next"
            />

            <Text style={[styles.label, { color: theme.text.secondary }]}>Password</Text>
            <View style={[styles.inputRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <TextInput
                style={[styles.inputInner, { color: theme.text.primary, backgroundColor: theme.card }]}
                placeholder="Create a strong password"
                placeholderTextColor={theme.text.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                textContentType="none"
                autoComplete="off"
                returnKeyType="next"
              />
              <TouchableOpacity onPress={() => setShowPassword(v => !v)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                <EyeIcon color={theme.icon} off={showPassword} />
              </TouchableOpacity>
            </View>
            <PasswordStrength password={password} />

            <Text style={[styles.label, { color: theme.text.secondary, marginTop: 10 }]}>Confirm Password</Text>
            <View style={[styles.inputRow, { backgroundColor: theme.card, borderColor: confirmBorderColor }]}>
              <TextInput
                style={[styles.inputInner, { color: theme.text.primary, backgroundColor: theme.card }]}
                placeholder="Re-enter your password"
                placeholderTextColor={theme.text.muted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirm}
                textContentType="none"
                autoComplete="off"
                returnKeyType="done"
                onSubmitEditing={handleSignUp}
              />
              <TouchableOpacity onPress={() => setShowConfirm(v => !v)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                <EyeIcon color={theme.icon} off={showConfirm} />
              </TouchableOpacity>
            </View>
            {confirmPassword.length > 0 && !passwordsMatch && (
              <Text style={[styles.matchError, { color: Colors.error }]}>Passwords don't match</Text>
            )}
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: canSubmit ? Colors.brand[600] : theme.card, borderWidth: canSubmit ? 0 : 1, borderColor: theme.border }, loading && styles.buttonDisabled]}
            onPress={handleSignUp}
            disabled={loading || !canSubmit}
            activeOpacity={0.85}
          >
            <Text style={[styles.buttonText, { color: canSubmit ? "#fff" : theme.text.muted }]}>
              {loading ? "Creating account…" : "Create Account"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkRow} onPress={() => router.push("/(auth)/sign-in")}>
            <Text style={[styles.linkText, { color: theme.text.muted }]}>
              Already have an account?{" "}
              <Text style={styles.linkBold}>Sign in</Text>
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
  inner: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 12, paddingBottom: 24 },
  logoWrap: { alignItems: "center", marginBottom: 14, marginTop: 8 },
  headline: {
    fontFamily: "SupremeLL-Bold",
    fontSize: 24,
    letterSpacing: -0.4,
    lineHeight: 30,
    textAlign: "center",
    marginBottom: 16,
  },
  benefits: { gap: 9, marginBottom: 20 },
  benefitRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  benefitIcon: {
    width: 30, height: 30, borderRadius: 9,
    alignItems: "center", justifyContent: "center",
  },
  benefitText: { ...Type.body, flex: 1, lineHeight: 19 },
  formTitle: { ...Type.heading, marginBottom: 12 },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderWidth: 1, borderColor: "#fecaca",
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12,
  },
  errorText: { ...Type.meta, color: Colors.error, lineHeight: 20 },
  form: { marginBottom: 14 },
  label: { ...Type.meta, fontFamily: "SupremeLL-Medium", marginBottom: 5, marginTop: 2 },
  input: {
    borderWidth: 1,
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11,
    marginBottom: 10, fontFamily: "SupremeLL-Regular", fontSize: 15,
  },
  inputNoBottom: { marginBottom: 0 },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 16, marginBottom: 10,
  },
  inputInner: {
    flex: 1, paddingVertical: 11,
    fontFamily: "SupremeLL-Regular", fontSize: 15,
    backgroundColor: "transparent",
  },
  codeInput: { fontFamily: "SupremeLL-Medium", fontSize: 28, letterSpacing: 4, paddingVertical: 18 },
  matchError: { ...Type.meta, marginTop: -6, marginBottom: 10, marginLeft: 4 },
  button: {
    borderRadius: 12,
    paddingVertical: 13, alignItems: "center",
  },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { fontFamily: "SupremeLL-Bold", fontSize: 15 },
  linkRow: { marginTop: 14, alignItems: "center" },
  linkText: { ...Type.body },
  linkBold: { color: Colors.brand[600], fontFamily: "SupremeLL-Medium" },
})

const strengthStyles = StyleSheet.create({
  wrap: { marginTop: 8, marginBottom: 2 },
  barRow: { flexDirection: "row", gap: 5, marginBottom: 8 },
  segment: { flex: 1, height: 3, borderRadius: 2 },
  reqGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  reqRow: { flexDirection: "row", alignItems: "center", gap: 5, width: "47%" },
  reqDot: { fontFamily: "SupremeLL-Bold", fontSize: 11, width: 14 },
  reqLabel: { ...Type.meta, fontSize: 11 },
})
